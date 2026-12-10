import { Router } from 'express';
import sql, { query } from '../db.js';
import { authMiddleware } from './auth.js';
import { normalizeCliente } from '../clientes.js';
import { MONTHS, ensureSchema, parseYear, isMonthLocked, minEditableMonth, AREAS, AREA_FROM_YEAR, tempUnlockFor, isLockExempt } from '../years.js';

const router = Router();
router.use(authMiddleware);
router.use(async (req, res, next) => {
  try { await ensureSchema(); next(); }
  catch (err) { console.error(err); res.status(500).json({ error: 'Error del servidor' }); }
});

const DIRECTOR_FIELDS = ['estimacion', 'cliente', 'descripcion', 'presupuesto', 'costo', 'mes_evento', 'area'];
const FINANCE_FIELDS  = ['factura', 'fecha_facturacion', 'mes_facturacion', 'estado_pago'];

const isDirectorLike = role => role === 'director' || role === 'eventos';

const lockedMessage = () => {
  const min = minEditableMonth();
  return `Mes cerrado — solo editable desde ${MONTHS[min.month]} ${min.year} en adelante`;
};

const toObj = row => row ? { ...row, mb: Number(row.presupuesto || 0) - Number(row.costo || 0) } : null;

router.get('/', async (req, res) => {
  try {
    const events = await sql`SELECT *, (presupuesto - costo) as mb FROM events WHERE year = ${parseYear(req.query.year)} ORDER BY mes_evento, id`;
    res.json(events.map(toObj));
  } catch (err) { console.error(err); res.status(500).json({ error: 'Error del servidor' }); }
});

// Desbloqueo temporal vigente para el usuario (la pantalla lo usa para mostrar el lápiz de editar)
router.get('/unlock', (req, res) => {
  const u = tempUnlockFor(req.user);
  res.json(u ? { year: u.year, until: u.until } : {});
});

// Lista de clientes común a todos los años
router.get('/clients', async (req, res) => {
  try {
    const rows = await sql`SELECT DISTINCT cliente FROM events ORDER BY cliente`;
    res.json(rows.map(r => r.cliente));
  } catch (err) { console.error(err); res.status(500).json({ error: 'Error del servidor' }); }
});

router.post('/', async (req, res) => {
  if (!isDirectorLike(req.user.role)) return res.status(403).json({ error: 'Sin permiso para crear eventos' });
  const { estimacion, cliente, descripcion, presupuesto, costo, mes_evento } = req.body;
  if (!cliente) return res.status(400).json({ error: 'Cliente es requerido' });
  const year = parseYear(req.body.year);
  if (isMonthLocked(year, mes_evento)) return res.status(403).json({ error: lockedMessage() });
  const area = req.body.area || null;
  if (area ? !AREAS.includes(area) : year >= AREA_FROM_YEAR) return res.status(400).json({ error: 'Selecciona el Área (TRADE o BTL)' });
  try {
    const rows = await sql`
      INSERT INTO events (estimacion, cliente, descripcion, presupuesto, costo, mes_evento, year, area)
      VALUES (${estimacion ?? null}, ${normalizeCliente(cliente)}, ${descripcion ?? null}, ${presupuesto || 0}, ${costo || 0}, ${mes_evento ?? null}, ${year}, ${area})
      RETURNING id
    `;
    const event = (await sql`SELECT *, (presupuesto - costo) as mb FROM events WHERE id = ${rows[0].id}`)[0];
    res.status(201).json(toObj(event));
  } catch (err) { console.error(err); res.status(500).json({ error: 'Error del servidor' }); }
});

router.put('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const existing = (await sql`SELECT * FROM events WHERE id = ${id}`)[0];
  if (!existing) return res.status(404).json({ error: 'Evento no encontrado' });
  if (req.user.role === 'viewer') return res.status(403).json({ error: 'Sin permiso para editar' });

  // Bloqueo temporal: directores no pueden editar meses cerrados (antes del mes anterior al actual)
  const unlock = tempUnlockFor(req.user);
  const unlocked = (unlock && unlock.year === existing.year) || isLockExempt(existing.year, existing.estimacion);
  if (isDirectorLike(req.user.role) && !unlocked && isMonthLocked(existing.year, existing.mes_evento)) {
    return res.status(403).json({ error: lockedMessage() });
  }

  const allowedFields = isDirectorLike(req.user.role) ? DIRECTOR_FIELDS : FINANCE_FIELDS;
  const updates = {};
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  }
  if (updates.cliente) updates.cliente = normalizeCliente(updates.cliente);
  if (updates.area === '') updates.area = null;
  if (updates.area && !AREAS.includes(updates.area)) return res.status(400).json({ error: 'Área no válida' });
  if (Object.keys(updates).length === 0) return res.status(400).json({ error: 'Sin campos para actualizar' });

  try {
    const keys = Object.keys(updates);
    const values = Object.values(updates);
    const setClause = keys.map((k, i) => `${k} = $${i + 1}`).join(', ');
    await query(
      `UPDATE events SET ${setClause}, updated_at = to_char(NOW(), 'YYYY-MM-DD HH24:MI:SS') WHERE id = $${keys.length + 1}`,
      [...values, id]
    );
    const updated = (await sql`SELECT *, (presupuesto - costo) as mb FROM events WHERE id = ${id}`)[0];
    res.json(toObj(updated));
  } catch (err) { console.error(err); res.status(500).json({ error: 'Error del servidor' }); }
});

router.delete('/:id', async (req, res) => {
  if (!isDirectorLike(req.user.role)) return res.status(403).json({ error: 'Sin permiso' });
  try {
    await sql`DELETE FROM events WHERE id = ${Number(req.params.id)}`;
    res.json({ ok: true });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Error del servidor' }); }
});

export default router;
