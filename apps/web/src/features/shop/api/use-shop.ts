import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import type { paths } from '@/shared/api/schema';

export type ShopDto =
  paths['/api/shop']['put']['responses']['200']['content']['application/json']['shop'];

export function isWbConnected(shop: ShopDto) {
  return Boolean(
    shop.wbTokenExpiresAt &&
    !shop.wbTokenRejected &&
    Date.parse(shop.wbTokenExpiresAt) > Date.now(),
  );
}

const SHOP_QUERY_KEY = ['shop'] as const;

export function useShopQuery() {
  return useQuery({
    queryKey: SHOP_QUERY_KEY,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/shop');
      if (error || !data) {
        throw new Error(error?.error ?? 'Не удалось загрузить настройки магазина');
      }
      if (data.shop) return data.shop;

      const created = await api.PUT('/api/shop');
      if (created.error || !created.data) {
        throw new Error(created.error?.error ?? 'Не удалось создать магазин');
      }
      return created.data.shop;
    },
  });
}

type WbAction = { action: 'connect'; token: string } | { action: 'check' | 'disconnect' };

export function useWbConnection() {
  const queryClient = useQueryClient();
  return useMutation({
    gcTime: 0,
    retry: false,
    mutationFn: async (input: WbAction) => {
      const { error } = await (
        input.action === 'connect'
          ? api.PUT('/api/shop/wb-token', { body: { token: input.token } })
          : input.action === 'check'
            ? api.POST('/api/shop/wb-token/check')
            : api.DELETE('/api/shop/wb-token')
      ).catch(() => {
        throw new Error('Нет связи с сервером. Повторите попытку.');
      });
      if (error) throw new Error(error.details?.[0] ?? error.error ?? 'Ошибка подключения WB');
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: SHOP_QUERY_KEY }),
  });
}
