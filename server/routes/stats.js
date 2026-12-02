import { Router } from 'express';
import sql from '../db.js';
import { authMiddleware } from './auth.js';
import { ensureSchema, parseYear } from '../years.js';

const router = Router();
router.use(authMiddleware);

const MONTH_ORDER = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

router.get('/', async (req, res) => {
  try {
    await ensureSchema();
    const rawEvents = await sql`SELECT *, (presupuesto - costo) as mb FROM events WHERE year = ${parseYear(req.query.year)}`;
    const events = rawEvents.map(r => ({ ...r, presupuesto: Number(r.presupuesto || 0), costo: Number(r.costo || 0), mb: Number(r.presupuesto || 0) - Number(r.costo || 0) }));

    const totalPresupuesto = events.reduce((s, e) => s + e.presupuesto, 0);
    const totalCosto = events.reduce((s, e) => s + e.costo, 0);
    const totalMB = totalPresupuesto - totalCosto;
    const mbPct = totalPresupuesto > 0 ? (totalMB / totalPresupuesto) * 100 : 0;
    const totalFacturado = events.filter(e => e.factura).reduce((s, e) => s + e.presupuesto, 0);
    const pendienteFacturar = totalPresupuesto - totalFacturado;

    const byMonth = {};
    for (const e of events) {
      const m = e.mes_evento || 'Sin mes';
      if (!byMonth[m]) byMonth[m] = { mes: m, presupuesto: 0, costo: 0, mb: 0, facturado: 0, count: 0 };
      byMonth[m].presupuesto += e.presupuesto;
      byMonth[m].costo += e.costo;
      byMonth[m].mb += e.mb;
      if (e.factura) byMonth[m].facturado += e.presupuesto;
      byMonth[m].count += 1;
    }
    const monthlyData = MONTH_ORDER.filter(m => byMonth[m]).map(m => ({
      ...byMonth[m],
      mbPct: byMonth[m].presupuesto > 0 ? (byMonth[m].mb / byMonth[m].presupuesto) * 100 : 0
    }));

    const byClient = {};
    for (const e of events) {
      const c = e.cliente || 'Sin cliente';
      if (!byClient[c]) byClient[c] = { cliente: c, presupuesto: 0, mb: 0, count: 0 };
      byClient[c].presupuesto += e.presupuesto;
      byClient[c].mb += e.mb;
      byClient[c].count += 1;
    }
    const clientData = Object.values(byClient)
      .sort((a, b) => b.presupuesto - a.presupuesto)
      .map(c => ({ ...c, pct: totalPresupuesto > 0 ? (c.presupuesto / totalPresupuesto) * 100 : 0 }));

    res.json({
      kpis: { totalPresupuesto, totalCosto, totalMB, mbPct, totalFacturado, pendienteFacturar, totalEventos: events.length },
      monthlyData,
      clientData,
      billingStatus: { conFactura: events.filter(e => e.factura).length, sinFactura: events.filter(e => !e.factura).length }
    });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Error del servidor' }); }
});

export default router;
