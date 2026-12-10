import sql from './db.js';

export const FIRST_YEAR = 2026;
export const MONTHS = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

// Área del evento, obligatoria desde 2027
export const AREAS = ['TRADE', 'BTL'];
export const AREA_FROM_YEAR = 2027;

// Eventos previos a la columna "year" quedan como 2026
let ready;
export const ensureSchema = () => {
  ready ??= sql`ALTER TABLE events ADD COLUMN IF NOT EXISTS year INTEGER NOT NULL DEFAULT 2026`
    .then(() => sql`ALTER TABLE events ADD COLUMN IF NOT EXISTS area TEXT`)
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

// Desbloqueo temporal: el usuario puede editar todos los eventos de ese año hasta la hora indicada.
// Vence solo, sin necesidad de volver a publicar.
const TEMP_UNLOCKS = {
  alejandra: { year: 2026, until: '2026-12-10T14:15:00-03:00' },
};

export const tempUnlockFor = user => {
  const u = TEMP_UNLOCKS[user?.username];
  return u && Date.now() < Date.parse(u.until) ? u : null;
};

// Negocios que siguen editables aunque su mes esté cerrado (año y N° de estimación)
const LOCK_EXEMPT = [{ year: 2026, estimacion: '3432' }];
export const isLockExempt = (year, estimacion) =>
  LOCK_EXEMPT.some(x => x.year === year && x.estimacion === String(estimacion ?? '').trim());

export const isMonthLocked = (year, mes) => {
  const idx = MONTHS.indexOf(mes);
  if (idx === -1) return false;
  const min = minEditableMonth();
  return year * 12 + idx < min.year * 12 + min.month;
};
