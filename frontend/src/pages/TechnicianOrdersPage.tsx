import { useEffect, useMemo, useState, useCallback } from 'react'
import { getWorkOrders, updateWorkOrderStatus } from '../api/operations'
import type { WorkOrder } from '../api/types'
import './TechnicianOrdersPage.css'

type WorkOrderStatusLabel = 'Pendente' | 'Em andamento' | 'Concluída' | 'Cancelada'
type StatusFilter = 'Todas' | WorkOrderStatusLabel

function mapStatusToLabel(status: string): WorkOrderStatusLabel {
    switch (status) {
        case 'pending':
            return 'Pendente'
        case 'in_progress':
            return 'Em andamento'
        case 'completed':
            return 'Concluída'
        case 'canceled':
            return 'Cancelada'
        default:
            return 'Pendente'
    }
}

function mapLabelToStatus(label: WorkOrderStatusLabel): string {
    switch (label) {
        case 'Pendente':
            return 'pending'
        case 'Em andamento':
            return 'in_progress'
        case 'Concluída':
            return 'completed'
        case 'Cancelada':
            return 'canceled'
    }
}

function formatDate(isoString: string): string {
    try {
        const d = new Date(isoString)
        return d.toLocaleDateString('pt-BR')
    } catch {
        return isoString
    }
}

function TechnicianOrdersPage() {
    const [orders, setOrders] = useState<WorkOrder[]>([])
    const [filter, setFilter] = useState<StatusFilter>('Todas')
    const [selectedOrder, setSelectedOrder] = useState<WorkOrder | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [isUpdating, setIsUpdating] = useState(false)

    const loadOrders = useCallback(async () => {
        setIsLoading(true)
        setError(null)
        try {
            const data = await getWorkOrders()
            setOrders(data)
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erro ao carregar ordens de serviço.')
        } finally {
            setIsLoading(false)
        }
    }, [])

    useEffect(() => {
        loadOrders()
    }, [loadOrders])

    const filteredOrders = useMemo(
        () =>
            orders.filter((order) => {
                if (filter === 'Todas') return true
                return mapStatusToLabel(order.status) === filter
            }),
        [orders, filter],
    )

    const counts = {
        total: orders.length,
        pending: orders.filter((order) => order.status === 'pending').length,
        progress: orders.filter((order) => order.status === 'in_progress').length,
        completed: orders.filter((order) => order.status === 'completed').length,
    }

    async function handleUpdateStatus(id: number, targetLabel: WorkOrderStatusLabel) {
        const backendStatus = mapLabelToStatus(targetLabel)
        setIsUpdating(true)
        try {
            const updated = await updateWorkOrderStatus(id, backendStatus)
            setOrders((current) =>
                current.map((order) => (order.id === id ? updated : order)),
            )
            setSelectedOrder(updated)
        } catch (err) {
            alert(err instanceof Error ? err.message : 'Não foi possível alterar o status da ordem.')
        } finally {
            setIsUpdating(false)
        }
    }

    if (isLoading) {
        return (
            <section className="technician-orders">
                <header className="technician-heading">
                    <div>
                        <span className="technician-eyebrow">ÁREA TÉCNICA</span>
                        <h1>Minhas ordens</h1>
                    </div>
                </header>
                <div className="state-card state-card--loading">
                    <p>Consultando ordens de serviço atribuídas...</p>
                </div>
            </section>
        )
    }

    if (error) {
        return (
            <section className="technician-orders">
                <header className="technician-heading">
                    <div>
                        <span className="technician-eyebrow">ÁREA TÉCNICA</span>
                        <h1>Minhas ordens</h1>
                    </div>
                </header>
                <div className="state-card state-card--error">
                    <p>{error}</p>
                    <button className="retry-button" type="button" onClick={() => loadOrders()}>
                        Tentar novamente
                    </button>
                </div>
            </section>
        )
    }

    return (
        <section className="technician-orders">
            <header className="technician-heading">
                <div>
                    <span className="technician-eyebrow">ÁREA TÉCNICA</span>
                    <h1>Minhas ordens</h1>
                    <p>Acompanhe e gerencie os serviços atribuídos a você no seu escopo.</p>
                </div>
            </header>

            <div className="technician-order-summary">
                <article className="technician-summary-card">
                    <span>Total de ordens</span>
                    <strong>{counts.total}</strong>
                </article>

                <article className="technician-summary-card">
                    <span>Pendentes</span>
                    <strong>{counts.pending}</strong>
                </article>

                <article className="technician-summary-card">
                    <span>Em andamento</span>
                    <strong>{counts.progress}</strong>
                </article>

                <article className="technician-summary-card">
                    <span>Concluídas</span>
                    <strong>{counts.completed}</strong>
                </article>
            </div>

            <div className="technician-orders-toolbar">
                <div>
                    <h2>Ordens de serviço</h2>
                    <p>Serviços sob sua responsabilidade técnica.</p>
                </div>

                <select
                    value={filter}
                    onChange={(event) =>
                        setFilter(event.target.value as StatusFilter)
                    }
                    aria-label="Filtrar ordens por status"
                >
                    <option value="Todas">Todas as ordens</option>
                    <option value="Pendente">Pendentes</option>
                    <option value="Em andamento">Em andamento</option>
                    <option value="Concluída">Concluídas</option>
                    <option value="Cancelada">Canceladas</option>
                </select>
            </div>

            <div className="technician-order-list">
                {filteredOrders.length === 0 ? (
                    <div className="technician-empty">
                        Nenhuma ordem de serviço encontrada para este filtro.
                    </div>
                ) : (
                    filteredOrders.map((order) => {
                        const statusLabel = mapStatusToLabel(order.status)
                        return (
                            <article className="technician-order-card" key={order.id}>
                                <div className="technician-order-card__main">
                                    <div className="technician-order-card__top">
                                        <span className="technician-order-id">OS-{String(order.id).padStart(4, '0')}</span>
                                    </div>

                                    <h3>{order.title}</h3>
                                    <p>{order.description}</p>

                                    <div className="technician-order-meta">
                                        <span>Ocorrência vinculada: #{order.occurrence}</span>
                                        <span>Aberta em: {formatDate(order.created_at)}</span>
                                        {order.completed_at && <span>Concluída em: {formatDate(order.completed_at)}</span>}
                                    </div>
                                </div>

                                <div className="technician-order-card__actions">
                                    <span
                                        className={`technician-status technician-status--${order.status}`}
                                    >
                                        {statusLabel}
                                    </span>

                                    <button
                                        type="button"
                                        onClick={() => setSelectedOrder(order)}
                                    >
                                        Ver detalhes
                                    </button>
                                </div>
                            </article>
                        )
                    })
                )}
            </div>

            {selectedOrder && (
                <div
                    className="technician-modal-backdrop"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setSelectedOrder(null)
                        }
                    }}
                >
                    <section
                        className="technician-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="technician-order-modal-title"
                    >
                        <div className="technician-modal__header">
                            <div>
                                <span className="technician-order-id">
                                    OS-{String(selectedOrder.id).padStart(4, '0')}
                                </span>
                                <h2 id="technician-order-modal-title">
                                    {selectedOrder.title}
                                </h2>
                            </div>

                            <button
                                type="button"
                                className="technician-modal__close"
                                onClick={() => setSelectedOrder(null)}
                                aria-label="Fechar detalhes"
                            >
                                ×
                            </button>
                        </div>

                        <p>{selectedOrder.description}</p>

                        <dl className="technician-order-details">
                            <div>
                                <dt>Ocorrência</dt>
                                <dd>#{selectedOrder.occurrence}</dd>
                            </div>
                            <div>
                                <dt>Técnico responsável</dt>
                                <dd>{selectedOrder.technician_name || 'Atribuído a você'}</dd>
                            </div>
                            <div>
                                <dt>Data de abertura</dt>
                                <dd>{formatDate(selectedOrder.created_at)}</dd>
                            </div>
                            <div>
                                <dt>Status atual</dt>
                                <dd>{mapStatusToLabel(selectedOrder.status)}</dd>
                            </div>
                        </dl>

                        <label htmlFor="technician-order-status">
                            Atualizar status da ordem
                        </label>

                        <select
                            id="technician-order-status"
                            disabled={isUpdating}
                            value={mapStatusToLabel(selectedOrder.status)}
                            onChange={(event) =>
                                handleUpdateStatus(
                                    selectedOrder.id,
                                    event.target.value as WorkOrderStatusLabel,
                                )
                            }
                        >
                            <option value="Pendente">Pendente</option>
                            <option value="Em andamento">Em andamento</option>
                            <option value="Concluída">Concluída</option>
                            <option value="Cancelada">Cancelada</option>
                        </select>
                    </section>
                </div>
            )}
        </section>
    )
}

export default TechnicianOrdersPage
