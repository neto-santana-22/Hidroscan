import { useEffect, useMemo, useState, useCallback } from 'react'
import { acknowledgeAlert as apiAcknowledgeAlert, getAlerts } from '../api/operations'
import type { Alert } from '../api/types'
import './TechnicianAlertsPage.css'

type AlertFilter = 'Todos' | 'Crítica' | 'Alta' | 'Média' | 'Baixa' | 'Não reconhecidos'

function mapSeverityLabel(sev: string): 'Crítica' | 'Alta' | 'Média' | 'Baixa' {
    switch (sev) {
        case 'critical':
            return 'Crítica'
        case 'high':
            return 'Alta'
        case 'medium':
            return 'Média'
        default:
            return 'Baixa'
    }
}

function formatDate(isoString: string): string {
    try {
        const d = new Date(isoString)
        return d.toLocaleString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
        })
    } catch {
        return isoString
    }
}

function TechnicianAlertsPage() {
    const [alerts, setAlerts] = useState<Alert[]>([])
    const [filter, setFilter] = useState<AlertFilter>('Todos')
    const [search, setSearch] = useState('')
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [actionId, setActionId] = useState<number | null>(null)

    const loadAlerts = useCallback(async () => {
        setIsLoading(true)
        setError(null)
        try {
            const data = await getAlerts()
            setAlerts(data)
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erro ao carregar alertas.')
        } finally {
            setIsLoading(false)
        }
    }, [])

    useEffect(() => {
        loadAlerts()
    }, [loadAlerts])

    async function handleAcknowledge(id: number) {
        setActionId(id)
        try {
            const updated = await apiAcknowledgeAlert(id)
            setAlerts((current) =>
                current.map((alert) => (alert.id === id ? updated : alert))
            )
        } catch (err) {
            alert(err instanceof Error ? err.message : 'Não foi possível reconhecer o alerta.')
        } finally {
            setActionId(null)
        }
    }

    const filteredAlerts = useMemo(() => {
        const term = search.trim().toLowerCase()

        return alerts.filter((alert) => {
            const isAck = alert.status === 'acknowledged' || alert.status === 'resolved'
            const sevLabel = mapSeverityLabel(alert.severity)

            const matchesFilter =
                filter === 'Todos' ||
                (filter === 'Não reconhecidos'
                    ? !isAck
                    : sevLabel === filter)

            const matchesSearch = [
                String(alert.id),
                alert.title,
                alert.rule_code,
                alert.description,
            ].some((value) => value.toLowerCase().includes(term))

            return matchesFilter && matchesSearch
        })
    }, [alerts, filter, search])

    const pendingCount = alerts.filter(
        (alert) => alert.status === 'open'
    ).length

    const criticalCount = alerts.filter(
        (alert) => alert.severity === 'critical' && alert.status === 'open'
    ).length

    if (isLoading) {
        return (
            <section className="technician-alerts">
                <header className="technician-heading">
                    <div>
                        <span className="technician-eyebrow">ÁREA TÉCNICA</span>
                        <h1>Alertas técnicos</h1>
                    </div>
                </header>
                <div className="state-card state-card--loading">
                    <p>Consultando alertas operacionais...</p>
                </div>
            </section>
        )
    }

    if (error) {
        return (
            <section className="technician-alerts">
                <header className="technician-heading">
                    <div>
                        <span className="technician-eyebrow">ÁREA TÉCNICA</span>
                        <h1>Alertas técnicos</h1>
                    </div>
                </header>
                <div className="state-card state-card--error">
                    <p>{error}</p>
                    <button className="retry-button" type="button" onClick={() => loadAlerts()}>
                        Tentar novamente
                    </button>
                </div>
            </section>
        )
    }

    return (
        <section className="technician-alerts">
            <header className="technician-heading">
                <div>
                    <span className="technician-eyebrow">ÁREA TÉCNICA</span>
                    <h1>Alertas técnicos</h1>
                    <p>Acompanhe eventos de telemetria que exigem atenção da equipe.</p>
                </div>
            </header>

            <div className="technician-alert-summary">
                <article>
                    <span>Total de alertas</span>
                    <strong>{alerts.length}</strong>
                </article>
                <article>
                    <span>Não reconhecidos</span>
                    <strong>{pendingCount}</strong>
                </article>
                <article>
                    <span>Críticos pendentes</span>
                    <strong>{criticalCount}</strong>
                </article>
            </div>

            <div className="technician-alert-toolbar">
                <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Buscar por código, título ou descrição..."
                    aria-label="Buscar alertas técnicos"
                />

                <select
                    value={filter}
                    onChange={(event) =>
                        setFilter(event.target.value as AlertFilter)
                    }
                    aria-label="Filtrar alertas"
                >
                    <option value="Todos">Todos os alertas</option>
                    <option value="Não reconhecidos">Não reconhecidos</option>
                    <option value="Crítica">Críticos</option>
                    <option value="Alta">Alta prioridade</option>
                    <option value="Média">Média prioridade</option>
                    <option value="Baixa">Baixa prioridade</option>
                </select>
            </div>

            <div className="technician-alert-list">
                {filteredAlerts.length === 0 ? (
                    <div className="technician-empty">
                        Nenhum alerta registrado para o critério selecionado.
                    </div>
                ) : (
                    filteredAlerts.map((alert) => {
                        const isAck = alert.status === 'acknowledged' || alert.status === 'resolved'
                        const sevLabel = mapSeverityLabel(alert.severity)

                        return (
                            <article
                                className={`technician-alert-card technician-alert-card--${alert.severity}`}
                                key={alert.id}
                            >
                                <div className="technician-alert-card__header">
                                    <div>
                                        <span className="technician-order-id">ALT-{String(alert.id).padStart(4, '0')}</span>
                                        <h2>{alert.title}</h2>
                                    </div>

                                    <span
                                        className={`technician-alert-severity technician-alert-severity--${alert.severity}`}
                                    >
                                        {sevLabel}
                                    </span>
                                </div>

                                <p className="technician-alert-description">
                                    {alert.description}
                                </p>

                                <div className="technician-alert-details">
                                    <span>Regra: <strong>{alert.rule_code}</strong></span>
                                    <span>Dispositivo ID: <strong>{alert.device}</strong></span>
                                    <span>Ocorrências: <strong>{alert.occurrences_count}</strong></span>
                                    <span>Primeira detecção: <strong>{formatDate(alert.first_detected_at)}</strong></span>
                                    <span>Última detecção: <strong>{formatDate(alert.last_detected_at)}</strong></span>
                                </div>

                                <div className="technician-alert-card__footer">
                                    <span
                                        className={
                                            isAck
                                                ? 'technician-alert-acknowledged'
                                                : 'technician-alert-pending'
                                        }
                                    >
                                        {isAck
                                            ? `Reconhecido em ${alert.acknowledged_at ? formatDate(alert.acknowledged_at) : 'data anterior'}`
                                            : 'Aguardando reconhecimento'}
                                    </span>

                                    {!isAck && (
                                        <button
                                            type="button"
                                            disabled={actionId === alert.id}
                                            onClick={() => handleAcknowledge(alert.id)}
                                        >
                                            {actionId === alert.id ? 'Reconhecendo...' : 'Reconhecer alerta'}
                                        </button>
                                    )}
                                </div>
                            </article>
                        )
                    })
                )}
            </div>
        </section>
    )
}

export default TechnicianAlertsPage
