import { Link } from 'react-router-dom'

import type { NavigationItem, PageName } from '../layouts/navigation'
import './NavigationMenu.css'

interface NavigationMenuProps {
    isOpen: boolean
    activePage: PageName
    items: NavigationItem[]
    onNavigate: () => void
}

function NavigationMenu({
    isOpen,
    activePage,
    items,
    onNavigate,
}: NavigationMenuProps) {
    if (!isOpen) return null

    return (
        <nav className="navigation-menu" aria-label="Navegação principal">
            <div className="navigation-menu__header">
                <span>MENU PRINCIPAL</span>
            </div>

            <div className="navigation-menu__items">
                {items.map((item) => (
                    <Link
                        key={item.label}
                        to={item.path}
                        className={`navigation-menu__item ${activePage === item.label
                            ? 'navigation-menu__item--active'
                            : ''
                            }`}
                        onClick={onNavigate}
                        aria-current={activePage === item.label ? 'page' : undefined}
                    >
                        <span className="navigation-menu__label">
                            {item.label}
                        </span>

                        <span className="navigation-menu__description">
                            {item.description}
                        </span>
                    </Link>
                ))}
            </div>
        </nav>
    )
}

export default NavigationMenu
