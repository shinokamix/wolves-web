import type { paths } from '@/shared/api/schema';
import type { Marketplace } from '@/shared/api/client';

export type { Marketplace } from '@/shared/api/client';
export type AddedMarketplace =
  paths['/api/reports/marketplaces']['get']['responses']['200']['content']['application/json'][number];
export type ApiMarketplace =
  paths['/api/reports/marketplaces/{marketplace}/sync']['post']['parameters']['path']['marketplace'];

export const marketplaceNames = {
  wb: 'Wildberries',
  ozon: 'Ozon',
  yandex: 'Яндекс Маркет',
  megamarket: 'Мегамаркет',
} satisfies Record<Marketplace, string>;

export const additionalMarketplaces = ['ozon', 'yandex', 'megamarket'] as const;
