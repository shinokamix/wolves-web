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
      const { data } = await api.GET('/api/shop');
      if (!data) {
        throw new Error('Не удалось загрузить настройки магазина');
      }
      if (data.shop) return data.shop;

      const created = await api.PUT('/api/shop');
      if (!created.data) {
        throw new Error('Не удалось создать магазин');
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
    networkMode: 'always',
    mutationFn: async (input: WbAction) => {
      if (input.action === 'connect') {
        await api.PUT('/api/shop/wb-token', { body: { token: input.token } });
      } else if (input.action === 'check') {
        await api.POST('/api/shop/wb-token/check');
      } else {
        await api.DELETE('/api/shop/wb-token');
      }
    },
    onSettled: (_, error, input) => {
      if (!error || (input.action === 'check' && navigator.onLine)) {
        return queryClient.invalidateQueries({ queryKey: SHOP_QUERY_KEY });
      }
      return undefined;
    },
  });
}
