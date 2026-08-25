import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout/Layout'
import Dashboard from './pages/Dashboard'
import InputPage from './pages/InputPage'
import HistoryPage from './pages/HistoryPage'
import GlobalHistoryPage from './pages/GlobalHistoryPage'
import DimensiListPage from './pages/DimensiListPage'
import DimensiSessionPage from './pages/DimensiSessionPage'
import DimensiPrintPage from './pages/DimensiPrintPage'
import NotFound from './pages/NotFound'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="input" element={<InputPage />} />
        <Route path="history" element={<GlobalHistoryPage />} />
        <Route path="history/:ladleId" element={<HistoryPage />} />
        <Route path="dimensi" element={<DimensiListPage />} />
        <Route path="dimensi/:sessionId" element={<DimensiSessionPage />} />
        <Route path="dimensi/:sessionId/cetak" element={<DimensiPrintPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

export default App
