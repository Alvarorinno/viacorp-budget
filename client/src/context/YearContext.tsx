import { createContext, useContext, useState, ReactNode } from 'react';

const FIRST_YEAR = 2026;

interface YearContextType {
  year: number;
  setYear: (year: number) => void;
  years: number[];
}

const YearContext = createContext<YearContextType | null>(null);

export function YearProvider({ children }: { children: ReactNode }) {
  const current = Math.max(new Date().getFullYear(), FIRST_YEAR);
  const [year, setYear] = useState(current);
  // Desde 2026 hasta el año siguiente al actual, más recientes primero
  const years = Array.from({ length: current + 2 - FIRST_YEAR }, (_, i) => current + 1 - i);

  return <YearContext.Provider value={{ year, setYear, years }}>{children}</YearContext.Provider>;
}

export const useYear = () => {
  const ctx = useContext(YearContext);
  if (!ctx) throw new Error('useYear must be inside YearProvider');
  return ctx;
};
