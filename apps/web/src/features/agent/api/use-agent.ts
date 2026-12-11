import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api/client';

export function useAgent(shopId: string) {
  const queryClient = useQueryClient();
  const queryKey = ['agent', shopId];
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
      const { data, error } = await api.POST('/api/agent', { body: { question } });
      if (!data) throw new Error(error?.error ?? 'Не удалось отправить вопрос');
      return data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey });
    },
  });
  return { chat, ask };
}
