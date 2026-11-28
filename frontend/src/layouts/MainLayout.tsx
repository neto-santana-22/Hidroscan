import { useState, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'

import Header from '../components/Header'
import NavigationMenu from '../components/NavigationMenu'

// Telas do morador
import ResidentOverviewPage from '../pages/ResidentOverviewPage'
import ResidentConsumptionPage from '../pages/ResidentConsumptionPage'
import ResidentHistoryPage from '../pages/ResidentHistoryPage'
import ResidentNoticesPage from '../pages/ResidentNoticesPage'
import ResidentRequestsPage from '../pages/ResidentRequestsPage'
import ResidentAccountPage from '../pages/ResidentAccountPage'
import OperationalRequestsPage from '../pages/OperationalRequestsPage'

// Telas do técnico
import TechnicianOrdersPage from '../pages/TechnicianOrdersPage'
import TechnicianEquipmentPage from '../pages/TechnicianEquipmentPage'
import TechnicianHistoryPage from '../pages/TechnicianHistoryPage'
import TechnicianAlertsPage from '../pages/TechnicianAlertsPage'
import TechnicianProfilePage from '../pages/TechnicianProfilePage'
import MonitoringPage from '../pages/MonitoringPage'

import { useAuth } from '../contexts/AuthContext'
import { navigationByRole } from './navigation'

import './MainLayout.css'

interface MainLayoutProps {
    children?: ReactNode
}

function MainLayout({ children }: MainLayoutProps) {
    const { user } = useAuth()
    const { pathname } = useLocation()

    const [menuOpen, setMenuOpen] = useState(false)

    if (!user) {
        return null
    }

    const items = navigationByRole[user.role]
    const normalizedPath = pathname.endsWith('/') ? pathname : `${pathname}/`
    const currentItem = items.find((item) => item.path === normalizedPath)
    if (!currentItem && !children) {
        return <Navigate to={items[0].path} replace />
    }
    const activePage = (currentItem ?? items[0]).label

    // Escolhe qual tela mostrar de acordo com o item selecionado no menu.
    function renderPage() {
        if (children) {
            return children
        }

        switch (activePage) {
            case 'Monitoramento':
                return <MonitoringPage />

            // Perfil do morador
            case 'Visão geral':
                return <ResidentOverviewPage />

            case 'Meu consumo':
                return <ResidentConsumptionPage />

            case 'Histórico de consumo':
                return <ResidentHistoryPage />

            case 'Comunicados':
                return <ResidentNoticesPage />

            case 'Minhas solicitações':
                return <ResidentRequestsPage />

            case 'Solicitações':
                return <OperationalRequestsPage />

            case 'Minha conta':
                return <ResidentAccountPage />

            // Perfil do técnico
            case 'Minhas ordens':
                return <TechnicianOrdersPage />

            case 'Equipamentos':
                return <TechnicianEquipmentPage />

            case 'Histórico técnico':
                return <TechnicianHistoryPage />

            case 'Alertas técnicos':
                return <TechnicianAlertsPage />

            case 'Meu perfil':
                return <TechnicianProfilePage />
        }
    }

    return (
        <div className="main-layout">
            <Header
                onMenuToggle={() => setMenuOpen((previous) => !previous)}
                menuOpen={menuOpen}
            />

            <NavigationMenu
                isOpen={menuOpen}
                activePage={activePage}
                items={items}
                onNavigate={() => setMenuOpen(false)}
            />

            <main className="main-content">
                {renderPage()}
            </main>
        </div>
    )
}

export default MainLayout
