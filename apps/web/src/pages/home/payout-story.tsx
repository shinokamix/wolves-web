import React, { useEffect, useRef, useState } from 'react';
import { demoWeek } from '@/features/reports';
import { formatRub } from '@/shared/lib/format';

const { sales, withheld, payout, expenses, period } = demoWeek;

export function PayoutStory() {
  const section = useRef<HTMLElement>(null);
  const [count, setCount] = useState(expenses.length);
  useEffect(() => {
    const element = section.current;
    if (!element) return undefined;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      const top = element.getBoundingClientRect().top;
      const progress = (window.innerHeight * 0.78 - top) / (window.innerHeight * 0.6);
      setCount(
        motion.matches
          ? expenses.length
          : Math.round(Math.max(0, Math.min(1, progress)) * expenses.length),
      );
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    motion.addEventListener('change', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      motion.removeEventListener('change', update);
    };
  }, []);

  const remaining = expenses.slice(0, count).reduce((sum, item) => sum - item.amount, sales);
  return (
    <section ref={section} className="dark" id="breakdown">
      <div className="content story">
        <p>Пример расчёта · {period}</p>
        <h2 className="amount" aria-label={`К выплате ${formatRub(payout)}`}>
          <span aria-hidden="true">{formatRub(remaining)}</span>
        </h2>
        <p aria-hidden="true">
          {count === expenses.length
            ? 'К выплате'
            : count
              ? 'После вычета расходов'
              : 'Продажи после возвратов'}
        </p>
        <dl>
          <div>
            <dt>Продажи после возвратов</dt>
            <dd>{formatRub(sales)}</dd>
          </div>
          {expenses.map(({ category, label, amount }, index) => (
            <div key={category} data-applied={index < count}>
              <dt>{label}</dt>
              <dd>{formatRub(-amount)}</dd>
            </div>
          ))}
          <div>
            <dt>К выплате</dt>
            <dd>{formatRub(payout)}</dd>
          </div>
        </dl>
        <p>
          Wildberries удержал <strong>{formatRub(withheld)}</strong>. В OpenFigures каждую сумму
          можно проверить по строкам отчёта.
        </p>
      </div>
    </section>
  );
}
