import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'

const Layout = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Navbar tidak ikut tercetak */}
      <div className="print:hidden">
        <Navbar />
      </div>
      <main className="container mx-auto px-4 py-6 max-w-7xl print:max-w-none print:p-0">
        <Outlet />
      </main>
    </div>
  )
}

export default Layout
