import { Router } from 'express';
import sql from '../db.js';
import { authMiddleware } from './auth.js';
import { ensureSchema } from '../years.js';
import { buildComparison } from '../compare.js';

const router = Router();
router.use(authMiddleware);

router.get('/', async (req, res) => {
  if (!['director', 'viewer', 'eventos'].includes(req.user.role)) return res.status(403).json({ error: 'Sin permiso' });
  try {
    await ensureSchema();
    const events = await sql`SELECT year, mes_evento, presupuesto, costo FROM events`;
    res.json(buildComparison(events, new Date().getFullYear()));
  } catch (err) { console.error(err); res.status(500).json({ error: 'Error del servidor' }); }
});

export default router;
