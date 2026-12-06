import React, { useEffect, useState } from 'react';
import { Form } from '@base-ui/react/form';
import styled from '@emotion/styled';
import { Eye, EyeSlash } from '@phosphor-icons/react';
import { Link, useNavigate } from '@tanstack/react-router';
import { authClient } from '@/shared/api/auth-client';
import { Button, TextField } from '@/shared/ui';

export interface AuthFormProps {
  mode: 'login' | 'register';
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const AuthShell = styled.main`
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;

  section {
    width: 100%;
    max-width: 380px;
    padding: 24px;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
  }

  h1 {
    margin: 0 0 6px;
    font-size: 20px;
  }

  header p {
    margin: 0 0 20px;
    font-size: 13px;
    color: var(--muted);
  }

  form {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .alert {
    padding: 10px 12px;
    border-radius: var(--radius);
    background: var(--danger-bg);
    color: var(--danger);
    font-size: 13px;
  }

  .eye {
    display: inline-flex;
    padding: 4px;
    border: none;
    background: transparent;
    color: var(--muted);
    cursor: pointer;
  }

  footer {
    margin-top: 16px;
    padding-top: 16px;
    border-top: 1px solid var(--border);
    display: flex;
    justify-content: space-between;
    font-size: 13px;
    color: var(--muted);
  }

  footer a {
    color: var(--text);
    font-weight: 500;
    text-decoration: none;
  }
`;

type MappedAuthError = {
  field?: 'email' | 'password';
  message: string;
};

const AUTH_ERRORS: Record<string, MappedAuthError> = {
  USER_ALREADY_EXISTS: { field: 'email', message: 'Аккаунт с этим email уже существует' },
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: {
    field: 'email',
    message: 'Аккаунт с этим email уже существует',
  },
  INVALID_EMAIL: { field: 'email', message: 'Введите корректный email' },
  PASSWORD_TOO_SHORT: { field: 'password', message: 'Пароль должен содержать минимум 8 символов' },
  PASSWORD_TOO_LONG: { field: 'password', message: 'Пароль слишком длинный' },
  INVALID_EMAIL_OR_PASSWORD: { message: 'Неверный email или пароль' },
  INVALID_PASSWORD: { message: 'Неверный email или пароль' },
  USER_NOT_FOUND: { message: 'Неверный email или пароль' },
  TOO_MANY_REQUESTS: { message: 'Слишком много попыток. Попробуйте через минуту' },
};

function readString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function validateEmail(value: unknown): string | null {
  const email = readString(value).trim();
  if (!email) {
    return 'Введите email';
  }
  return EMAIL_RE.test(email) ? null : 'Проверьте формат, например seller@brand.ru';
}

function mapAuthError(code?: string): MappedAuthError {
  if (code && AUTH_ERRORS[code]) {
    return AUTH_ERRORS[code];
  }
  return { message: 'Не удалось выполнить запрос. Попробуйте ещё раз' };
}

export function AuthForm({ mode }: AuthFormProps) {
  const navigate = useNavigate();
  const { data: session, refetch } = authClient.useSession();
  const [showPassword, setShowPassword] = useState(false);
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isRegister = mode === 'register';

  useEffect(() => {
    if (session?.user) {
      void navigate({ to: '/', replace: true });
    }
  }, [navigate, session]);

  const validatePassword = (value: unknown) => {
    const password = readString(value);
    if (!password) {
      return isRegister ? 'Придумайте пароль' : 'Введите пароль';
    }
    if (isRegister && password.length < 8) {
      return `Минимум 8 символов (сейчас ${password.length})`;
    }
    return null;
  };

  const handleFormSubmit = async (formValues: Record<string, unknown>) => {
    const email = readString(formValues.email).trim();
    const password = readString(formValues.password);

    setServerErrors({});
    setFormError(null);
    setSubmitting(true);

    try {
      const result = isRegister
        ? await authClient.signUp.email({
            email,
            password,
            name: email.split('@')[0] || email,
          })
        : await authClient.signIn.email({ email, password });

      if (result.error) {
        const mapped = mapAuthError(result.error.code);
        if (mapped.field) {
          setServerErrors({ [mapped.field]: mapped.message });
        } else {
          setFormError(mapped.message);
        }
        return;
      }

      await refetch();
      await navigate({ to: '/', replace: true });
    } catch {
      setFormError('Сервер недоступен. Проверьте подключение и попробуйте снова');
    } finally {
      setSubmitting(false);
    }
  };

  if (session?.user) {
    return null;
  }

  return (
    <AuthShell>
      <section>
        <header>
          <h1>{isRegister ? 'Создать аккаунт' : 'Вход в аккаунт'}</h1>
          <p>
            {isRegister
              ? 'Только email и пароль — без телефона и привязки карты'
              : 'Войдите, чтобы открыть ваши отчёты и расчёты'}
          </p>
        </header>

        <Form
          key={mode}
          errors={serverErrors}
          onChange={() => {
            if (formError) {
              setFormError(null);
            }
          }}
          onFormSubmit={(values) => {
            void handleFormSubmit(values);
          }}
        >
          {formError ? (
            <div className="alert" role="alert">
              {formError}
            </div>
          ) : null}

          <TextField
            name="email"
            label="Email"
            type="text"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            autoFocus
            placeholder="seller@brand.ru"
            validate={validateEmail}
            disabled={submitting}
          />

          <TextField
            name="password"
            label="Пароль"
            type={showPassword ? 'text' : 'password'}
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            placeholder={isRegister ? 'Минимум 8 символов' : 'Ваш пароль'}
            hint={isRegister ? 'Минимум 8 символов' : undefined}
            validate={validatePassword}
            disabled={submitting}
            endAdornment={
              <button
                type="button"
                className="eye"
                tabIndex={-1}
                disabled={submitting}
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? <EyeSlash size={16} /> : <Eye size={16} />}
              </button>
            }
          />

          <Button type="submit" fullWidth disabled={submitting}>
            {submitting
              ? isRegister
                ? 'Создаём аккаунт…'
                : 'Входим…'
              : isRegister
                ? 'Зарегистрироваться'
                : 'Войти'}
          </Button>
        </Form>

        <footer>
          <Link to="/">{'← На главную'}</Link>
          {isRegister ? (
            <span>
              Есть аккаунт? <Link to="/login">Войти</Link>
            </span>
          ) : (
            <span>
              Нет аккаунта? <Link to="/register">Регистрация</Link>
            </span>
          )}
        </footer>
      </section>
    </AuthShell>
  );
}
