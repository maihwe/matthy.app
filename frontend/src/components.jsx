import { CircleAlert, LoaderCircle, UsersRound } from 'lucide-react';

export function Brand() {
  return (
    <div className="brand">
      <span className="brand-mark"><UsersRound size={21} aria-hidden="true" /></span>
      <span>IHWEZA</span>
    </div>
  );
}

export function Loading() {
  return (
    <p className="panel feedback" role="status">
      <LoaderCircle className="spinner" size={19} aria-hidden="true" /> Loading…
    </p>
  );
}

export function Problem({ error, retry, message }) {
  return (
    <div className="panel feedback">
      <p role="alert"><CircleAlert size={19} aria-hidden="true" /> {message ?? error.message}</p>
      {retry && <button className="button secondary" type="button" onClick={retry}>Try again</button>}
    </div>
  );
}

export function label(value) {
  return value.toLowerCase().replaceAll('_', ' ').replace(/^./, (letter) => letter.toUpperCase());
}

export function Status({ value }) {
  return <span className={value === 'ACTIVE' ? 'status active' : 'status'}>{label(value)}</span>;
}
