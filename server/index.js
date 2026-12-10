import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import authRouter from './routes/auth.js';
import eventsRouter from './routes/events.js';
import statsRouter from './routes/stats.js';
import budgetRouter from './routes/budget.js';
import reportRouter from './routes/report.js';
import compareRouter from './routes/compare.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;
const isProd = process.env.NODE_ENV === 'production';
const isVercel = !!process.env.VERCEL;

if (!isVercel) {
  app.use(cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    credentials: true
  }));
}

app.use(express.json({ limit: '10mb' }));

app.use('/api/auth', authRouter);
app.use('/api/events', eventsRouter);
app.use('/api/stats', statsRouter);
app.use('/api/budget', budgetRouter);
app.use('/api/report', reportRouter);
app.use('/api/compare', compareRouter);
app.get('/api/setup/borrar-3809', async (req, res) => {
  if (req.query.secret !== '5d0b61ae75cf491c2d367ae74d4b9085') return res.status(403).json({ error: 'Forbidden' });
  try {
    const { default: sql } = await import('./db.js');
    const rows = await sql`SELECT id, estimacion, cliente, descripcion, mes_evento, presupuesto, factura FROM events WHERE estimacion = '3809' AND year = 2026`;
    const target = rows.filter(r => /^CAMPA.A SAN JOSE JUMBO-SISA CENCOSUD/i.test(r.descripcion || '') && !(r.factura || '').trim());
    const keeper = rows.filter(r => (r.factura || '').trim() === '3384');
    if (target.length !== 1 || keeper.length !== 1) return res.status(409).json({ error: 'No coincide, no se borro nada', rows });
    await sql`DELETE FROM events WHERE id = ${target[0].id}`;
    res.json({ ok: true, borrado: target[0], quedaron: keeper });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Error del servidor' }); }
});
app.get('/api/health', (_, res) => res.json({ ok: true, platform: isVercel ? 'vercel' : 'local' }));

if (isProd && !isVercel) {
  const distPath = join(__dirname, '../client/dist');
  app.use(express.static(distPath));
  app.get('*', (req, res) => res.sendFile(join(distPath, 'index.html')));
}

if (!isVercel) {
  app.listen(PORT, () => console.log(`Server on http://localhost:${PORT}`));
}

export default app;
