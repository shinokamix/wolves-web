import React, { useState } from 'react';
import { demoWeek } from '@/features/analytics';
import { formatRub } from '@/shared/lib/format';

const { sales, withheld, payout, expenses, period } = demoWeek;
const lastStep = { label: 'К выплате', amount: payout, balance: payout };
const steps = [{ label: 'Продажи после возвратов', amount: sales, balance: sales }];
let balance = sales;
for (const { label, amount } of expenses) {
  balance -= amount;
  steps.push({ label, amount: -amount, balance });
}
steps.push(lastStep);

export function PayoutStory() {
  const [step, setStep] = useState(lastStep);
  const active = steps.indexOf(step);
  const caption =
    step.amount < 0
      ? `${formatRub(step.balance - step.amount)} − ${formatRub(-step.amount)}`
      : step.label;

  return (
    <section id="breakdown">
      <div className="content story">
        <div className="story-summary">
          <p>Пример расчёта · {period}</p>
          <h2 className="amount" aria-live="polite" aria-atomic="true">
            <span key={step.balance}>{formatRub(step.balance)}</span>
          </h2>
          <p className="calculation">{caption}</p>
        </div>
        <div
          className="steps"
          role="group"
          aria-label="Этапы расчёта выплаты"
          onPointerLeave={(event) => {
            if (event.pointerType === 'mouse') setStep(lastStep);
          }}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setStep(lastStep);
          }}
        >
          {steps.map((row, index) => (
            <button
              key={row.label}
              type="button"
              data-applied={index <= active}
              aria-pressed={index === active}
              onPointerEnter={(event) => {
                if (event.pointerType === 'mouse') setStep(row);
              }}
              onFocus={() => setStep(row)}
              onClick={() => setStep(row)}
            >
              <span>{row.label}</span>
              <span className="step-amount">{formatRub(row.amount)}</span>
            </button>
          ))}
        </div>
        <p className="story-note">
          Wildberries удержал <strong>{formatRub(withheld)}</strong>. В pulse каждую сумму можно
          проверить по строкам отчёта.
        </p>
      </div>
    </section>
  );
}
