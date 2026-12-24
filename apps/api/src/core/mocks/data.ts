const day = 86400000;
const prices = { HOODIE: 3290, JEANS: 4190, DRESS: 2890, TEE: 1290, PARKA: 7990, SHIRT: 2390 };
const colors = ['BLACK', 'BLUE', 'GREY', 'GREEN', 'WHITE'];
export const products = Object.entries(prices).flatMap(([name, price]) =>
  colors.map((color) => ({ article: name + '-' + color, price })),
);

export const stocks = products.map(({ article }, i) => ({
  article,
  ...Object.fromEntries(
    ['Коледино', 'Казань', 'Краснодар'].map((warehouse, j) => [
      warehouse,
      i === 0 ? 0 : 1 + ((i * 11 + j * 5) % 32),
    ]),
  ),
}));

// Every calendar day produces the same orders for any overlapping date ranges.
function* orders(from: string, to: string) {
  for (let time = Date.parse(from); time <= Date.parse(to); time += day) {
    const date = new Date(time).toISOString().slice(0, 10);
    const n = time / day;
    const month = new Date(time).getUTCMonth();
    for (const [i, product] of products.entries()) {
      const seasonal = product.article.startsWith('PARKA') && (month < 2 || month > 8);
      const count = i === 0 ? 0 : 1 + ((n * 7 + i * 13 + Math.floor(n / 7)) % 3) + Number(seasonal);
      for (let j = 0; j < count; j++) {
        const id = n * 1000 + i * 10 + j;
        const returned = (n + i * 3 + j * 7) % (product.article === 'JEANS-BLUE' ? 3 : 9) === 0;
        yield {
          id,
          date,
          ...product,
          returned,
          delivery:
            product.article === 'PARKA-GREY' && Math.floor(n / 7) % 4 === 0 ? 650 : 80 + i * 2,
        };
      }
    }
  }
}

export function orderCounts(from: string, to: string, article?: string) {
  const counts = new Map(
    products
      .filter((p) => !article || p.article === article)
      .map((p) => [p.article, { orders: 0, returns: 0 }]),
  );
  for (const order of orders(from, to)) {
    const count = counts.get(order.article);
    if (!count) continue;
    count.orders++;
    if (order.returned) count.returns++;
  }
  return Object.fromEntries(counts);
}

export function financialRows(from: string, to: string) {
  const rows = [];
  for (const order of orders(from, to)) {
    const { article, price, date, id } = order;
    const sale = {
      reportId: date.replaceAll('-', ''),
      rrdId: String(id * 5),
      dateFrom: date,
      dateTo: date,
      rrDate: date,
      currency: 'RUB',
      vendorCode: article,
      sellerOperName: 'Продажа',
      retailAmount: price,
      forPay: (price * 0.82).toFixed(2),
      deliveryService: 0,
      paidStorage: 0,
      paidAcceptance: 0,
      penalty: 0,
      deduction: 0,
      additionalPayment: 0,
    };
    rows.push(sale);
    const fee = { ...sale, retailAmount: 0, forPay: '0' };
    rows.push({
      ...fee,
      rrdId: String(id * 5 + 1),
      sellerOperName: 'Логистика',
      deliveryService: order.delivery,
    });
    rows.push({ ...fee, rrdId: String(id * 5 + 2), sellerOperName: 'Хранение', paidStorage: 4 });
    if (article === 'DRESS-GREY' && id % 10 === 0 && (Date.parse(date) / day) % 31 === 0)
      rows.push({ ...fee, rrdId: String(id * 5 + 3), sellerOperName: 'Штраф', penalty: 8500 });
    if (order.returned)
      rows.push({ ...sale, rrdId: String(id * 5 + 4), sellerOperName: 'Возврат' });
  }
  return rows;
}
