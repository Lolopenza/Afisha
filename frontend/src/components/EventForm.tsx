import { useState, type FormEvent } from 'react';
import { CATEGORIES, type CreateEventRequest, type EventCategory, type EventResponse, type UpdateEventRequest } from '../api/client';
import type { UiError } from '../api/problem';
import { CATEGORY_LABEL, fromInputDateTime, toInputDateTime } from '../format';

type FieldName = 'title' | 'description' | 'category' | 'city' | 'venueName' | 'startsAt' | 'durationMinutes' | 'price' | 'capacity';
type Values = Record<FieldName, string>;

// Что можно менять у опубликованного события — то же правило, что в EventStatus на бэкенде
const PUBLISHED_EDITABLE: FieldName[] = ['description', 'price', 'capacity'];

interface Props {
  event?: EventResponse;
  error: UiError | null;
  saving: boolean;
  onCreate: (body: CreateEventRequest) => void;
  onUpdate: (id: string, body: UpdateEventRequest) => void;
  onClose: () => void;
}

function initialValues(event?: EventResponse): Values {
  return {
    title: event?.title ?? '',
    description: event?.description ?? '',
    category: event?.category ?? 'CONCERT',
    city: event?.city ?? '',
    venueName: event?.venueName ?? '',
    startsAt: toInputDateTime(event?.startsAt),
    durationMinutes: event?.durationMinutes?.toString() ?? '',
    price: event?.price?.toString() ?? '',
    capacity: event?.capacity?.toString() ?? '',
  };
}

const num = (v: string) => (v.trim() === '' ? undefined : Number(v));

export function EventForm({ event, error, saving, onCreate, onUpdate, onClose }: Props) {
  const isEdit = Boolean(event?.id);
  const [initial] = useState(() => initialValues(event));
  const [values, setValues] = useState<Values>(initial);

  const set = (name: FieldName) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [name]: e.target.value }));

  const locked = (name: FieldName) => event?.status === 'PUBLISHED' && !PUBLISHED_EDITABLE.includes(name);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!isEdit) {
      onCreate({
        title: values.title,
        description: values.description || undefined,
        category: values.category as EventCategory,
        city: values.city,
        venueName: values.venueName,
        startsAt: fromInputDateTime(values.startsAt) ?? '',
        durationMinutes: num(values.durationMinutes),
        price: num(values.price),
        capacity: num(values.capacity),
      });
      return;
    }
    // PATCH: отправляются только изменённые поля; пустой description очищает описание
    const body: UpdateEventRequest = {};
    const changed = (name: FieldName) => values[name] !== initial[name];
    if (changed('title')) body.title = values.title;
    if (changed('description')) body.description = values.description;
    if (changed('category')) body.category = values.category as EventCategory;
    if (changed('city')) body.city = values.city;
    if (changed('venueName')) body.venueName = values.venueName;
    if (changed('startsAt')) body.startsAt = fromInputDateTime(values.startsAt);
    if (changed('durationMinutes')) body.durationMinutes = num(values.durationMinutes);
    if (changed('price')) body.price = num(values.price);
    if (changed('capacity')) body.capacity = num(values.capacity);
    onUpdate(event!.id!, body);
  }

  const fieldError = (name: FieldName) =>
    error?.fields[name] && <span className="field-error">{error.fields[name]}</span>;

  const otherErrors = error
    ? Object.entries(error.fields).filter(([f]) => !(f in initial))
    : [];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="modal" onSubmit={submit} onClick={(e) => e.stopPropagation()} noValidate>
        <h2>{isEdit ? 'Изменить событие' : 'Новое событие'}</h2>
        {event?.status === 'PUBLISHED' && (
          <p className="hint">Событие опубликовано: можно менять только описание, цену и вместимость.</p>
        )}
        {isEdit && <p className="hint">Пустое числовое поле не меняет значение; пустое описание очищает его.</p>}

        <label className="wide">Название{fieldError('title')}
          <input value={values.title} onChange={set('title')} disabled={locked('title')} />
        </label>
        <label className="wide">Описание{fieldError('description')}
          <textarea rows={3} value={values.description} onChange={set('description')} disabled={locked('description')} />
        </label>
        <label>Категория{fieldError('category')}
          <select value={values.category} onChange={set('category')} disabled={locked('category')}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
          </select>
        </label>
        <label>Начало{fieldError('startsAt')}
          <input type="datetime-local" value={values.startsAt} onChange={set('startsAt')} disabled={locked('startsAt')} />
        </label>
        <label>Город{fieldError('city')}
          <input value={values.city} onChange={set('city')} disabled={locked('city')} />
        </label>
        <label>Площадка{fieldError('venueName')}
          <input value={values.venueName} onChange={set('venueName')} disabled={locked('venueName')} />
        </label>
        <label>Длительность, мин{fieldError('durationMinutes')}
          <input type="number" value={values.durationMinutes} onChange={set('durationMinutes')} disabled={locked('durationMinutes')} />
        </label>
        <label>Цена, ₸{fieldError('price')}
          <input type="number" step="0.01" value={values.price} onChange={set('price')} disabled={locked('price')} />
        </label>
        <label>Мест{fieldError('capacity')}
          <input type="number" value={values.capacity} onChange={set('capacity')} disabled={locked('capacity')} />
        </label>

        {error && (
          <div className="form-error wide">
            <strong>{error.errorCode ?? 'Ошибка'}</strong>: {error.message}
            {otherErrors.map(([f, m]) => <div key={f}>{f}: {m}</div>)}
          </div>
        )}

        <div className="modal-actions wide">
          <button type="button" onClick={onClose}>Закрыть</button>
          <button type="submit" className="primary" disabled={saving}>{isEdit ? 'Сохранить' : 'Создать'}</button>
        </div>
      </form>
    </div>
  );
}
