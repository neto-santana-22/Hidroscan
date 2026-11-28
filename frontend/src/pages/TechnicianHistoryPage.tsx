import { useEffect, useMemo, useState, useCallback } from 'react'
import { getWorkOrders } from '../api/operations'
import type { WorkOrder } from '../api/types'
import './TechnicianHistoryPage.css'

function formatDate(isoString: string | null): string {
    if (!isoString) return '—'
    try {
        const d = new Date(isoString)
        return d.toLocaleDateString('pt-BR')
    } catch {
        return isoString
    }
}

function TechnicianHistoryPage() {
    const [orders, setOrders] = useState<WorkOrder[]>([])
    const [search, setSearch] = useState('')
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const loadData = useCallback(async () => {
        setIsLoading(true)
        setError(null)
        try {
            const data = await getWorkOrders()
            setOrders(data)
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erro ao consultar histórico de intervenções.')
        } finally {
            setIsLoading(false)
        }
    }, [])

    useEffect(() => {
        loadData()
    }, [loadData])

    const filteredOrders = useMemo(() => {
        const term = search.trim().toLowerCase()

        return orders.filter((item) => {
            return [
                String(item.id),
                item.title,
                item.description,
            ].some((value) => value.toLowerCase().includes(term))
        })
    }, [orders, search])

    const completedCount = orders.filter((o) => o.status === 'completed').length
    const inProgressCount = orders.filter((o) => o.status === 'in_progress').length
    const pendingCount = orders.filter((o) => o.status === 'pending').length

    if (isLoading) {
        return (
            <section className="technician-history">
                <header className="technician-heading">
                    <div>
                        <span className="technician-eyebrow">ÁREA TÉCNICA</span>
                        <h1>Histórico técnico</h1>
                    </div>
                </header>
                <div className="state-card state-card--loading">
                    <p>Consultando histórico de ordens e intervenções...</p>
                </div>
            </section>
        )
    }

    if (error) {
        return (
            <section className="technician-history">
                <header className="technician-heading">
                    <div>
                        <span className="technician-eyebrow">ÁREA TÉCNICA</span>
                        <h1>Histórico técnico</h1>
                    </div>
                </header>
                <div className="state-card state-card--error">
                    <p>{error}</p>
                    <button className="retry-button" type="button" onClick={() => loadData()}>
                        Tentar novamente
                    </button>
                </div>
            </section>
        )
    }

    return (
        <section className="technician-history">
            <header className="technician-heading">
                <div>
                    <span className="technician-eyebrow">ÁREA TÉCNICA</span>
                    <h1>Histórico técnico</h1>
                    <p>Consulte as ordens de serviço e intervenções registradas no seu escopo.</p>
                </div>
            </header>

            <div className="technician-history-summary">
                <article>
                    <span>Total de intervenções</span>
                    <strong>{orders.length}</strong>
                </article>
                <article>
                    <span>Concluídas</span>
                    <strong>{completedCount}</strong>
                </article>
                <article>
                    <span>Em andamento</span>
                    <strong>{inProgressCount}</strong>
                </article>
                <article>
                    <span>Pendentes</span>
                    <strong>{pendingCount}</strong>
                </article>
            </div>

            <div className="technician-history-toolbar">
                <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Buscar por ID, título ou descrição..."
                    aria-label="Buscar no histórico técnico"
                />
            </div>

            <div className="technician-history-list">
                {filteredOrders.length === 0 ? (
                    <div className="technician-empty">
                        Nenhuma intervenção encontrada.
                    </div>
                ) : (
                    filteredOrders.map((item) => (
                        <article className="technician-history-card" key={item.id}>
                            <div className="technician-history-card__header">
                                <div>
                                    <span className="technician-order-id">OS-{String(item.id).padStart(4, '0')}</span>
                                    <h2>{item.title}</h2>
                                </div>
                                <span className="technician-history-type">
                                    {item.status === 'completed'
                                        ? 'Concluída'
                                        : item.status === 'in_progress'
                                            ? 'Em andamento'
                                            : item.status === 'canceled'
                                                ? 'Cancelada'
                                                : 'Pendente'}
                                </span>
                            </div>

                            <div className="technician-history-details">
                                <div>
                                    <span>Ocorrência vinculada</span>
                                    <strong>#{item.occurrence}</strong>
                                </div>
                                <div>
                                    <span>Técnico responsável</span>
                                    <strong>{item.technician_name || 'Designado'}</strong>
                                </div>
                                <div>
                                    <span>Data de abertura</span>
                                    <strong>{formatDate(item.created_at)}</strong>
                                </div>
                                <div>
                                    <span>Data de conclusão</span>
                                    <strong>{formatDate(item.completed_at)}</strong>
                                </div>
                            </div>

                            <div className="technician-history-result">
                                <span>Descrição do serviço</span>
                                <p>{item.description}</p>
                            </div>
                        </article>
                    ))
                )}
            </div>
        </section>
    )
}

export default TechnicianHistoryPage
