import React, { useRef, useState } from 'react';
import styled from '@emotion/styled';
import { CheckCircle, FileXls, UploadSimple, X } from '@phosphor-icons/react';
import { formatDateRange, formatRub } from '@/shared/lib/format';
import { Button } from '@/shared/ui';
import { useUploadReportMutation, type UploadedReportItem } from '../api/use-reports';

export interface ReportUploadCardProps {
  compact?: boolean;
  fileInputRef?: React.RefObject<HTMLInputElement>;
}

const Container = styled.section`
  .dropzone {
    max-width: 560px;
    margin: 48px auto 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    padding: 44px 28px;
    border: 1px dashed var(--border);
    border-radius: var(--radius);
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

  .banner {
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

  .close-btn:hover {
    background: var(--subtle);
    color: var(--text);
  }

  .spaced {
    max-width: 560px;
    margin: 12px auto 0;
  }
`;

export function ReportUploadCard({ compact = false, fileInputRef }: ReportUploadCardProps) {
  const internalRef = useRef<HTMLInputElement>(null);
  const inputRef = fileInputRef ?? internalRef;
  const uploadMutation = useUploadReportMutation();
  const [dragging, setDragging] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [uploadedItems, setUploadedItems] = useState<UploadedReportItem[]>([]);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || uploadMutation.isPending) {
      return;
    }

    const files = Array.from(fileList);
    const invalid = files.find((file) => !file.name.toLowerCase().endsWith('.xlsx'));
    if (invalid) {
      setErrorMessage(
        `Файл «${invalid.name}» не в формате .xlsx. Выберите детализацию отчёта реализации Wildberries.`,
      );
      return;
    }

    setErrorMessage(null);
    setUploadedItems([]);

    try {
      const uploaded = await uploadMutation.mutateAsync(files);
      setUploadedItems(uploaded);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Не удалось загрузить файл');
    } finally {
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  const fileInput = (
    <input
      ref={inputRef}
      hidden
      type="file"
      accept=".xlsx"
      multiple
      disabled={uploadMutation.isPending}
      onChange={(event) => {
        void handleFiles(event.target.files);
      }}
    />
  );

  const hasFeedback = uploadMutation.isPending || errorMessage !== null || uploadedItems.length > 0;

  const feedback = (
    <>
      {uploadMutation.isPending ? (
        <div className={compact ? 'banner banner-ok' : 'banner banner-ok spaced'} role="status">
          <span>Читаем строки и пересчитываем суммы…</span>
        </div>
      ) : null}

      {errorMessage ? (
        <div
          className={compact ? 'banner banner-error' : 'banner banner-error spaced'}
          role="alert"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            className="close-btn"
            aria-label="Скрыть ошибку"
            onClick={() => setErrorMessage(null)}
          >
            <X size={14} />
          </button>
        </div>
      ) : null}

      {uploadedItems.length > 0 ? (
        <div className={compact ? 'banner banner-ok' : 'banner banner-ok spaced'} role="status">
          <div className="banner-body">
            <CheckCircle size={16} weight="duotone" color="var(--positive)" />
            <span>
              {uploadedItems
                .map(
                  (item) =>
                    `${item.status === 'created' ? 'Загружен' : 'Обновлён'} отчёт за ${formatDateRange(item.periodStart, item.periodEnd)} · к выплате ${formatRub(item.payoutKopecks)}`,
                )
                .join(' · ')}
            </span>
          </div>
          <button
            type="button"
            className="close-btn"
            aria-label="Скрыть уведомление"
            onClick={() => setUploadedItems([])}
          >
            <X size={14} />
          </button>
        </div>
      ) : null}
    </>
  );

  if (compact) {
    if (!hasFeedback) {
      return fileInput;
    }
    return (
      <Container>
        {fileInput}
        {feedback}
      </Container>
    );
  }

  return (
    <Container>
      {fileInput}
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
          void handleFiles(event.dataTransfer.files);
        }}
      >
        <FileXls size={34} weight="duotone" color="var(--muted)" />
        <h2>
          {uploadMutation.isPending ? 'Загружаем отчёт…' : 'Загрузите первый отчёт Wildberries'}
        </h2>
        <div className="dropzone-hint">
          В ЛК WB откройте «Финансовые отчёты → Отчёты реализации → Детализация» и перетащите сюда
          файл .xlsx. Можно сразу несколько недель.
        </div>
        <Button
          type="button"
          disabled={uploadMutation.isPending}
          onClick={() => inputRef.current?.click()}
        >
          <UploadSimple size={16} />
          {uploadMutation.isPending ? 'Загружаем…' : 'Выбрать файл .xlsx'}
        </Button>
      </div>
      {feedback}
    </Container>
  );
}
