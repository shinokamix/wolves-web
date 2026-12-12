import React, { useState } from 'react';
import { formatDateRange } from '@/shared/lib/format';
import { Badge } from '@/shared/ui';
import { demoPeriods } from '../model/demo';
import { Dashboard } from './overview-dashboard.styles';
import { OverviewExpenses } from './overview-expenses';
import { OverviewMetrics } from './overview-metrics';
import { OverviewTrend } from './overview-trend';

export function OverviewDemo() {
  const [index, setIndex] = useState(demoPeriods.length - 1);
  const current = demoPeriods[index];
  const previous = demoPeriods[index - 1];
  if (!current) return null;
  return (
    <Dashboard className="demo">
      <div className="toolbar">
        <div className="demo-heading">
          <h2>Обзор</h2>
          <Badge>Демо</Badge>
        </div>
        <div className="demo-period" aria-live="polite" aria-atomic="true">
          <p>{formatDateRange(current.start, current.end)}</p>
          <p className="caption">
            {previous ? 'Изменения к предыдущей неделе' : 'Первая неделя в отчёте'}
          </p>
        </div>
      </div>
      <OverviewMetrics current={current.totals} previous={previous?.totals} />
      <div className="charts">
        <OverviewTrend periods={demoPeriods} selectedIndex={index} onSelectPeriod={setIndex} />
        <OverviewExpenses reports={current.reports} totals={current.totals} />
      </div>
    </Dashboard>
  );
}
