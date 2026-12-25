export class SessionExpired extends Error {
  constructor() {
    super('Сессия истекла. Войдите снова.');
  }
}

export function requestError(status: number, message?: string) {
  if (!status)
    return new Error(
      navigator.onLine
        ? 'Нет связи с сервером. Проверьте подключение и попробуйте снова.'
        : 'Нет подключения к интернету.',
    );
  if (status === 401) return new SessionExpired();
  if (typeof message === 'string' && /[а-яё]/i.test(message)) return new Error(message);
  if (status === 429) return new Error('Слишком много запросов. Попробуйте позже.');
  if (status >= 500) return new Error('Сервер временно недоступен. Попробуйте позже.');
  return new Error('Не удалось выполнить запрос. Попробуйте ещё раз.');
}
