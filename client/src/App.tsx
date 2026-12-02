import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Events from './pages/Events';
import BudgetMO from './pages/BudgetMO';
import Compare from './pages/Compare';
import { YearProvider, useYear } from './context/YearContext';
import Layout from './components/Layout';

type Page = 'dashboard' | 'events' | 'budget' | 'compare';

function AppContent() {
  const { user } = useAuth();
  const { year } = useYear();
  const [page, setPage] = useState<Page>('dashboard');
  const [eventsMonth, setEventsMonth] = useState('');

  // Rol 'eventos' solo ve Eventos y Comparativa anual, sin importar el estado interno
  const activePage: Page = user?.role === 'eventos' && page !== 'compare' ? 'events' : page;

  // Navega a Eventos pre-filtrando por mes
  const navToEvents = (month: string) => {
    setEventsMonth(month);
    setPage('events');
  };

  // Cuando el usuario cambia de página desde el sidebar, limpia el filtro de mes
  const handleSetPage = (p: Page) => {
    if (user?.role === 'eventos' && p !== 'events' && p !== 'compare') return;
    setPage(p);
    if (p === 'events') setEventsMonth('');
  };

  if (!user) return <Login />;

  return (
    <Layout page={activePage} setPage={handleSetPage}>
      {/* key: al cambiar de año la vista se vuelve a cargar */}
      <div key={year} className="h-full">
        {activePage === 'dashboard'
          ? <Dashboard onMonthClick={navToEvents} />
          : activePage === 'budget'
          ? <BudgetMO />
          : activePage === 'compare'
          ? <Compare />
          : <Events initialMonth={eventsMonth} />}
      </div>
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <YearProvider>
        <AppContent />
      </YearProvider>
    </AuthProvider>
  );
}
