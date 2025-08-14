import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom'; // Уберите эту строку, если не используете react-router

const Login = () => {
  const navigate = useNavigate?.() ?? null; // если не используете react-router, будет null
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const isMounted = useRef(true);
  const submitCount = useRef(0);

  useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);

  const validate = () => {
    const errs = {};
    if (!formData.email.trim()) errs.email = 'Email обязателен';
    // Простая валидация email
    else if (!/^\S+@\S+\.\S+$/.test(formData.email.trim())) errs.email = 'Неверный формат email';
    if (!formData.password) errs.password = 'Пароль обязателен';
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});

    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    // Защита от двойных отправок
    if (isLoading) return;
    setIsLoading(true);
    submitCount.current += 1;
    const currentSubmit = submitCount.current;

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: formData.email.trim(),
          password: formData.password
        })
      });

      const text = await res.text();
      let data = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = { message: text || '' };
      }

      if (!isMounted.current || currentSubmit !== submitCount.current) return;

      if (res.ok) {
        // Сохранение токена
        // Замечание о безопасности: localStorage удобен, но менее безопасен, чем httpOnly cookie.
        // Лучше на сервере выставлять httpOnly secure cookie.
        if (data.token) {
          localStorage.setItem('authToken', data.token);
        }

        // Перенаправление
        if (navigate) {
          navigate('/applications');
        } else {
          window.location.assign('/applications');
        }
      } else {
        // Поддерживаем разные форматы ошибок от сервера
        if (data && typeof data === 'object') {
          if (data.errors && typeof data.errors === 'object') {
            setFieldErrors(data.errors);
            setError(data.message || 'Пожалуйста, проверьте поля');
          } else {
            setError(data.message || 'Неверные учетные данные');
          }
        } else {
          setError(data.message || 'Неверные учетные данные');
        }
      }
    } catch (err) {
      if (!isMounted.current) return;
      setError('Ошибка сети. Попробуйте позже.');
    } finally {
      if (isMounted.current) setIsLoading(false);
    }
  };


  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Убираем ошибку поля при вводе
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy[name];
        return copy;
      });
    }
  };

return (
    <div className="container">
      <div className="card" style={{ maxWidth: 400, margin: '50px auto' }}>
        <div className="card-header">
          <h1 className="card-title">Вход для операторов</h1>
        </div>

        <div className="card-body">
          <div role="alert" aria-live="assertive" style={{ minHeight: 24 }}>
            {error && <div className="alert alert-error">{error}</div>}
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group" style={{ marginBottom: 12 }}>
              <label htmlFor="email">Email</label>
              <input
                autoFocus
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="form-control"
                placeholder="Введите ваш email"
                aria-invalid={!!fieldErrors.email}
                aria-describedby={fieldErrors.email ? 'email-error' : undefined}
                required
              />
              {fieldErrors.email && (
                <div id="email-error" style={{ color: 'red', marginTop: 6 }}>
                  {fieldErrors.email}
                </div>
              )}
            </div>

            <div className="form-group" style={{ marginBottom: 12 }}>
              <label htmlFor="password">Пароль</label>
              <input
                type="password"
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                className="form-control"
                placeholder="Введите ваш пароль"
                aria-invalid={!!fieldErrors.password}
                aria-describedby={fieldErrors.password ? 'password-error' : undefined}
                required
              />
              {fieldErrors.password && (
                <div id="password-error" style={{ color: 'red', marginTop: 6 }}>
                  {fieldErrors.password}
                </div>
              )}
            </div>

            <button
              type="submit"
              className="btn"
              disabled={isLoading}
              aria-busy={isLoading}
              style={{ minWidth: 120 }}
            >
              {isLoading ? 'Вход...' : 'Войти'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;
