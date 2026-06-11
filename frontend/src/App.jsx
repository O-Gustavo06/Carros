import { Routes, Route } from 'react-router-dom'
import Layout from './layouts/Layout'
import Dashboard from './pages/Dashboard'
import Veiculos from './pages/Veiculos'
import VehicleHistory from './pages/VehicleHistory'
import Proprietarios from './pages/Proprietarios'
import OrdensServico from './pages/OrdensServico'
import Catalogo from './pages/Catalogo'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/veiculos" element={<Veiculos />} />
        <Route path="/veiculos/:id/historico" element={<VehicleHistory />} />
        <Route path="/proprietarios" element={<Proprietarios />} />
        <Route path="/ordens" element={<OrdensServico />} />
        <Route path="/catalogo" element={<Catalogo />} />
      </Route>
    </Routes>
  )
}
