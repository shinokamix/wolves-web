import React, { useEffect, useLayoutEffect, useState } from 'react';
import { Form } from '@base-ui/react/form';
import { Tabs } from '@base-ui/react/tabs';
import { Link } from '@tanstack/react-router';
import {
  Check,
  Copy,
  Minus,
  Plus,
  ArrowCounterClockwise,
  WarningCircle,
  Clock,
} from '@phosphor-icons/react';
import { Badge, BrandMark, Button, Card, Hint, SelectField, TextField } from '@/shared/ui';
import { formatRub } from '@/shared/lib/format';
import { Page } from './styles';

const sections = [
  { title: 'Компоненты', content: Components },
  { title: 'Основы', content: Foundations },
  { title: 'Примеры', content: Examples },
];

const colors = [
  ['bg', 'Фон'],
  ['surface', 'Панель'],
  ['muted', 'Подпись'],
  ['text', 'Текст'],
  ['positive', 'Рост'],
  ['warning', 'Внимание'],
  ['danger', 'Ошибка'],
] as const;

function PaletteSamples() {
  const [values, setValues] = useState<string[]>([]);
  const [status, setStatus] = useState('');
  useLayoutEffect(() => {
    const styles = getComputedStyle(document.documentElement);
    setValues(colors.map(([name]) => styles.getPropertyValue('--' + name).trim()));
  }, []);
  useEffect(() => {
    if (!status) return undefined;
    const timer = window.setTimeout(() => setStatus(''), 1800);
    return () => window.clearTimeout(timer);
  }, [status]);
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setStatus(value);
    } catch {
      setStatus('error');
    }
  }
  return (
    <>
      <div className="heading">
        <h2>Палитра</h2>
        <small role="status">
          {status === 'error'
            ? 'Не удалось скопировать'
            : status
              ? 'Скопировано ' + status
              : 'Нажмите на цвет, чтобы скопировать'}
        </small>
      </div>
      <div className="swatches">
        {colors.map(([name, label], i) => {
          const value = values[i] ?? '';
          return (
            <button
              key={name}
              data-copied={status === value || undefined}
              aria-label={'Скопировать ' + label + ' ' + value}
              onClick={() => void copy(value)}
            >
              <span className="sample" style={{ background: 'var(--' + name + ')' }}>
                {status && status === value ? <Check size={18} /> : <Copy size={17} />}
              </span>
              {label}
              <code>{value}</code>
            </button>
          );
        })}
      </div>
    </>
  );
}

function Foundations() {
  return (
    <>
      <PaletteSamples />
      <div className="heading">
        <h2>Типографика</h2>
        <small>Onest · IBM Plex Mono</small>
      </div>
      <div className="type">
        <div>
          <small>Заголовок</small>
          <span data-sample="" className="display">
            Обзор магазина
          </span>
          <code>32 / 40 · 500</code>
        </div>
        <div>
          <small>Раздел</small>
          <h2 data-sample="">Динамика продаж</h2>
          <code>18 / 27 · 500</code>
        </div>
        <div>
          <small>Текст</small>
          <span data-sample="">Данные обновлены сегодня</span>
          <code>14 / 21 · 400</code>
        </div>
        <div>
          <small>Подпись</small>
          <small data-sample="">За последние 7 дней</small>
          <code>12 / 18 · 400</code>
        </div>
        <div>
          <small>Моно</small>
          <code data-sample="">WB-04821</code>
          <code>12 / 18 · 400</code>
        </div>
      </div>
      <div className="heading">
        <h2>Скругления</h2>
      </div>
      <div className="line radii">
        {['radius-sm', 'radius', 'radius-panel'].map((name) => (
          <code key={name} style={{ borderRadius: 'var(--' + name + ')' }}>
            --{name}
          </code>
        ))}
      </div>
    </>
  );
}

const periods = [
  { value: 'week', label: 'За неделю' },
  { value: 'month', label: 'За месяц' },
];
function Components() {
  const [count, setCount] = useState(1);
  const [period, setPeriod] = useState('week');
  const [state, setState] = useState<'idle' | 'pending' | 'done'>('idle');
  const pending = state === 'pending';
  useEffect(() => {
    if (!pending) return undefined;
    // Simulated latency belongs only to the gallery.
    const timer = window.setTimeout(() => setState('done'), 900);
    return () => window.clearTimeout(timer);
  }, [pending]);
  return (
    <div className="catalog">
      <section>
        <div>
          <h2>Кнопки</h2>
          <p>Добавьте или уберите позицию. При нуле удаление недоступно.</p>
        </div>
        <div className="line">
          <Button onClick={() => setCount(count + 1)}>
            <Plus size={16} />
            Добавить
          </Button>
          <Button
            variant="secondary"
            aria-label="Убрать"
            disabled={!count}
            onClick={() => setCount(count - 1)}
          >
            <Minus size={16} />
            <span className="remove-text">Убрать</span>
          </Button>
          <Button
            variant="ghost"
            aria-label="Сбросить"
            disabled={!count}
            onClick={() => setCount(0)}
          >
            <ArrowCounterClockwise size={16} />
            <span className="reset-text">Сбросить</span>
          </Button>
          <output aria-label="Количество">{count}</output>
        </div>
      </section>
      <section>
        <div>
          <h2>Форма</h2>
          <p>Проверка названия, ожидание и результат. Данные остаются на странице.</p>
        </div>
        <Form
          className="fields"
          onFormSubmit={() => {
            if (!pending) setState('pending');
          }}
        >
          <TextField
            name="report"
            label="Название отчёта"
            placeholder="Продажи за неделю"
            readOnly={pending}
            hint={state === 'done' ? 'Название проверено' : 'Не менее двух символов'}
            onValueChange={() => setState('idle')}
            validate={(value) =>
              typeof value !== 'string' || value.trim().length < 2
                ? 'Введите хотя бы два символа'
                : null
            }
          />
          <Button type="submit" focusableWhenDisabled disabled={pending} aria-busy={pending}>
            {pending ? 'Проверяем…' : 'Проверить'}
          </Button>
          <span className="sr" role="status">
            {pending ? 'Проверяем название' : state === 'done' ? 'Название проверено' : ''}
          </span>
        </Form>
      </section>
      <section>
        <div>
          <h2>Выбор периода</h2>
          <p>Откройте меню и выберите период стрелками или мышью.</p>
        </div>
        <div className="line">
          <SelectField label="Период" value={period} items={periods} onValueChange={setPeriod} />
          <span className="period">{period === 'week' ? '12–18 января' : '1–31 января'}</span>
        </div>
      </section>
      <section>
        <div>
          <h2>Статусы</h2>
          <p>У каждого состояния есть подпись и свой значок.</p>
        </div>
        <div className="line">
          <Badge>
            <Clock size={14} />В обработке
          </Badge>
          <Badge className="positive">
            <Check size={14} />
            Готово
          </Badge>
          <Badge className="warning">
            <WarningCircle size={14} />
            Нужна проверка
          </Badge>
          <Badge className="danger">
            <WarningCircle size={14} />
            Ошибка
          </Badge>
        </div>
      </section>
      <section>
        <div>
          <h2>Подсказки</h2>
          <p>Перейдите от одного показателя к другому.</p>
        </div>
        <div className="line definitions">
          <span>
            Продажи <Hint label="О продажах">Стоимость продаж за вычетом возвратов.</Hint>
          </span>
          <span>
            Удержания{' '}
            <Hint label="Об удержаниях">Разница между продажами и начислением магазина.</Hint>
          </span>
          <span>
            К выплате{' '}
            <Hint label="О выплате">Начисление после удержаний, до налогов и себестоимости.</Hint>
          </span>
        </div>
      </section>
    </div>
  );
}

const metrics = [
  { name: 'Продажи', values: [540, 620, 470, 810, 760, 690, 920] },
  { name: 'К выплате', values: [405, 510, 310, 640, 520, 490, 710] },
  { name: 'Логистика', values: [80, 48, 98, 84, 120, 105, 90] },
] as const;
function Examples() {
  const [metric, setMetric] = useState<(typeof metrics)[number]>(metrics[0]);
  return (
    <>
      <div className="heading">
        <h2>Аналитика</h2>
        <small>Демонстрационные данные</small>
      </div>
      <Card className="report">
        <div className="line">
          {metrics.map((item) => (
            <Button
              key={item.name}
              variant={item === metric ? 'secondary' : 'ghost'}
              aria-pressed={item === metric}
              onClick={() => setMetric(item)}
            >
              {item.name}
            </Button>
          ))}
        </div>
        <div className="display">
          {formatRub(metric.values.reduce<number>((a, b) => a + b, 0) * 100)}
        </div>
        <div className="bars">
          {metric.values.map((value, i) => (
            <div key={i}>
              <small>{value}</small>
              <span style={{ height: (value / Math.max(...metric.values)) * 120 }} />
              <small>{['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'][i]}</small>
            </div>
          ))}
        </div>
      </Card>
      <div className="heading">
        <h2>Диалог с аналитиком</h2>
        <small>Пример ответа</small>
      </div>
      <div className="chat">
        <div>Почему в среду снизилась выплата?</div>
        <p>
          <BrandMark />
          Продажи упали на 150 ₽, а логистика подорожала на 50 ₽. Вместе это объясняет снижение
          выплаты на 200 ₽.
        </p>
      </div>
    </>
  );
}

export default function DesignPage() {
  return (
    <Page>
      <Tabs.Root defaultValue="Компоненты">
        <header>
          <div className="title">
            <Link to="/" className="brand">
              <BrandMark />
            </Link>
            <h1>UI Kit</h1>
          </div>
          <Tabs.List aria-label="Разделы дизайн-системы">
            {sections.map(({ title }) => (
              <Tabs.Tab key={title} value={title}>
                {title}
              </Tabs.Tab>
            ))}
            <Tabs.Indicator className="tab-indicator" />
          </Tabs.List>
        </header>
        {sections.map(({ title, content: Content }) => (
          <Tabs.Panel key={title} value={title}>
            <Content />
          </Tabs.Panel>
        ))}
      </Tabs.Root>
    </Page>
  );
}
