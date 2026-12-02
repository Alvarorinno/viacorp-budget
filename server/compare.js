import { FIRST_YEAR, MONTHS } from './years.js';

export function buildComparison(events, currentYear) {
  const last = Math.max(currentYear, ...events.map(e => Number(e.year)));
  const years = [];
  for (let year = FIRST_YEAR; year <= last; year++) {
    const mine = events.filter(e => Number(e.year) === year);
    const sum = (list, f) => list.reduce((s, e) => s + Number(e[f] || 0), 0);
    const months = MONTHS.map(mes => {
      const list = mine.filter(e => e.mes_evento === mes);
      return list.length ? sum(list, 'presupuesto') - sum(list, 'costo') : null;
    });
    const venta = sum(mine, 'presupuesto');
    const costo = sum(mine, 'costo');
    years.push({ year, venta, costo, utilidad: venta - costo, months });
  }
  return { years };
}
