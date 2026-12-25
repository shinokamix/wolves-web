import React, { useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { Menu } from '@base-ui/react/menu';
import { workspaceHome } from '@/shared/config';
import { Link, useNavigate } from '@tanstack/react-router';
import { CaretDown, X } from '@phosphor-icons/react';
import { SessionExpired } from '@/shared/lib/request-error';
import { Button, TextField } from '@/shared/ui';
import { useWbConnection, type ShopDto } from '../api/use-shop';
import { Actions, Backdrop, Panel, Popup } from './wb-connection.styles';

type Modal = 'connect' | 'disconnect';

export function WbConnection({ shop }: { shop: ShopDto }) {
  const navigate = useNavigate();
  const connection = useWbConnection();
  const [modal, setModal] = useState<Modal | null>(null);
  const [token, setToken] = useState('');
  const [notice, setNotice] = useState<{ role: 'status' | 'alert'; text: React.ReactNode } | null>(
    null,
  );
  const feedback = notice && <p role={notice.role}>{notice.text}</p>;
  const expires = shop.wbTokenExpiresAt ? new Date(shop.wbTokenExpiresAt) : null;
  const remaining = expires ? expires.getTime() - Date.now() : Infinity;
  const expired = remaining <= 0;
  const rejected = expired || shop.wbTokenRejected;
  const soon = !rejected && remaining <= 7 * 86400000;
  const pending = connection.isPending;
  const removing = modal === 'disconnect';

  function changeModal(next: Modal | null) {
    setModal(next);
    setToken('');
    setNotice(null);
  }

  function submit(action: Modal | 'check') {
    if (pending) return;
    setNotice(null);
    connection.mutate(action === 'connect' ? { action, token: token.trim() } : { action }, {
      onSuccess: () => {
        changeModal(null);
        if (action === 'connect') void navigate({ to: workspaceHome() });
        if (action === 'check')
          setNotice({
            role: 'status',
            text: 'Подключение проверено.',
          });
        if (action === 'disconnect')
          setNotice({ role: 'status', text: 'Токен удалён из магазина.' });
      },
      onError: (reason) =>
        setNotice({
          role: 'alert',
          text:
            reason instanceof SessionExpired ? (
              <>
                {reason.message} <Link to="/login">Войти</Link>
              </>
            ) : (
              reason.message
            ),
        }),
      onSettled: () => connection.reset(),
    });
  }

  return (
    <Panel>
      <header>
        <div>
          <h2>Wildberries</h2>
          {!expires ? (
            <p>Подключите доступ к финансовым отчётам Wildberries.</p>
          ) : rejected ? (
            <p className="error">
              {expired ? 'Срок действия токена истёк' : 'Подключение недоступно'}
            </p>
          ) : soon ? (
            <p className="warning">
              Токен действует до{' '}
              {expires.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}
            </p>
          ) : (
            <p className="connected">Подключено</p>
          )}
        </div>
        {expires ? (
          <Menu.Root>
            <Button
              variant="secondary"
              render={<Menu.Trigger />}
              disabled={pending}
              loading={pending && !modal}
            >
              Управление <CaretDown size={14} />
            </Button>
            <Menu.Portal>
              <Menu.Positioner align="end" sideOffset={4} style={{ zIndex: 90 }}>
                <Actions>
                  <Menu.Item onClick={() => submit('check')}>Проверить подключение</Menu.Item>
                  <Menu.Item onClick={() => changeModal('connect')}>Заменить токен</Menu.Item>
                  <Menu.Item onClick={() => changeModal('disconnect')}>Отключить</Menu.Item>
                </Actions>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.Root>
        ) : (
          <Button disabled={pending} onClick={() => changeModal('connect')}>
            Подключить
          </Button>
        )}
      </header>
      {expires && (rejected || soon) && (
        <Button className="renew" disabled={pending} onClick={() => changeModal('connect')}>
          Обновить токен
        </Button>
      )}
      {!modal && feedback}
      {!modal && pending && <p role="status">Проверяем подключение…</p>}

      <Dialog.Root
        open={modal !== null}
        onOpenChange={(open) => {
          if (!open && !pending) changeModal(null);
        }}
      >
        <Dialog.Portal>
          <Backdrop />
          <Popup>
            <Dialog.Close className="close" disabled={pending} aria-label="Закрыть">
              <X size={18} />
            </Dialog.Close>
            <Dialog.Title>
              {removing
                ? 'Отключить Wildberries?'
                : expires
                  ? 'Заменить токен WB'
                  : 'Подключить Wildberries'}
            </Dialog.Title>
            <Dialog.Description>
              {removing ? (
                'Удалим токен из магазина. Отозвать сам токен можно в кабинете WB.'
              ) : (
                <>
                  В разделе{' '}
                  <a
                    href="https://seller.wildberries.ru/api-integrations"
                    target="_blank"
                    rel="noreferrer"
                  >
                    «Интеграции с API»
                  </a>{' '}
                  выберите ручную интеграцию. Создайте базовый токен для категории «Финансы» с
                  доступом «Только чтение».
                </>
              )}
            </Dialog.Description>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (modal && (removing || token.trim())) submit(modal);
              }}
            >
              {!removing && (
                <TextField
                  name="wb-token"
                  label="API-токен"
                  type="password"
                  autoComplete="off"
                  maxLength={8192}
                  placeholder="Вставьте токен WB"
                  hint="Для другого магазина используйте отдельный аккаунт Pulse."
                  value={token}
                  disabled={pending}
                  onChange={(event) => {
                    setToken(event.target.value);
                    setNotice(null);
                  }}
                />
              )}
              {feedback}
              <footer>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={pending}
                  onClick={() => changeModal(null)}
                >
                  Отмена
                </Button>
                {removing ? (
                  <Button className="remove" type="submit" loading={pending}>
                    Отключить
                  </Button>
                ) : (
                  <Button type="submit" loading={pending} disabled={!token.trim()}>
                    {expires ? 'Заменить' : 'Подключить'}
                  </Button>
                )}
              </footer>
            </form>
          </Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </Panel>
  );
}
