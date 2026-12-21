import React, { useState } from 'react';
import styled from '@emotion/styled';
import { CheckCircle, FileXls, UploadSimple, X } from '@phosphor-icons/react';
import { Button } from '@/shared/ui';
import { useUploadReportMutation } from '../api/use-reports';
import type { Marketplace } from '../model/marketplaces';

interface ReportUploadCardProps {
  compact: boolean;
  fileInputRef: React.RefObject<HTMLInputElement>;
  marketplace: Marketplace;
}

const uploadHint = {
  wb: 'Загрузите детализации XLSX из раздела «Финансовые отчёты» в кабинете WB.',
  ozon: 'Загрузите полный XLSX «По начислениям» из раздела «Финансы → Экономика магазина».',
  yandex: 'Загрузите полный XLSX «О платежах за период» из раздела «Финансы → Финансовые отчёты».',
  megamarket:
    'Подготовьте XLSX из кабинета Мегамаркета с колонками «Дата операции», «Операция», «Продажи, руб.» и «К выплате, руб.». Укажите суммы возвратов со знаком минус.',
} satisfies Record<Marketplace, string>;

const Container = styled.section`
  display: flex;
  flex-direction: column;
  .dropzone {
    flex: 1;
    justify-content: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    padding: 36px 24px;
    border: 1px dashed var(--border);
    border-radius: var(--radius-panel);
    background: var(--bg);
    text-align: center;
  }

  .dropzone[data-dragging='true'] {
    border-color: var(--text);
    background: var(--subtle);
  }

  .dropzone h2 {
    margin: 0;
    font-size: 17px;
    font-weight: 600;
  }

  .dropzone-hint {
    max-width: 420px;
    font-size: 13px;
    color: var(--muted);
    line-height: 1.55;
  }

  .dropzone + .banner {
    margin-top: 12px;
  }
  .banner {
    overflow-wrap: anywhere;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 14px;
    border-radius: var(--radius);
    font-size: 13px;
  }

  .banner-error {
    background: var(--danger-bg);
    color: var(--danger);
  }

  .banner-ok {
    border: 1px solid var(--border);
    background: var(--bg);
    color: var(--text);
  }

  .banner-body {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .close-btn {
    width: 24px;
    height: 24px;
    border: none;
    border-radius: var(--radius);
    background: transparent;
    color: var(--muted);
    display: inline-grid;
    place-items: center;
    cursor: pointer;
    flex-shrink: 0;
  }

  @media (hover: hover) {
    .close-btn:hover {
      background: var(--subtle);
      color: var(--text);
    }
  }
`;

export function ReportUploadCard({ compact, fileInputRef, marketplace }: ReportUploadCardProps) {
  const upload = useUploadReportMutation(marketplace);
  const [dragging, setDragging] = useState(false);
  const handleFiles = (files: FileList | null) => {
    if (files?.length && !upload.isPending) upload.mutate(Array.from(files));
  };

  const fileInput = (
    <input
      ref={fileInputRef}
      hidden
      type="file"
      accept=".xlsx"
      multiple
      disabled={upload.isPending}
      onChange={(event) => {
        handleFiles(event.target.files);
        event.target.value = '';
      }}
    />
  );

  if (compact && upload.isIdle) return fileInput;
  return (
    <Container>
      {fileInput}
      {!compact && (
        <div
          className="dropzone"
          data-dragging={dragging}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            handleFiles(event.dataTransfer.files);
          }}
        >
          <FileXls size={34} weight="duotone" color="var(--muted)" />
          <h2>{upload.isPending ? 'Загружаем отчёт…' : 'Загрузка из Excel'}</h2>
          <div className="dropzone-hint">{uploadHint[marketplace]}</div>
          <Button
            variant="secondary"
            type="button"
            disabled={upload.isPending}
            onClick={() => fileInputRef.current?.click()}
          >
            <UploadSimple size={16} />
            {upload.isPending ? 'Загружаем…' : 'Выбрать файлы'}
          </Button>
        </div>
      )}
      {!upload.isIdle && (compact || !upload.isPending) && (
        <div
          className={upload.isError ? 'banner banner-error' : 'banner banner-ok'}
          role={upload.isError ? 'alert' : 'status'}
        >
          {upload.isPending && 'Загружаем отчёты…'}
          {upload.isError && <span>{upload.error.message}</span>}
          {upload.isSuccess && (
            <span className="banner-body">
              <CheckCircle size={16} color="var(--positive)" />
              Добавлено отчётов: {upload.data.created} · Обновлено: {upload.data.updated}
            </span>
          )}
          {!upload.isPending && (
            <button
              type="button"
              className="close-btn"
              aria-label="Скрыть уведомление"
              onClick={() => upload.reset()}
            >
              <X size={14} />
            </button>
          )}
        </div>
      )}
    </Container>
  );
}
