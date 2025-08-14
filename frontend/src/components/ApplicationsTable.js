import React, { useEffect, useRef, useState } from 'react';

export default function ApplicationsTable() {
  const [applications, setApplications] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [sortBy, setSortBy] = useState('createdAt'); // поле сортировки
  const [sortOrder, setSortOrder] = useState('desc'); // 'asc' | 'desc'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const perPage = 10;
  const fetchControllerRef = useRef(null);

  // Debounce поиска
  useEffect(() => {
    const id = setTimeout(() => {
      setDebouncedSearch(searchTerm.trim());
      setCurrentPage(1); // при изменении поиска сбрасываем на первую страницу
    }, 350);

    return () => clearTimeout(id);
  }, [searchTerm]);

  // Фетч данных при изменении страницы, поиска или сортировки
  useEffect(() => {
    fetchApplications(currentPage, debouncedSearch, sortBy, sortOrder);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, debouncedSearch, sortBy, sortOrder]);

  async function fetchApplications(page = 1, search = '', sortField = 'createdAt', order = 'desc') {
    // отменяем предыдущий запрос, если есть
    if (fetchControllerRef.current) {
      fetchControllerRef.current.abort();
    }
    const controller = new AbortController();
    fetchControllerRef.current = controller;

    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        page: String(page),
        perPage: String(perPage),
        search: search,
        sortBy: sortField,
        sortOrder: order
      });

      const res = await fetch(`/api/applications?${params.toString()}`, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          'Accept': 'application/json'
        }
      });

      if (!res.ok) {
        throw new Error(`Ошибка сети: ${res.status}`);
      }

      const data = await res.json();
      // Ожидается структура { items: [...], totalPages: number }
      setApplications(Array.isArray(data.items) ? data.items : []);
      setTotalPages(Number.isFinite(data.totalPages) ? data.totalPages : 1);
      setLoading(false);
    } catch (err) {
      if (err.name === 'AbortError') {
        // запрос отменён — игнорируем
        return;
      }
      setError(err.message || 'Ошибка при загрузке данных');
      setLoading(false);
    }
  }

  function handleSearch(e) {
    setSearchTerm(e.target.value);
  }

  function toggleSort(field) {
    if (sortBy === field) {
      // переключаем порядок
      setSortOrder(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortOrder('asc'); // по-умолчанию при смене поля можно ставить asc
    }
  }

  function handleSortKeyDown(e, field) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleSort(field);
    }
  }

  function getSortIcon(field) {
    if (sortBy !== field) return '↕';
    return sortOrder === 'asc' ? '▲' : '▼';
  }

  function handlePageChange(page) {
    const p = Math.max(1, Math.min(totalPages, page));
    if (p !== currentPage) {
      setCurrentPage(p);
      // fetchApplications вызовется через useEffect
    }
  }

  return (
    <div className="container">
      <div className="card">
        <div className="card-header">
          <h1 className="card-title">Заявки пациентов</h1>
        </div>

        <div className="card-body">
          <div style={{ marginBottom: '20px', display: 'flex', gap: '10px', alignItems: 'center' }}>
            <input
              type="text"
              placeholder="Поиск по ФИО или телефону..."
              value={searchTerm}
              onChange={handleSearch}
              className="form-control"
              style={{ flex: 1 }}
              aria-label="Поиск по ФИО или телефону"
            />
            <div aria-live="polite" style={{ color: '#6b7280', minWidth: 120, textAlign: 'right' }}>
              {loading ? 'Загрузка...' : error ? `Ошибка` : `Страница ${currentPage} / ${totalPages}`}
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }} role="table" aria-label="Список заявок пациентов">
              <thead>
                <tr style={{ backgroundColor: '#f9fafb' }}>
                  <th
                    scope="col"
                    role="button"
                    tabIndex={0}
                    onClick={() => toggleSort('createdAt')}
                    onKeyDown={(e) => handleSortKeyDown(e, 'createdAt')}
                    style={{ padding: '12px', textAlign: 'left', cursor: 'pointer', userSelect: 'none' }}
                    ariaSort={sortBy === 'createdAt' ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none'}
                    aria-label="Сортировать по дате"
                  >
                    Дата {getSortIcon('createdAt')}
                  </th>

                  <th
                    scope="col"
                    role="button"
                    tabIndex={0}
                    onClick={() => toggleSort('fullName')}
                    onKeyDown={(e) => handleSortKeyDown(e, 'fullName')}
                    style={{ padding: '12px', textAlign: 'left', cursor: 'pointer', userSelect: 'none' }}
                    ariaSort={sortBy === 'fullName' ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none'}
                    aria-label="Сортировать по ФИО"
                  >
                    ФИО {getSortIcon('fullName')}
                  </th>

                  <th
                    scope="col"
                    role="button"
                    tabIndex={0}
                    onClick={() => toggleSort('phoneNumber')}
                    onKeyDown={(e) => handleSortKeyDown(e, 'phoneNumber')}
                    style={{ padding: '12px', textAlign: 'left', cursor: 'pointer', userSelect: 'none' }}
                    ariaSort={sortBy === 'phoneNumber' ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none'}
                    aria-label="Сортировать по телефону"
                  >
                    Телефон {getSortIcon('phoneNumber')}
                  </th>

                  <th scope="col" style={{ padding: '12px', textAlign: 'left' }}>
                    Проблема
                  </th>
                </tr>
              </thead>

              <tbody>
                {applications.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ padding: '20px', textAlign: 'center', color: '#6b7280' }}>
                      <span aria-live="polite">{loading ? 'Загрузка заявок...' : error ? `Ошибка: ${error}` : 'Нет заявок'}</span>
                    </td>
                  </tr>
                ) : (
                  applications.map((app, idx) => {
                    const key = app._id ?? app.id ?? idx;
                    const date = app.createdAt ? new Date(app.createdAt) : null;
                    const dateString = date && !isNaN(date) ? date.toLocaleString('ru-RU') : '-';

                    return (
                      <tr key={key} style={{ borderBottom: '1px solid #e5e7eb' }}>
                        <td style={{ padding: '12px' }}>{dateString}</td>
                        <td style={{ padding: '12px' }}>{app.fullName ?? '-'}</td>
                        <td style={{ padding: '12px' }}>{app.phoneNumber ?? '-'}</td>
                        <td style={{ padding: '12px' }}>{app.problemDescription ?? '-'}</td>
                      </tr>
                    );
                  })
                )}
               </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: '8px',
                marginTop: '20px'
              }}
              aria-label="Панель навигации по страницам"
            >
              <button
                className="btn"
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1 || loading}
                aria-disabled={currentPage === 1 || loading}
                aria-label="Предыдущая страница"
                style={{
                  minWidth: '80px',
                  opacity: currentPage === 1 || loading ? 0.6 : 1,
                  cursor: currentPage === 1 || loading ? 'not-allowed' : 'pointer'
                }}
              >
                Назад
              </button>

              <span style={{ color: '#6b7280' }}>
                Страница {currentPage} из {totalPages}
              </span>

              <button
                className="btn"
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages || loading}
                aria-disabled={currentPage === totalPages || loading}
                aria-label="Следующая страница"
                style={{
                  minWidth: '80px',
                  opacity: currentPage === totalPages || loading ? 0.6 : 1,
                  cursor: currentPage === totalPages || loading ? 'not-allowed' : 'pointer'
                }}
              >
                Вперед
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
