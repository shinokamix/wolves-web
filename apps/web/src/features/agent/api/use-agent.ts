import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { requestError } from '@/shared/lib/request-error';
import { api } from '@/shared/api/client';
import { isFeatureEnabled } from '@/shared/config';
import type { AgentEvent, Turn } from '../model/turn';

function isTurn(turn: Turn) {
  if (
    !turn ||
    !Number.isInteger(turn.id) ||
    typeof turn.question !== 'string' ||
    typeof turn.answer !== 'string' ||
    (turn.preamble !== undefined && typeof turn.preamble !== 'string')
  )
    return false;
  if (
    turn.charts !== undefined &&
    (!Array.isArray(turn.charts) ||
      !turn.charts.every(
        (chart) =>
          chart &&
          typeof chart.title === 'string' &&
          (chart.type === 'line' || chart.type === 'bar') &&
          (chart.value === undefined || Number.isFinite(chart.value)) &&
          (chart.unit === undefined || typeof chart.unit === 'string') &&
          Array.isArray(chart.points) &&
          chart.points.length > 0 &&
          chart.points.every(
            (point) => point && typeof point.label === 'string' && Number.isFinite(point.value),
          ),
      ))
  )
    return false;
  return true;
}

function parseEvent(line: string): AgentEvent {
  const invalid = new Error('Получен некорректный ответ аналитика.');
  let event: AgentEvent;
  try {
    event = JSON.parse(line);
  } catch {
    throw invalid;
  }
  if (!event || typeof event !== 'object') throw invalid;
  if ('error' in event) {
    if (typeof event.error !== 'string' || !event.error.trim()) throw invalid;
    return event;
  }
  if ('status' in event) {
    if (typeof event.status !== 'string' || !event.status.trim()) throw invalid;
    return event;
  }
  if (!('turn' in event) || !isTurn(event.turn)) throw invalid;
  return event;
}

async function readAgentStream(
  stream: ReadableStream<Uint8Array>,
  onStatus: (status: string) => void,
): Promise<Turn> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  try {
    while (true) {
      const { value, done } = await reader.read();
      const lines = (buffer + decoder.decode(value, { stream: !done })).split('\n');
      if (!done) buffer = lines.pop() ?? '';
      for (const line of lines) {
        if (!line.trim()) continue;
        const event = parseEvent(line);
        if ('error' in event) throw requestError(500, event.error);
        if ('turn' in event) return event.turn;
        onStatus(event.status);
      }
      if (done) throw new Error('Соединение прервалось. Повторите запрос.');
    }
  } finally {
    reader.releaseLock();
  }
}

export function useAgent(shopId: string) {
  const queryClient = useQueryClient();
  const queryKey = ['agent', shopId];
  const [status, setStatus] = useState<string>();
  const active = useRef<AbortController | null>(null);
  const chat = useQuery({
    queryKey,
    queryFn: async ({ signal }) => {
      const { data } = await api.GET('/api/agent', { signal });
      if (
        !data ||
        !Array.isArray(data.turns) ||
        !data.turns.every(isTurn) ||
        typeof data.aiEnabled !== 'boolean'
      )
        throw new Error('Не удалось загрузить диалог');
      return data;
    },
  });
  const ask = useMutation({
    networkMode: 'always',
    retry: false,
    onMutate: () => setStatus(undefined),
    mutationFn: async (question: string) => {
      if (!navigator.onLine) throw requestError(0);
      active.current?.abort();
      const controller = new AbortController();
      active.current = controller;
      const disconnect = () =>
        controller.abort(new Error('Связь прервалась. Отправьте вопрос ещё раз.'));
      window.addEventListener('offline', disconnect);
      try {
        const { data } = await api.POST('/api/agent', {
          body: {
            question,
            tax: isFeatureEnabled('tax-accounting') ? (true as const) : undefined,
            charts: isFeatureEnabled('ai-agent-charts'),
          },
          headers: { Accept: 'text/x-ndjson' },
          parseAs: 'stream' as const,
          signal: controller.signal,
        });
        if (!data) throw new Error('Не удалось отправить вопрос. Попробуйте ещё раз.');
        return await readAgentStream(data, (message) => {
          if (active.current === controller) setStatus(message);
        });
      } catch (error) {
        if (controller.signal.aborted) throw controller.signal.reason;
        if (error instanceof TypeError)
          throw new Error('Не удалось получить ответ. Проверьте соединение.', { cause: error });
        throw error;
      } finally {
        window.removeEventListener('offline', disconnect);
        if (active.current === controller) active.current = null;
      }
    },
    onSuccess: async (turn: Turn) => {
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData<typeof chat.data>(
        queryKey,
        (history) =>
          history && {
            ...history,
            turns: [...history.turns.filter((item) => item.id !== turn.id), turn].slice(-100),
          },
      );
    },
  });
  function stop() {
    active.current?.abort();
  }
  return { chat, ask, stop, status };
}
