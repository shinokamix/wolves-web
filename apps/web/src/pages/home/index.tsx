import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUp, ArrowUpRight, Check, List, Plus, X } from '@phosphor-icons/react';
import { Link } from '@tanstack/react-router';
import { BrandMark, Button } from '@/shared/ui';
import { Film } from './film';
import { PayoutStory } from './payout-story';
import { Landing } from './styles';

const features = [
  {
    scene: 'packing',
    label: 'Структура удержаний',
    text: 'Посмотрите, сколько ушло на комиссию, логистику, хранение и приёмку.',
  },
  {
    scene: 'orders',
    label: 'Динамика продаж',
    text: 'Сравните недели. Узнайте, как менялись продажи, выплаты и доля расходов Wildberries.',
  },
  {
    scene: 'checking',
    label: 'Проверка начислений',
    text: 'Откройте статью расходов и сверьте сумму с исходной операцией, датой и артикулом в отчёте.',
  },
] as const;

const plans = [
  {
    name: 'Бесплатно',
    price: '0 ₽',
    features: [
      'Один магазин, до двух отчётов XLSX',
      'Оценка суммы к возврату',
      'Предварительный расчёт УСН',
      '3 пробных запроса к ИИ-аналитику',
    ],
  },
  {
    name: 'Соло',
    price: '990 ₽',
    features: [
      'Один магазин, безлимитные отчёты',
      'Синхронизация с WB только для чтения',
      'Проверка удержаний и претензии',
      'Полный расчёт налогов',
      '30 запросов к ИИ-аналитику в месяц',
    ],
  },
  {
    name: 'Бизнес',
    price: '1 490 ₽',
    features: [
      'Все возможности «Соло»',
      'До трёх магазинов',
      'Доступ для бухгалтера только для чтения',
      'Безлимитные запросы к ИИ-аналитику',
    ],
  },
];

const questions = [
  [
    'С чего начать?',
    'Зарегистрируйтесь по почте и укажите название магазина. Скачайте детализацию отчёта реализации в кабинете Wildberries и загрузите файл XLSX в OpenFigures.',
  ],
  [
    'Нужен ли API-ключ Wildberries?',
    'Нет. Для анализа достаточно файла с детализацией отчёта. OpenFigures не запрашивает логин или пароль от кабинета продавца.',
  ],
  [
    'Можно загрузить несколько отчётов сразу?',
    'Да. Выберите несколько файлов XLSX при загрузке. Отчёты за один и тот же период объединятся в общую сводку.',
  ],
  [
    'Что входит в удержания?',
    'В сводке это разница между продажами и выплатой. В неё входят комиссия и эквайринг, логистика, хранение, приёмка, штрафы и другие удержания. Доплаты и компенсации уменьшают эту сумму.',
  ],
  [
    'Сумма к выплате — это чистая прибыль?',
    'Нет. Это сумма, которую начислил Wildberries после удержаний. Для расчёта прибыли нужно дополнительно учесть себестоимость, налоги и другие расходы бизнеса.',
  ],
];

function Brand() {
  return (
    <a className="brand" href="#top" aria-label="OpenFigures — в начало">
      <BrandMark />
      OpenFigures
    </a>
  );
}

const navigation = [
  ['#breakdown', 'Как это работает'],
  ['#features', 'Возможности'],
  ['#pricing', 'Тарифы'],
  ['#faq', 'Вопросы'],
] as const;

function Header() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return undefined;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setOpen(false);
      toggle.current?.focus();
    }
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [open]);

  return (
    <header
      className="glass dark"
      data-open={open}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <Brand />
      <button
        type="button"
        className="menu"
        ref={toggle}
        aria-label={open ? 'Закрыть меню' : 'Открыть меню'}
        aria-controls="navigation"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? <X size={24} /> : <List size={24} />}
      </button>
      <nav id="navigation" aria-label="Разделы страницы">
        {navigation.map(([href, label]) => (
          <a key={href} href={href} onClick={() => setOpen(false)}>
            {label}
          </a>
        ))}
        <Link to="/demo">Демо</Link>
      </nav>
      <Button nativeButton={false} render={<Link to="/login" />}>
        Войти
      </Button>
    </header>
  );
}

function Start() {
  return (
    <Button className="start" nativeButton={false} render={<Link to="/register" />}>
      Начать бесплатно <ArrowUpRight size={20} />
    </Button>
  );
}

function Features() {
  const [selected, setSelected] = useState<(typeof features)[number]>(features[0]);
  return (
    <section className="section features" id="features">
      <div>
        <h2>
          Один файл.
          <br />
          Вся картина.
        </h2>
        <p>Загрузите детализацию отчёта WB в XLSX. Подключать API не нужно.</p>
        <div className="choices">
          {features.map((feature) => (
            <div key={feature.scene}>
              <h3>
                <button
                  type="button"
                  aria-expanded={selected === feature}
                  aria-controls={feature.scene}
                  onClick={() => setSelected(feature)}
                >
                  {feature.label} <ArrowRight size={22} />
                </button>
              </h3>
              <p id={feature.scene} hidden={selected !== feature}>
                {feature.text}
              </p>
            </div>
          ))}
        </div>
        <Link className="demo-link" to="/demo">
          Демо без регистрации <ArrowUpRight size={18} />
        </Link>
      </div>
      <div className="feature-media">
        <Film key={selected.scene} scene={selected.scene} />
      </div>
    </section>
  );
}

export default function HomePage() {
  useEffect(() => {
    const previous = document.title;
    document.title = 'OpenFigures — финансовая аналитика для продавцов Wildberries';
    return () => {
      document.title = previous;
    };
  }, []);
  return (
    <Landing id="top">
      <Header />
      <main>
        <section className="hero dark cinematic">
          <div className="content">
            <h1>
              Видеть больше,
              <br />
              чем продажи.
            </h1>
            <p>Финансовая аналитика для продавцов Wildberries.</p>
            <Start />
          </div>
          <Film scene="cover" />
        </section>
        <PayoutStory />
        <div className="content">
          <Features />
          <section className="section pricing" id="pricing">
            <div className="intro">
              <h2>Тарифы</h2>
              <p>Планируемые цены и условия. Платные подписки пока недоступны.</p>
            </div>
            <div className="plans">
              {plans.map(({ name, price, features: benefits }) => (
                <article key={name}>
                  <h3>{name}</h3>
                  <p>
                    <strong>{price}</strong> в месяц
                  </p>
                  <ul>
                    {benefits.map((benefit) => (
                      <li key={benefit}>
                        <Check size={17} aria-hidden="true" />
                        {benefit}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </section>
          <section className="section faq" id="faq">
            <h2>Вопросы</h2>
            <div>
              {questions.map(([question, answer]) => (
                <details key={question}>
                  <summary>
                    {question}
                    <Plus size={20} aria-hidden="true" />
                  </summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </section>
        </div>
        <section className="finish dark cinematic">
          <div className="content">
            <h2>
              Ваш бизнес.
              <br />
              Ваши цифры.
            </h2>
            <Start />
          </div>
          <Film scene="finish" />
        </section>
      </main>
      <footer className="dark">
        <div className="content">
          <Brand />
          <div className="footer-links">
            <Link to="/demo">Демо</Link>
            <Link to="/login">Войти</Link>
            <a href="#top">
              Наверх <ArrowUp size={16} />
            </a>
          </div>
        </div>
      </footer>
    </Landing>
  );
}
