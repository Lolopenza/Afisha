import { useState, type FormEvent } from 'react';
import { CATEGORIES, STATUSES, type EventCategory, type EventQuery, type EventStatus } from '../api/client';
import { CATEGORY_LABEL, STATUS_LABEL, fromInputDateTime } from '../format';

interface Props {
  fieldErrors: Record<string, string>;
  onApply: (query: EventQuery) => void;
}

export function Filters({ fieldErrors, onApply }: Props) {
  const [city, setCity] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  function submit(e: FormEvent) {
    e.preventDefault();
    onApply({
      city: city.trim() || undefined,
      category: (category || undefined) as EventCategory | undefined,
      status: (status || undefined) as EventStatus | undefined,
      from: fromInputDateTime(from),
      to: fromInputDateTime(to),
    });
  }

  function reset() {
    setCity(''); setCategory(''); setStatus(''); setFrom(''); setTo('');
    onApply({});
  }

  return (
    <form className="filters" onSubmit={submit}>
      <label>
        Город
        <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Казань" />
      </label>
      <label>
        Категория
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">Все</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
        </select>
      </label>
      <label>
        Статус
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Без черновиков</option>
          {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
      </label>
      <label>
        С
        <input type="datetime-local" value={from} onChange={(e) => setFrom(e.target.value)} />
        {fieldErrors.from && <span className="field-error">{fieldErrors.from}</span>}
      </label>
      <label>
        По
        <input type="datetime-local" value={to} onChange={(e) => setTo(e.target.value)} />
        {fieldErrors.to && <span className="field-error">{fieldErrors.to}</span>}
      </label>
      <div className="filters-actions">
        <button type="submit" className="primary">Найти</button>
        <button type="button" onClick={reset}>Сбросить</button>
      </div>
    </form>
  );
}
