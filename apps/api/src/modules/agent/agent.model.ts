import { readFileSync } from 'node:fs';
import { Agent } from 'node:https';
import { GigaChat } from 'langchain-gigachat';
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

class PrivateGigaChat extends GigaChat {
  // langchain-gigachat 0.0.18 uses a Zod 3 converter which drops Zod 4 tool parameters.
  override formatStructuredToolToGigaChat(
    tools: Parameters<GigaChat['formatStructuredToolToGigaChat']>[0],
  ) {
    return super.formatStructuredToolToGigaChat(
      tools?.map((tool) => {
        if (!('schema' in tool) || !(tool.schema instanceof z.ZodType)) return tool;
        return {
          name: tool.name,
          description: tool.description,
          ...('extras' in tool ? tool.extras : {}),
          parameters: z.toJSONSchema(tool.schema, { target: 'draft-7', unrepresentable: 'any' }),
        };
      }),
    );
  }

  override _convertMessageToPayload(messages: Parameters<GigaChat['_convertMessageToPayload']>[0]) {
    // oxlint-disable-next-line no-underscore-dangle -- GigaChat's serializer is named this way.
    const payload = super._convertMessageToPayload(messages);
    // The adapter stores the singular key and reads the plural one on the next call.
    for (const [index, message] of payload.entries()) {
      const id = messages[index]?.additional_kwargs.function_state_id;
      if (typeof id === 'string') message.functions_state_id = id;
    }
    return payload;
  }

  protected override async completionWithRetry(
    request: Parameters<GigaChat['completionWithRetry']>[0],
  ) {
    const { _client: client } = this;
    // The adapter's tool_choice type only accepts a named function.
    if (request.functions?.length) request.function_call ??= 'auto';
    if (!client) throw new AnalystError('provider');
    for (let attempt = 0; ; attempt++) {
      try {
        return await client.chat(request);
      } catch (error) {
        const { code, response } = providerError.safeParse(error).data ?? {};
        const timeout = code === 'ECONNABORTED' || code === 'ETIMEDOUT';
        const transient = timeout || code === 'ECONNRESET' || (response?.status ?? 0) >= 500;
        console.warn('GigaChat request failed', {
          attempt: attempt + 1,
          status: response?.status,
          timeout,
        });
        if (response?.status === 429) throw new AnalystError('rate_limit');
        if (attempt || !transient) throw new AnalystError(timeout ? 'timeout' : 'provider');
      }
    }
  }
}

export function createModel() {
  if (!process.env.LLM_API_KEY) return null;
  return new PrivateGigaChat({
    credentials: process.env.LLM_API_KEY,
    model: process.env.LLM_MODEL || 'GigaChat-3-Ultra',
    scope: process.env.GIGACHAT_SCOPE || 'GIGACHAT_API_PERS',
    baseUrl: process.env.LLM_BASE_URL || 'https://api.giga.chat/v1',
    httpsAgent: new Agent({
      keepAlive: true,
      ca: readFileSync(new URL('../../certs/russian-trusted-root-ca.pem', import.meta.url)),
    }),
    maxRetries: 0,
    maxTokens: 700,
    temperature: 0.2,
    timeout: 25,
  });
}
