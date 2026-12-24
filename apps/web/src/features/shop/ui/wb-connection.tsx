import React, { useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { Menu } from '@base-ui/react/menu';
import { agentEnabled } from '@/shared/config';
import { Link, useNavigate } from '@tanstack/react-router';
import { CheckCircle, DotsThree, WarningCircle, X } from '@phosphor-icons/react';
import { Badge, Button, TextField } from '@/shared/ui';
import { useWbConnection, type ShopDto } from '../api/use-shop';
import { Actions, Backdrop, Panel, Popup } from './wb-connection.styles';

type Modal = 'connect' | 'disconnect';

export function WbConnection({ shop }: { shop: ShopDto }) {
  const navigate = useNavigate();
  const connection = useWbConnection();
  const [modal, setModal] = useState<Modal | null>(null);
  const [token, setToken] = useState('');
  const [notice, setNotice] = useState<{ role: 'status' | 'alert'; text: string } | null>(null);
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
        if (action === 'connect') void navigate({ to: agentEnabled() ? '/agent' : '/overview' });
        if (action === 'check')
          setNotice({
            role: 'status',
            text: shop.wbMock ? 'Демо-магазин подключён.' : 'WB подтвердил доступ к финансам.',
          });
        if (action === 'disconnect')
          setNotice({ role: 'status', text: 'Токен удалён из магазина.' });
      },
      onError: (reason) => setNotice({ role: 'alert', text: reason.message }),
      onSettled: () => connection.reset(),
    });
  }

  return (
    <Panel>
      <header>
        <h2>Wildberries {shop.wbMock ? '· Демо' : 'API'}</h2>
        {expires ? (
          <>
            {rejected || soon ? (
              <Badge className={rejected ? 'error' : 'warning'}>
                <WarningCircle size={14} />
                {rejected ? 'Требует внимания' : 'Скоро истекает'}
              </Badge>
            ) : (
              <Badge className="ok">
                <CheckCircle size={14} />
                Подключено
              </Badge>
            )}
            <Menu.Root>
              <Menu.Trigger
                className="more"
                aria-label="Управление подключением WB"
                disabled={pending}
              >
                <DotsThree weight="bold" size={22} />
              </Menu.Trigger>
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
          </>
        ) : (
          <Button disabled={pending} onClick={() => changeModal('connect')}>
            Подключить
          </Button>
        )}
      </header>
      {expires ? (
        <>
          {rejected ? (
            <p>
              {expired ? 'Срок действия токена истёк.' : 'WB отклонил токен.'} Подключите магазин
              заново.
            </p>
          ) : shop.wbMock ? (
            <p>Обзор и агент используют демонстрационные данные.</p>
          ) : (
            <p>
              Финансы · Только чтение · Действует до{' '}
              {expires.toLocaleDateString('ru-RU', { dateStyle: 'long' })}
            </p>
          )}
          {shop.wbTokenCheckedAt && (
            <p>
              Последняя успешная проверка —{' '}
              {new Date(shop.wbTokenCheckedAt).toLocaleString('ru-RU', {
                dateStyle: 'short',
                timeStyle: 'short',
              })}
            </p>
          )}
          {(rejected || soon) && (
            <Button className="renew" disabled={pending} onClick={() => changeModal('connect')}>
              Обновить токен
            </Button>
          )}
        </>
      ) : (
        <p>
          {shop.wbMock
            ? 'Введите любое слово, например demo. Настоящий токен не нужен.'
            : 'Подключите доступ к финансовым отчётам Wildberries.'}
        </p>
      )}
      {expires && !rejected && (
        <p>
          <Link to="/overview">Открыть обзор</Link>
        </p>
      )}
      {!modal && feedback}
      {!modal && pending && <p role="status">Проверяем доступ в WB…</p>}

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
                shop.wbMock ? (
                  'Доступ к демоданным отключится.'
                ) : (
                  'Удалим токен из магазина. Отозвать сам токен можно в кабинете WB.'
                )
              ) : shop.wbMock ? (
                'Введите любое слово. Демомагазин работает без обращения в Wildberries.'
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
                  placeholder={shop.wbMock ? 'demo' : 'Вставьте токен WB'}
                  hint={
                    shop.wbMock
                      ? 'Введённое значение не сохраняется.'
                      : 'Токен хранится в зашифрованном виде.'
                  }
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
                  <Button className="remove" type="submit" disabled={pending}>
                    {pending ? 'Отключаем…' : 'Отключить'}
                  </Button>
                ) : (
                  <Button type="submit" disabled={pending || !token.trim()}>
                    {pending ? 'Проверяем…' : expires ? 'Заменить' : 'Подключить'}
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
