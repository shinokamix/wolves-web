import { useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import type { Turn } from '../model/turn';

export function useAgent(shopId: string) {
  const queryClient = useQueryClient();
  const queryKey = ['agent', shopId];
  const active = useRef<AbortController | null>(null);
  const chat = useQuery({
    queryKey,
    queryFn: async () => {
      const { data } = await api.GET('/api/agent');
      if (!data) throw new Error('Не удалось загрузить диалог');
      return data;
    },
  });
  const ask = useMutation({
    mutationFn: async (question: string) => {
      active.current?.abort();
      const controller = new AbortController();
      active.current = controller;
      try {
        const { data, error } = await api.POST('/api/agent', {
          body: { question },
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        });
        if (!data) throw new Error(error?.error ?? 'Не удалось отправить вопрос');
        return data;
      } catch (error) {
        if (controller.signal.aborted) throw new DOMException('Ответ остановлен', 'AbortError');
        if (error instanceof TypeError)
          throw new Error('Не удалось получить ответ. Проверьте соединение.', { cause: error });
        throw error;
      } finally {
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
  return { chat, ask, stop };
}
