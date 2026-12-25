import { tool } from 'langchain';
import { z } from 'zod';
import { metric as moneyMetric } from '../../analytics/index.js';
import type { WbClient } from '../../wb/index.js';
import { chartSchema, type ChartData } from '../agent.schema.js';

const titles: Record<ChartData['metric'], string> = {
  sales: 'Продажи',
  payout: 'К выплате',
  expenses: 'Расходы WB',
  returns: 'Возвраты',
  commission: 'Комиссия и эквайринг',
  logistics: 'Логистика',
  storage: 'Хранение',
  acceptance: 'Приёмка',
  penalties: 'Штрафы',
  deductions: 'Прочие удержания',
  adjustments: 'Доплаты и компенсации',
  unclassified: 'Нераспознанные начисления',
  orders: 'Заказы',
  stocks: 'Остатки по складам',
};

export type ChartSource = {
  current?: Pick<ChartData, 'articles' | 'range'> & {
    rows: { label: string; current: Partial<Record<ChartData['metric'], number>> }[];
  };
};

const date = new Intl.DateTimeFormat('ru-RU', { timeZone: 'UTC', dateStyle: 'medium' });

export function chartTool(charts: ChartData[], source: ChartSource, wb: WbClient) {
  const available: ChartData['metric'][] = [...moneyMetric.options];
  if (wb.getOrders) available.push('orders');
  if (wb.getStocks) available.push('stocks');
  return tool(
    ({ type, metric }) => {
      if (charts.length >= 2) return JSON.stringify({ rendered: false, reason: 'Лимит графиков' });
      if (!source.current?.rows.length)
        return JSON.stringify({
          rendered: false,
          reason: 'Нет полных данных. Запроси показатель без фильтров строк, limit и offset.',
        });
      const { rows, range, articles } = source.current;
      const values = new Map<string, number>();
      for (const { label, current } of rows) {
        const value = current[metric];
        if (value !== undefined) values.set(label, value);
      }
      if (values.size !== rows.length)
        return JSON.stringify({
          rendered: false,
          reason: 'В последней выборке нет этого показателя.',
        });

      const count = metric === 'orders' || metric === 'stocks';
      const divisor = count ? 1 : 100;
      const labels: string[] = [];
      if (range) {
        const { from, to } = range;
        for (let day = Date.parse(from); day <= Date.parse(to); day += 86400000)
          labels.push(new Date(day).toISOString().slice(0, 10));
      } else {
        labels.push(...values.keys());
      }
      // Sum money in kopecks before converting to rubles.
      let total = 0;
      const points = labels.map((label) => {
        const amount = values.get(label) ?? 0;
        total += amount;
        return { label, value: amount / divisor };
      });
      const value = total / divisor;
      const scope =
        articles.length > 1
          ? `Артикулов в выборке: ${articles.length}`
          : (articles[0] ?? 'Весь магазин');
      const period = range ? date.formatRange(new Date(range.from), new Date(range.to)) : '';
      const title = [titles[metric], scope, period].filter(Boolean).join(' · ');
      const chart = chartSchema.safeParse({
        title,
        metric,
        articles,
        range,
        type,
        value,
        unit: count ? 'шт.' : '₽',
        points,
      });
      if (!chart.success)
        return JSON.stringify({
          rendered: false,
          reason: 'Не удалось построить график по этим данным.',
        });
      charts.push(chart.data);
      return JSON.stringify({ rendered: true, title, value, unit: chart.data.unit });
    },
    {
      name: 'render_chart',
      description:
        'Покажи последнюю полную выборку. Для динамики используй line, для складов bar. Не более двух графиков за ответ.',
      schema: z.object({ type: chartSchema.shape.type, metric: z.enum(available) }),
    },
  );
}
