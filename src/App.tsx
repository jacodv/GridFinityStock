import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Search from './pages/Search';
import Cabinets from './pages/Cabinets';
import CabinetDetail from './pages/CabinetDetail';
import DrawerDetail from './pages/DrawerDetail';
import BoxDetail from './pages/BoxDetail';
import Parts from './pages/Parts';
import PartDetail from './pages/PartDetail';
import Settings from './pages/Settings';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Search />} />
        <Route path="cabinets" element={<Cabinets />} />
        <Route path="cabinets/:id" element={<CabinetDetail />} />
        <Route path="drawers/:id" element={<DrawerDetail />} />
        <Route path="boxes/:id" element={<BoxDetail />} />
        <Route path="parts" element={<Parts />} />
        <Route path="parts/:id" element={<PartDetail />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
