import { AIMessage, HumanMessage, isToolMessage } from '@langchain/core/messages';
import { createDeepAgent } from 'deepagents';
import { createMiddleware, tool, type ToolRuntime } from 'langchain';
import { z } from 'zod';
import type { Plan } from './agent.schema.js';
import { loadSkills, memoryFiles, memoryPath, readMemory } from './agent.memory.js';
import { AnalystError, createModel } from './agent.model.js';
import { systemPrompt } from './agent.prompt.js';
import { createAnalysis, reportTools, type ReportSource } from './tools/reports.js';

type History = (term?: string) => Promise<Array<{ question: string; answer: string; plan: Plan }>>;
type AnalystRequest = ReportSource & { question: string; history: History; memory: string };

// Report figures come exclusively from the calculation engine. In conversation
// the model may repeat a user's stated target, including its original unit.
function summaryText(text: string, profile: string) {
  // Only plain text is displayable. A serialized tool call is never an answer.
  if (text.includes('<') || text.includes('>')) return '';
  const values = /[+−-]?\d+(?:[.,\p{Zs}]\d+)*(?:\p{Zs}*[%₽])?|₽/gu;
  const known = new Set(profile.match(values));
  return (text.match(values) ?? []).every((value) => known.has(value)) ? text : '';
}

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
      analysis: z.custom<ReturnType<typeof createAnalysis>>(),
    }),
    middleware: [toolPolicy],
    skills: ['/skills/'],
    memory: [memoryPath],
    permissions: [
      { operations: ['write'], paths: [memoryPath] },
      { operations: ['write'], paths: ['/**'], mode: 'deny' },
    ],
  });
  return async ({ question, history, memory, ...source }: AnalystRequest) => {
    const analysis = createAnalysis(source);
    const recent = await history();
    const messages = recent
      .toReversed()
      .flatMap((turn) => [
        new HumanMessage(turn.question),
        new AIMessage(
          turn.plan.metric === 'conversation'
            ? turn.answer
            : `${turn.answer}\nПараметры расчёта: ${JSON.stringify(turn.plan)}`,
        ),
      ]);
    const result = await agent.invoke(
      {
        messages: [...messages, new HumanMessage(question)],
        files: { ...skills, ...memoryFiles(memory) },
      },
      { recursionLimit: 100, context: { analysis, history } },
    );
    const { plan, rows, details, hasData } = analysis.result();
    const text = result.messages.at(-1)?.text.trim() ?? '';
    const updatedMemory = readMemory(result.files?.[memoryPath]);
    const summary =
      (details.length && !hasData ? '' : summaryText(text, details.length ? '' : memory)) ||
      (updatedMemory !== memory ? 'Память магазина обновлена.' : '');
    const answer = [summary, ...details].filter(Boolean).join('\n\n');
    if (!answer) throw new AnalystError('format');
    return { plan, answer, rows, memory: updatedMemory };
  };
}
