import React from 'react';
import { Button } from '@/shared/ui';
import type { Period } from '../api/use-analytics';

const periods = ['7d', '30d', '90d', '180d'] as const satisfies readonly Period[];

export function AnalyticsHeader({
  title,
  range,
  period,
  setPeriod,
}: {
  title: string;
  range?: string;
  period: Period;
  setPeriod: (period: Period) => void;
}) {
  return (
    <header className="toolbar">
      <div className="title">
        <h1>{title}</h1>
        <span className="caption">{range}</span>
      </div>
      <div className="periods" role="group" aria-label="Период">
        {periods.map((option) => (
          <Button
            key={option}
            variant="ghost"
            aria-pressed={period === option}
            onClick={() => setPeriod(option)}
          >
            {parseInt(option, 10)} дней
          </Button>
        ))}
      </div>
    </header>
  );
}
