<<<<<<< HEAD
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
=======
import { useEffect, useMemo, useState } from 'react'

import { listWorkOrders } from '../api/operations'
import {
    formatDateTime,
    priorityLabel,
    workOrderStatusLabel,
    type WorkOrder,
} from '../api/types'

import './TechnicianHistoryPage.css'

// Só mostra ordens já encerradas: 'completed' ou 'canceled'.
type HistoryFilter = 'Todas' | 'completed' | 'canceled'

function errorMessage(err: unknown) {
    return err instanceof Error ? err.message : 'Erro inesperado.'
>>>>>>> integracao-frontend-backend
}

function TechnicianHistoryPage() {
    const [orders, setOrders] = useState<WorkOrder[]>([])
<<<<<<< HEAD
=======
    const [isLoading, setIsLoading] = useState(true)
    const [loadError, setLoadError] = useState('')
    const [filter, setFilter] = useState<HistoryFilter>('Todas')
>>>>>>> integracao-frontend-backend
    const [search, setSearch] = useState('')
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

<<<<<<< HEAD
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
=======
    // Carrega as ordens do técnico quando a tela abre.
    useEffect(() => {
        listWorkOrders()
            .then((data) => setOrders(data.results))
            .catch((err) => setLoadError(errorMessage(err)))
            .finally(() => setIsLoading(false))
    }, [])

    // Histórico é só o que já foi encerrado; o restante fica em "Minhas ordens".
    const closedOrders = useMemo(
        () => orders.filter((order) => order.status === 'completed' || order.status === 'canceled'),
        [orders],
    )

    // Aplica o filtro de situação e a busca por texto sobre as ordens encerradas.
    const filteredOrders = useMemo(() => {
        const term = search.trim().toLowerCase()

        return closedOrders.filter((order) => {
            const matchesStatus = filter === 'Todas' || order.status === filter
            const matchesSearch = [order.title, order.description].some((value) =>
                value.toLowerCase().includes(term),
            )
            return matchesStatus && matchesSearch
        })
    }, [closedOrders, filter, search])

    // Números dos cards de resumo.
    const completedCount = closedOrders.filter((order) => order.status === 'completed').length
    const canceledCount = closedOrders.filter((order) => order.status === 'canceled').length
>>>>>>> integracao-frontend-backend

    return (
        <section className="technician-history">
            <header className="technician-heading">
                <div>
                    <span className="technician-eyebrow">ÁREA TÉCNICA</span>
                    <h1>Histórico técnico</h1>
<<<<<<< HEAD
                    <p>Consulte as ordens de serviço e intervenções registradas no seu escopo.</p>
=======
                    <p>Consulte as ordens de serviço já encerradas.</p>
>>>>>>> integracao-frontend-backend
                </div>
            </header>

            <div className="technician-history-summary">
                <article>
<<<<<<< HEAD
                    <span>Total de intervenções</span>
                    <strong>{orders.length}</strong>
=======
                    <span>Total encerradas</span>
                    <strong>{closedOrders.length}</strong>
>>>>>>> integracao-frontend-backend
                </article>
                <article>
                    <span>Concluídas</span>
                    <strong>{completedCount}</strong>
                </article>
                <article>
<<<<<<< HEAD
                    <span>Em andamento</span>
                    <strong>{inProgressCount}</strong>
                </article>
                <article>
                    <span>Pendentes</span>
                    <strong>{pendingCount}</strong>
=======
                    <span>Canceladas</span>
                    <strong>{canceledCount}</strong>
>>>>>>> integracao-frontend-backend
                </article>
            </div>

            <div className="technician-history-toolbar">
                <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
<<<<<<< HEAD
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
=======
                    placeholder="Buscar por título ou descrição..."
                    aria-label="Buscar no histórico técnico"
                />

                <select
                    value={filter}
                    onChange={(event) => setFilter(event.target.value as HistoryFilter)}
                    aria-label="Filtrar por situação"
                >
                    <option value="Todas">Todas</option>
                    <option value="completed">{workOrderStatusLabel.completed}</option>
                    <option value="canceled">{workOrderStatusLabel.canceled}</option>
                </select>
            </div>

            <div className="technician-history-list">
                {isLoading ? (
                    <div className="technician-empty">Carregando histórico...</div>
                ) : loadError ? (
                    <div className="technician-empty" role="alert">{loadError}</div>
                ) : filteredOrders.length === 0 ? (
                    <div className="technician-empty">Nenhuma ordem encerrada encontrada.</div>
                ) : (
                    filteredOrders.map((order) => (
                        <article className="technician-history-card" key={order.id}>
                            <div className="technician-history-card__header">
                                <div>
                                    <span className="technician-order-id">OS-{order.id}</span>
                                    <h2>{order.title}</h2>
                                </div>
                                <span className="technician-history-type">
                                    {workOrderStatusLabel[order.status]}
>>>>>>> integracao-frontend-backend
                                </span>
                            </div>

                            <p>{order.description}</p>

                            <div className="technician-history-details">
                                <div>
<<<<<<< HEAD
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
=======
                                    <span>Ocorrência</span>
                                    <strong>#{order.occurrence}</strong>
                                </div>
                                <div>
                                    <span>Prioridade</span>
                                    <strong>{priorityLabel[order.priority]}</strong>
                                </div>
                                <div>
                                    <span>Aberta em</span>
                                    <strong>{formatDateTime(order.created_at)}</strong>
                                </div>
                                <div>
                                    <span>Última atualização</span>
                                    <strong>{formatDateTime(order.updated_at)}</strong>
                                </div>
                            </div>
>>>>>>> integracao-frontend-backend
                        </article>
                    ))
                )}
            </div>
        </section>
    )
}

export default TechnicianHistoryPage