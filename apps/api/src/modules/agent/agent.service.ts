import { AIMessage, HumanMessage, isToolMessage } from '@langchain/core/messages';
import { createDeepAgent } from 'deepagents';
import { createMiddleware, tool, type ToolRuntime } from 'langchain';
import { z } from 'zod';
import { answerFrom } from './agent.answer.js';
import { loadSkills, memoryFiles, memoryPath, readMemory } from './agent.memory.js';
import { createModel } from './agent.model.js';
import { systemPrompt } from './agent.prompt.js';
import { reportTools, type Analytics } from './tools/reports.js';

type History = (term?: string) => Promise<Array<{ question: string; answer: string }>>;
type AnalystRequest = { analytics: Analytics; question: string; history: History; memory: string };

// History contains only human/AI pairs. Tool messages belong to the current run.
const toolBudget = 6;
const toolPolicy = createMiddleware({
  name: 'ToolPolicy',
  wrapModelCall: async (request, handler) => {
    if (request.messages.filter(isToolMessage).length >= toolBudget)
      return new AIMessage('Достигнут лимит шагов. Разбор может быть неполным.');
    return handler({
      ...request,
      tools: request.tools.filter((t) => t.name !== 'task'),
    });
  },
});

export function createAnalyst() {
  const model = createModel();
  if (!model) return null;
  const skills = loadSkills();
  const searchHistory = tool(
    async ({ term }, { context }: ToolRuntime<unknown, { history: History }>) =>
      JSON.stringify(await context.history(term)),
    {
      name: 'search_history',
      description: 'Поиск по тексту прошлых обсуждений магазина, начиная с новых.',
      schema: z.object({ term: z.string().trim().min(2).max(100) }),
    },
  );
  const agent = createDeepAgent({
    model,
    systemPrompt,
    tools: [...reportTools, searchHistory],
    contextSchema: z.object({
      history: z.custom<History>(),
      analytics: z.custom<Analytics>(),
      nextRef: z.custom<() => string>(),
    }),
    middleware: [toolPolicy],
    skills: ['/skills/'],
    memory: [memoryPath],
    permissions: [
      { operations: ['write'], paths: [memoryPath] },
      { operations: ['write'], paths: ['/**'], mode: 'deny' },
    ],
  });
  return async ({ question, history, memory, analytics }: AnalystRequest) => {
    let sequence = 0;
    const recent = await history();
    const messages = recent
      .toReversed()
      .flatMap((turn) => [new HumanMessage(turn.question), new AIMessage(turn.answer)]);
    const result = await agent.invoke(
      {
        messages: [...messages, new HumanMessage(question)],
        files: { ...skills, ...memoryFiles(memory) },
      },
      {
        recursionLimit: 100,
        context: { analytics, history, nextRef: () => String.fromCharCode(65 + sequence++) },
      },
    );
    const updatedMemory = readMemory(result.files?.[memoryPath]);
    const response = answerFrom(result.messages, updatedMemory !== memory);
    return { ...response, memory: updatedMemory };
  };
}
