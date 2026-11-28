import { useState } from 'react'
import './Header.css'
import { useAuth } from '../contexts/AuthContext'
import type { UserRole } from '../types/auth'

interface HeaderProps {
    onMenuToggle: () => void
    menuOpen: boolean
}

// Nome do perfil em português, exibido abaixo do nome do usuário.
const roleLabels: Record<UserRole, string> = {
    morador: 'Morador',
    operador: 'Operador',
    tecnico: 'Técnico',
    administrador: 'Administrador',
}

function Header({ onMenuToggle, menuOpen }: HeaderProps) {
    const { user, logout } = useAuth()
    const [logoutError, setLogoutError] = useState('')
    const [isLoggingOut, setIsLoggingOut] = useState(false)

    const displayName = user?.name || user?.email || 'Usuário'
    const displayRole = user ? roleLabels[user.role] : ''
    const avatarInitial = displayName.charAt(0).toUpperCase()

    async function handleLogout() {
        setLogoutError('')
        setIsLoggingOut(true)
        try {
            await logout()
        } catch {
            setLogoutError('Não foi possível encerrar a sessão. Tente novamente.')
        } finally {
            setIsLoggingOut(false)
        }
    }

    return (
        <header className="app-header">
            <div className="app-header__left">
                <button
                    className="menu-toggle"
                    type="button"
                    onClick={onMenuToggle}
                    aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
                    aria-expanded={menuOpen}
                >
                    <span />
                    <span />
                    <span />
                </button>

                <a className="brand" href="/" aria-label="Hidroscan">
                    <span className="brand__icon">H</span>
                    <span>HIDROSCAN</span>
                </a>
            </div>

            <div className="app-header__user">
                <div className="user-avatar" title={displayName}>
                    {avatarInitial}
                </div>

                <div className="user-info">
                    <span className="user-name">{displayName}</span>
                    <span className="user-role">{displayRole}</span>
                </div>

                {/* Encerra a sessão no backend e volta para a tela de login. */}
                <button
                    type="button"
                    className="logout-button"
                    onClick={handleLogout}
                    disabled={isLoggingOut}
                    title="Encerrar sessão"
                >
                    {isLoggingOut ? 'Saindo...' : 'Sair'}
                </button>
                {logoutError && <span role="alert">{logoutError}</span>}
            </div>
        </header>
    )
}

export default Header
