import { useState, type ReactNode } from 'react'

import './PaginatedList.css'

const PAGE_SIZE = 25

interface PaginatedListProps<T> {
    items: T[]
    children: (visibleItems: T[]) => ReactNode
}

export default function PaginatedList<T>({ items, children }: PaginatedListProps<T>) {
    const [selectedPage, setSelectedPage] = useState(1)
    const pageCount = Math.ceil(items.length / PAGE_SIZE)
    const page = Math.min(selectedPage, Math.max(pageCount, 1))
    const start = (page - 1) * PAGE_SIZE

    return (
        <>
            {children(items.slice(start, start + PAGE_SIZE))}
            {pageCount > 1 && (
                <nav className="list-pagination" aria-label="Paginação da lista">
                    <button className="retry-button" type="button" disabled={page === 1} onClick={() => setSelectedPage(page - 1)}>
                        Anterior
                    </button>
                    <span role="status">Página {page} de {pageCount}</span>
                    <button className="retry-button" type="button" disabled={page === pageCount} onClick={() => setSelectedPage(page + 1)}>
                        Próxima
                    </button>
                </nav>
            )}
        </>
    )
}
