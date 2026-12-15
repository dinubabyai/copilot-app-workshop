import { useContext } from 'react';
import { DataSourceContext, type DataSourceContextValue } from './DataSourceContext';

export function useDataSource(): DataSourceContextValue {
  return useContext(DataSourceContext);
}
