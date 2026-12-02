import { useEffect, useState } from 'react';
import { getComparison } from '../api';

const MONTHS = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

interface YearData {
  year: number;
  venta: number;
  costo: number;
  utilidad: number;
  months: (number | null)[];
}

const fmtCLP = (n: number | null) => n != null ? `$${Math.round(n).toLocaleString('es-CL')}` : '—';

// Variación contra el mismo mes del año anterior
function Delta({ now, before }: { now: number | null; before: number | null | undefined }) {
  if (now == null || before == null || before === 0) return null;
  const pct = ((now - before) / Math.abs(before)) * 100;
  return (
    <span className={`block text-xs font-medium ${pct >= 0 ? 'text-green-700' : 'text-red-500'}`}>
      {pct >= 0 ? '▲' : '▼'} {Math.abs(pct).toFixed(1)}%
    </span>
  );
}

export default function Compare() {
  const [years, setYears] = useState<YearData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    getComparison().then(d => setYears(d.years)).catch(() => setError(true)).finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-10 w-10 border-4 border-brand-500 border-t-transparent" />
    </div>
  );
  if (error) return <p className="text-red-500">Error al cargar la comparativa</p>;

  const globals = [
    { key: 'venta' as const, label: 'Venta' },
    { key: 'costo' as const, label: 'Costo' },
    { key: 'utilidad' as const, label: 'Utilidad' },
  ];

  const section = (title: string) => (
    <tr className="bg-gray-100">
      <td colSpan={years.length + 1} className="py-2 px-5 text-xs font-semibold text-gray-500 uppercase">{title}</td>
    </tr>
  );

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Comparativa anual</h2>
        <p className="text-sm text-gray-500 mt-0.5">Cada mes se compara con el mismo mes del año anterior</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-x-auto max-w-4xl">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="py-3 px-5 text-left text-xs font-semibold text-gray-500 uppercase">Concepto</th>
              {years.map(y => (
                <th key={y.year} className="py-3 px-5 text-right text-sm font-bold text-gray-800">{y.year}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {section('Totales del año')}
            {globals.map(g => (
              <tr key={g.key}>
                <td className="py-3 px-5 font-semibold text-gray-800">{g.label}</td>
                {years.map(y => (
                  <td key={y.year} className="py-3 px-5 text-right font-bold text-gray-900">{fmtCLP(y[g.key])}</td>
                ))}
              </tr>
            ))}
            {section('Utilidad por mes')}
            {MONTHS.map((mes, m) => (
              <tr key={mes} className="hover:bg-gray-50">
                  <td className="py-2.5 px-5 text-gray-700">{mes}</td>
                  {years.map((y, i) => (
                    <td key={y.year} className="py-2.5 px-5 text-right text-gray-900">
                      {fmtCLP(y.months[m])}
                      <Delta now={y.months[m]} before={years[i - 1]?.months[m]} />
                    </td>
                  ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
