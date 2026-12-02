import sql from './db.js';

export const FIRST_YEAR = 2026;
export const MONTHS = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

// Eventos previos a la columna "year" quedan como 2026
let ready;
export const ensureSchema = () => {
  ready ??= sql`ALTER TABLE events ADD COLUMN IF NOT EXISTS year INTEGER NOT NULL DEFAULT 2026`
    .catch(err => { ready = undefined; throw err; });
  return ready;
};

// Disponibles: desde 2026 hasta el año siguiente al actual
export const parseYear = value => {
  const current = new Date().getFullYear();
  const year = Number(value);
  return Number.isInteger(year) && year >= FIRST_YEAR && year <= current + 1 ? year : current;
};

// Bloqueado para el director todo lo anterior al mes previo al actual
export const minEditableMonth = () => {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  return { year: d.getFullYear(), month: d.getMonth() };
};

export const isMonthLocked = (year, mes) => {
  const idx = MONTHS.indexOf(mes);
  if (idx === -1) return false;
  const min = minEditableMonth();
  return year * 12 + idx < min.year * 12 + min.month;
};
