import { on } from 'node:events';
import { readFileSync } from 'node:fs';
import { Agent } from 'node:https';
import {
  BaseChatModel,
  type BaseChatModelCallOptions,
  type BindToolsInput,
} from '@langchain/core/language_models/chat_models';
import {
  AIMessage,
  isAIMessage,
  isSystemMessage,
  isToolMessage,
  type BaseMessage,
} from '@langchain/core/messages';
import { convertToOpenAITool } from '@langchain/core/utils/function_calling';
import { GigaChat } from 'gigachat';
import type { Chat, ChoicesChunk, Message } from 'gigachat/interfaces';
import { z } from 'zod';

export class AnalystError extends Error {
  constructor(public reason: 'timeout' | 'provider' | 'rate_limit' | 'format') {
    super(reason);
  }
}

const providerError = z.object({
  code: z.string().optional(),
  response: z.object({ status: z.number() }).optional(),
});

// GigaChat occasionally returns a tool call as XML-like text with finish_reason "stop".
const leakedToolCall = /<\/?[^>]*(?:tool_calls|tool_call|function_call|invoke|parameter)[^>]*>/i;

function serialize(message: BaseMessage): Message {
  const content = message.text;
  if (isSystemMessage(message)) return { role: 'system', content };
  if (isToolMessage(message)) return { role: 'function', name: message.name, content };
  if (!isAIMessage(message)) return { role: 'user', content };
  const call = message.tool_calls?.[0];
  const state = message.additional_kwargs.functions_state_id;
  return {
    role: 'assistant',
    content,
    function_call: call && { name: call.name, arguments: call.args },
    functions_state_id: typeof state === 'string' ? state : undefined,
  };
}

type Options = BaseChatModelCallOptions & {
  functions?: ReturnType<typeof convertToOpenAITool>['function'][];
};

type ChatRequest = Omit<Chat, 'functions'> & Pick<Options, 'functions'>;

// The SDK's chat() has no AbortSignal. Its stream() iterator can stay pending on
// cancellation, so listen for abort, end and errors on the underlying SDK stream.
async function complete(client: GigaChat, request: ChatRequest, signal?: AbortSignal) {
  signal?.throwIfAborted();
  const stream = await client.stream_readable(request, signal);
  let text = '';
  let call: Message['function_call'];
  let state: string | undefined;
  let finish: string | undefined;
  for await (const [chunk] of on(stream, 'chunk', { signal, close: ['end'] })) {
    const choice: ChoicesChunk | undefined = chunk.choices[0];
    if (!choice) continue;
    const delta: Partial<Message> = choice.delta;
    text += delta.content ?? '';
    call = delta.function_call ?? call;
    state = delta.functions_state_id ?? state;
    finish = choice.finish_reason ?? finish;
  }
  if (!finish) throw new AnalystError('provider');
  if (finish !== 'stop' && !(finish === 'function_call' && call)) throw new AnalystError('format');
  return { text, call, state };
}

// LangChain owns the agent loop. The SDK handles authentication and transport.
class PulseModel extends BaseChatModel<Options> {
  constructor(private readonly client: GigaChat) {
    super({});
  }
  _llmType() {
    return 'gigachat';
  }
  override bindTools(tools: BindToolsInput[], options?: Partial<Options>) {
    return this.withConfig({
      ...options,
      functions: tools.map((tool) => convertToOpenAITool(tool).function),
    });
  }

  async _generate(messages: BaseMessage[], options: Options) {
    const { functions, signal } = options;
    const request: ChatRequest = {
      messages: messages.map(serialize),
      ...(functions?.length && { functions, function_call: 'auto' }),
      temperature: 0.2,
      max_tokens: 700,
    };
    for (let attempt = 0; ; attempt++) {
      try {
        const { text, call, state } = await complete(this.client, request, signal);
        if (!call && leakedToolCall.test(text)) {
          if (!attempt) continue;
          throw new AnalystError('format');
        }
        const message = new AIMessage({
          content: text,
          additional_kwargs: { functions_state_id: state },
          tool_calls: call
            ? [
                {
                  name: call.name,
                  args: call.arguments ?? {},
                  id: crypto.randomUUID(),
                  type: 'tool_call',
                },
              ]
            : [],
        });
        return { generations: [{ text, message }] };
      } catch (error) {
        signal?.throwIfAborted();
        if (error instanceof AnalystError) throw error;
        const { code, response } = providerError.safeParse(error).data ?? {};
        const timeout = code === 'ECONNABORTED' || code === 'ETIMEDOUT';
        if (response?.status === 429) throw new AnalystError('rate_limit');
        const transient = timeout || code === 'ECONNRESET' || (response?.status ?? 0) >= 500;
        if (attempt || !transient) throw new AnalystError(timeout ? 'timeout' : 'provider');
      }
    }
  }
}

export function createModel() {
  if (!process.env.LLM_API_KEY) return null;
  return new PulseModel(
    new GigaChat({
      credentials: process.env.LLM_API_KEY,
      model: process.env.LLM_MODEL || 'GigaChat-3-Ultra',
      scope: process.env.GIGACHAT_SCOPE || 'GIGACHAT_API_PERS',
      baseUrl: process.env.LLM_BASE_URL || 'https://api.giga.chat/v1',
      httpsAgent: new Agent({
        keepAlive: true,
        ca: readFileSync(new URL('../../certs/russian-trusted-root-ca.pem', import.meta.url)),
      }),
      timeout: 25,
    }),
  );
}
