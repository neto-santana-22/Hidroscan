import './Header.css'
import { useAuth } from '../contexts/AuthContext'

interface HeaderProps {
    onMenuToggle: () => void
    menuOpen: boolean
}

const roleLabels: Record<string, string> = {
    morador: 'Morador',
    operador: 'Operador',
    tecnico: 'Técnico',
    administrador: 'Administrador',
}

function Header({ onMenuToggle, menuOpen }: HeaderProps) {
    const { user, logout } = useAuth()

    const displayName = user?.name || user?.email || 'Usuário'
    const displayRole = user?.role ? (roleLabels[user.role] || user.role) : 'Usuário'
    const avatarInitial = displayName.charAt(0).toUpperCase()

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

                <button
                    type="button"
                    className="logout-button"
                    onClick={() => logout()}
                    title="Encerrar sessão"
                >
                    Sair
                </button>
            </div>
        </header>
    )
}

export default Header
