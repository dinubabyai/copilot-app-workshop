import { createContext } from 'react';
import type { DataSource } from '../api/types';

export interface DataSourceContextValue {
  source: DataSource | null;
  reportSource: (source: DataSource) => void;
}

export const DataSourceContext = createContext<DataSourceContextValue>({
  source: null,
  reportSource: () => undefined,
});
