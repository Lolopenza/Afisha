import { useState } from 'react';
import type { EventResponse } from '../api/client';
import { CATEGORY_LABEL, STATUS_LABEL, formatDateTime, formatPrice } from '../format';

interface Props {
  event: EventResponse;
  busy: boolean;
  onPublish: () => void;
  onCancel: () => void;
  onDelete: () => void;
  onEdit: () => void;
}

export function EventCard({ event, busy, onPublish, onCancel, onDelete, onEdit }: Props) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const status = event.status ?? 'DRAFT';

  return (
    <article className={`card status-${status.toLowerCase()}`}>
      <header className="card-head">
        <span className="badge category">{event.category ? CATEGORY_LABEL[event.category] : '—'}</span>
        <span className={`badge status ${status.toLowerCase()}`}>{STATUS_LABEL[status]}</span>
      </header>
      <h3>{event.title}</h3>
      <p className="when">{formatDateTime(event.startsAt)}{event.durationMinutes ? ` · ${event.durationMinutes} мин` : ''}</p>
      <p className="where">{event.city}, {event.venueName}</p>
      {event.description && <p className="description">{event.description}</p>}
      <p className="meta">
        {formatPrice(event.price)}
        {event.capacity ? ` · ${event.capacity} мест` : ''}
      </p>
      <footer className="card-actions">
        {status === 'DRAFT' && <button className="primary" disabled={busy} onClick={onPublish}>Опубликовать</button>}
        {status !== 'CANCELLED' && <button disabled={busy} onClick={onEdit}>Изменить</button>}
        {status !== 'CANCELLED' && <button disabled={busy} onClick={onCancel}>Отменить</button>}
        {status === 'DRAFT' && (confirmDelete
          ? <>
              <button className="danger" disabled={busy} onClick={onDelete}>Точно удалить</button>
              <button disabled={busy} onClick={() => setConfirmDelete(false)}>Нет</button>
            </>
          : <button className="danger-outline" disabled={busy} onClick={() => setConfirmDelete(true)}>Удалить</button>)}
      </footer>
    </article>
  );
}
