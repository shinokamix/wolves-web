import { expect, it } from 'vitest';
import { netResult, type TaxSettings } from './tax.js';

const income: TaxSettings = { mode: 'income', rate: 6, vat: 5 };
const expenses: TaxSettings = { mode: 'income-expenses', rate: 15, vat: 7 };

it('extracts VAT before applying income tax to sales, independently of WB fees', () => {
  // 1,050 gross includes 50 VAT. Income tax is 60 even though WB pays only 800.
  expect(netResult(105000, 80000, 40000, income)).toEqual({
    tax: 11000,
    profit: 29000,
    margin: 27.62,
  });
  expect(netResult(105000, 70000, null, income)).toEqual({
    tax: 11000,
    profit: null,
    margin: null,
  });
});

it('deducts VAT and cost from payout before taxing the remaining profit', () => {
  // 70 VAT plus 15% of (800 - 70 - 400) = 119.50
  expect(netResult(107000, 80000, 40000, expenses)).toEqual({
    tax: 11950,
    profit: 28050,
    margin: 26.21,
  });
  expect(netResult(107000, 80000, null, expenses)).toEqual({
    tax: null,
    profit: null,
    margin: null,
  });
});

it('keeps VAT but charges no simplified tax on a loss', () => {
  expect(netResult(107000, 80000, 80000, expenses)).toEqual({
    tax: 7000,
    profit: -7000,
    margin: -6.54,
  });
});

it.each([0, -10500])('charges neither VAT nor income tax when net sales are %i', (sales) => {
  expect(netResult(sales, -8000, -4000, income)).toEqual({ tax: 0, profit: -4000, margin: null });
});

it('accepts zero cost and rounds a half kopeck up with fractional rates', () => {
  expect(netResult(100, 90, 0, { mode: 'income', rate: 6.5, vat: 0 })).toEqual({
    tax: 7,
    profit: 83,
    margin: 83,
  });
});

it('supports VAT without simplified tax', () => {
  expect(netResult(10500, 8000, 3000, { mode: 'none', rate: 0, vat: 5 })).toEqual({
    tax: 500,
    profit: 4500,
    margin: 42.86,
  });
});
