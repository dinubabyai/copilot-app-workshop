import { useCallback, useMemo, useState, type ReactNode } from 'react';
import type { DataSource } from '../api/types';
import { DataSourceContext } from './DataSourceContext';

export function DataSourceProvider({ children }: { children: ReactNode }) {
  const [source, setSource] = useState<DataSource | null>(null);
  const reportSource = useCallback((next: DataSource) => setSource(next), []);
  const value = useMemo(() => ({ source, reportSource }), [source, reportSource]);
  return <DataSourceContext.Provider value={value}>{children}</DataSourceContext.Provider>;
}
