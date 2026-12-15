import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { DataSourceProvider } from './hooks/DataSourceProvider';
import { DeparturesBoard } from './pages/DeparturesBoard';
import { FlightDetail } from './pages/FlightDetail';
import { NotFound } from './pages/NotFound';
import { TrackFlight } from './pages/TrackFlight';

export function App() {
  return (
    <DataSourceProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<DeparturesBoard />} />
          <Route path="flights/:flightNumber" element={<FlightDetail />} />
          <Route path="track" element={<TrackFlight />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </DataSourceProvider>
  );
}
