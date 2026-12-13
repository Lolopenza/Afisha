import { useCallback, useEffect, useState } from 'react';
import { api, type CreateEventRequest, type EventQuery, type EventResponse, type PageResponse, type UpdateEventRequest } from './api/client';
import { toUiError, type UiError } from './api/problem';
import { EventCard } from './components/EventCard';
import { EventForm } from './components/EventForm';
import { Filters } from './components/Filters';

const PAGE_SIZE = 12;

type FormState = { mode: 'create' } | { mode: 'edit'; event: EventResponse } | null;
type Notice = { kind: 'ok' | 'error'; text: string } | null;

export function App() {
  const [query, setQuery] = useState<EventQuery>({});
  const [page, setPage] = useState(0);
  const [data, setData] = useState<PageResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [listError, setListError] = useState<UiError | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(null);
  const [formError, setFormError] = useState<UiError | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error, response } = await api.GET('/api/events', {
        params: { query: { ...query, page, size: PAGE_SIZE } },
      });
      if (error || !data) {
        setListError(toUiError(error, response.status));
      } else {
        setData(data);
        setListError(null);
      }
    } catch {
      setListError(toUiError(null));
    } finally {
      setLoading(false);
    }
  }, [query, page]);

  useEffect(() => { void load(); }, [load]);

  function flash(next: Notice) {
    setNotice(next);
    if (next?.kind === 'ok') setTimeout(() => setNotice((n) => (n === next ? null : n)), 3000);
  }

  async function act(event: EventResponse, action: 'publish' | 'cancel' | 'delete') {
    const id = event.id!;
    setBusyId(id);
    try {
      const params = { params: { path: { id } } };
      const { error, response } =
        action === 'publish' ? await api.POST('/api/events/{id}/publish', params)
        : action === 'cancel' ? await api.POST('/api/events/{id}/cancel', params)
        : await api.DELETE('/api/events/{id}', params);
      if (error !== undefined || !response.ok) {
        const e = toUiError(error, response.status);
        flash({ kind: 'error', text: `${e.errorCode ?? response.status}: ${e.message}` });
      } else {
        const label = { publish: 'опубликовано', cancel: 'отменено', delete: 'удалено' }[action];
        flash({ kind: 'ok', text: `«${event.title}» ${label}` });
      }
    } catch {
      flash({ kind: 'error', text: 'Сервер недоступен' });
    } finally {
      setBusyId(null);
      void load();
    }
  }

  async function create(body: CreateEventRequest) {
    setSaving(true);
    try {
      const { data, error, response } = await api.POST('/api/events', { body });
      if (error || !data) return setFormError(toUiError(error, response.status));
      setForm(null);
      flash({ kind: 'ok', text: `Создано: «${data.title}». Это черновик: в списке он виден с фильтром «Статус: Черновик»` });
      void load();
    } catch {
      setFormError(toUiError(null));
    } finally {
      setSaving(false);
    }
  }

  async function update(id: string, body: UpdateEventRequest) {
    setSaving(true);
    try {
      const { data, error, response } = await api.PATCH('/api/events/{id}', { params: { path: { id } }, body });
      if (error || !data) return setFormError(toUiError(error, response.status));
      setForm(null);
      flash({ kind: 'ok', text: `Сохранено: «${data.title}»` });
      void load();
    } catch {
      setFormError(toUiError(null));
    } finally {
      setSaving(false);
    }
  }

  function openForm(next: FormState) {
    setFormError(null);
    setForm(next);
  }

  return (
    <div className="page">
      <header className="top">
        <div>
          <h1>Афиша</h1>
          <p className="subtitle">Каталог событий · этап 1</p>
        </div>
        <nav>
          <a href="/swagger-ui.html" target="_blank" rel="noreferrer">Swagger</a>
          <button className="primary" onClick={() => openForm({ mode: 'create' })}>+ Событие</button>
        </nav>
      </header>

      <Filters
        fieldErrors={listError?.fields ?? {}}
        onApply={(q) => { setPage(0); setQuery(q); }}
      />

      {notice && <div className={`notice ${notice.kind}`} onClick={() => setNotice(null)}>{notice.text}</div>}
      {listError && Object.keys(listError.fields).length === 0 && (
        <div className="notice error">{listError.errorCode ?? 'Ошибка'}: {listError.message}</div>
      )}

      <section className="summary">
        {loading ? 'Загрузка…' : data ? `Найдено: ${data.totalElements ?? 0}` : ''}
      </section>

      <section className="grid">
        {data?.content?.map((event) => (
          <EventCard
            key={event.id}
            event={event}
            busy={busyId === event.id}
            onPublish={() => act(event, 'publish')}
            onCancel={() => act(event, 'cancel')}
            onDelete={() => act(event, 'delete')}
            onEdit={() => openForm({ mode: 'edit', event })}
          />
        ))}
        {data && data.content?.length === 0 && <p className="empty">Ничего не найдено. Создайте первое событие.</p>}
      </section>

      {data && (data.totalPages ?? 0) > 1 && (
        <nav className="pager">
          <button disabled={page === 0} onClick={() => setPage((p) => p - 1)}>←</button>
          <span>{page + 1} из {data.totalPages}</span>
          <button disabled={data.last} onClick={() => setPage((p) => p + 1)}>→</button>
        </nav>
      )}

      {form && (
        <EventForm
          key={form.mode === 'edit' ? form.event.id : 'new'}
          event={form.mode === 'edit' ? form.event : undefined}
          error={formError}
          saving={saving}
          onCreate={create}
          onUpdate={update}
          onClose={() => setForm(null)}
        />
      )}
    </div>
  );
}
