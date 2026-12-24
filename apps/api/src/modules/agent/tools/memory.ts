import { tool } from 'langchain';
import { z } from 'zod';
const MEMORY_LIMIT = 4000;
const result = z.union([
  z.object({ saved: z.literal(true), memory: z.array(z.string()) }),
  z.object({ error: z.string() }),
]);
function reply(data: z.infer<typeof result>) {
  return JSON.stringify(result.parse(data));
}
export function memoryTools(memory: string) {
  let facts = memory
    .split('\n')
    .map((fact) => fact.trim())
    .filter(Boolean);
  let updatedMemory = memory;

  function findFact(query: string): { index: number } | { error: string } {
    const q = query.trim().toLowerCase();
    const exact = facts.findIndex((fact) => fact.toLowerCase() === q);
    if (exact !== -1) return { index: exact };
    const matches = facts.flatMap((fact, index) => (fact.toLowerCase().includes(q) ? [index] : []));
    if (!matches.length) return { error: 'Факт не найден.' };
    const [index] = matches;
    if (matches.length > 1 || index === undefined)
      return { error: 'Найдено несколько фактов, уточни запрос.' };
    return { index };
  }
  function applyFacts(next: string[]) {
    const value = next.join('\n');
    if (value.length > MEMORY_LIMIT) return reply({ error: 'Память заполнена.' });
    facts = next;
    updatedMemory = value;
    return reply({ saved: true, memory: facts });
  }

  const addMemory = tool(
    ({ fact }) => {
      const text = fact.replace(/[\r\n]+/g, ' ');
      if (facts.some((item) => item.toLowerCase() === text.toLowerCase()))
        return reply({ saved: true, memory: facts });
      return applyFacts([...facts, text]);
    },
    {
      name: 'add_fact',
      description: 'Добавь новый факт о магазине в долговременную память.',
      schema: z.object({ fact: z.string().trim().min(1).max(500) }),
    },
  );
  const updateMemory = tool(
    ({ old, next }) => {
      const found = findFact(old);
      if ('error' in found) return reply(found);
      const updated = [...facts];
      updated[found.index] = next.replace(/[\r\n]+/g, ' ');
      return applyFacts(updated);
    },
    {
      name: 'update_fact',
      description:
        'Замени существующий факт памяти. old — текущий факт или его уникальная часть, next — новый текст.',
      schema: z.object({
        old: z.string().trim().min(1).max(500),
        next: z.string().trim().min(1).max(500),
      }),
    },
  );
  const deleteMemory = tool(
    ({ fact }) => {
      const found = findFact(fact);
      if ('error' in found) return reply(found);
      return applyFacts(facts.filter((_, index) => index !== found.index));
    },
    {
      name: 'delete_fact',
      description: 'Удали факт из памяти магазина. fact — факт или его уникальная часть.',
      schema: z.object({ fact: z.string().trim().min(1).max(500) }),
    },
  );

  return { tools: [addMemory, updateMemory, deleteMemory], content: () => updatedMemory };
}
