import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import type { paths } from '@/shared/api/schema';

export type ShopDto = NonNullable<
  paths['/api/shop']['get']['responses']['200']['content']['application/json']['shop']
>;
export type UpsertShopInput =
  paths['/api/shop']['put']['requestBody']['content']['application/json'];

export const SHOP_QUERY_KEY = ['shop'] as const;

export function useShopQuery(enabled = true) {
  return useQuery({
    queryKey: SHOP_QUERY_KEY,
    enabled,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/shop');
      if (error || !data) {
        throw new Error(error?.error ?? 'Не удалось загрузить настройки магазина');
      }
      return data.shop;
    },
  });
}

export function useSaveShopMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: UpsertShopInput) => {
      const { data, error } = await api.PUT('/api/shop', { body: input });
      if (error || !data) {
        const message = error?.details?.[0] ?? error?.error ?? 'Не удалось сохранить магазин';
        throw new Error(message);
      }
      return data.shop;
    },
    onSuccess: (shop) => {
      queryClient.setQueryData(SHOP_QUERY_KEY, shop);
    },
  });
}
