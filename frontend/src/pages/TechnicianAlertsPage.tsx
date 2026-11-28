<<<<<<< HEAD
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
=======
import { useEffect, useMemo, useState } from 'react'

import { acknowledgeAlert, listAlerts } from '../api/operations'
import {
    alertStatusLabel,
    formatDateTime,
    priorityLabel,
    type Alert,
    type Priority,
} from '../api/types'

import './TechnicianAlertsPage.css'

// 'Todos' e 'Abertos' são filtros de situação; os demais filtram pela severidade.
type AlertFilter = 'Todos' | 'Abertos' | Priority

// Transforma o texto em classe CSS. Ex.: "Média" vira "média".
function cssKey(label: string) {
    return label.toLowerCase().replaceAll(' ', '-')
}

function errorMessage(err: unknown) {
    return err instanceof Error ? err.message : 'Erro inesperado.'
>>>>>>> integracao-frontend-backend
}

function TechnicianAlertsPage() {
    const [alerts, setAlerts] = useState<Alert[]>([])
<<<<<<< HEAD
=======
    const [isLoading, setIsLoading] = useState(true)
    const [loadError, setLoadError] = useState('')
    const [actionError, setActionError] = useState('')
>>>>>>> integracao-frontend-backend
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

    // Busca os alertas que o técnico pode ver quando a tela abre.
    useEffect(() => {
        listAlerts()
            .then((data) => setAlerts(data.results))
            .catch((err) => setLoadError(errorMessage(err)))
            .finally(() => setIsLoading(false))
    }, [])

    // Aplica o filtro escolhido e a busca por texto.
    const filteredAlerts = useMemo(() => {
        const term = search.trim().toLowerCase()

        return alerts.filter((alert) => {
            const isAck = alert.status === 'acknowledged' || alert.status === 'resolved'
            const sevLabel = mapSeverityLabel(alert.severity)

            const matchesFilter =
                filter === 'Todos' ||
<<<<<<< HEAD
                (filter === 'Não reconhecidos'
                    ? !isAck
                    : sevLabel === filter)

            const matchesSearch = [
                String(alert.id),
                alert.title,
                alert.rule_code,
                alert.description,
            ].some((value) => value.toLowerCase().includes(term))
=======
                (filter === 'Abertos' ? alert.status === 'open' : alert.severity === filter)

            const matchesSearch = [alert.title, alert.description, alert.rule_code].some((value) =>
                value.toLowerCase().includes(term),
            )
>>>>>>> integracao-frontend-backend

            return matchesFilter && matchesSearch
        })
    }, [alerts, filter, search])

<<<<<<< HEAD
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
=======
    // Números dos cards de resumo.
    const openCount = alerts.filter((alert) => alert.status === 'open').length
    const criticalOpenCount = alerts.filter(
        (alert) => alert.severity === 'critical' && alert.status === 'open',
    ).length

    // Reconhece o alerta na API e substitui o item na lista pela resposta.
    async function handleAcknowledge(id: number) {
        setActionError('')
        try {
            const updated = await acknowledgeAlert(id)
            setAlerts((current) => current.map((alert) => (alert.id === id ? updated : alert)))
        } catch (err) {
            setActionError(errorMessage(err))
        }
>>>>>>> integracao-frontend-backend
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
                    <span>Abertos</span>
                    <strong>{openCount}</strong>
                </article>
                <article>
                    <span>Críticos abertos</span>
                    <strong>{criticalOpenCount}</strong>
                </article>
            </div>

            <div className="technician-alert-toolbar">
                <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
<<<<<<< HEAD
                    placeholder="Buscar por código, título ou descrição..."
=======
                    placeholder="Buscar por título ou descrição..."
>>>>>>> integracao-frontend-backend
                    aria-label="Buscar alertas técnicos"
                />

                <select
                    value={filter}
                    onChange={(event) => setFilter(event.target.value as AlertFilter)}
                    aria-label="Filtrar alertas"
                >
                    <option value="Todos">Todos os alertas</option>
                    <option value="Abertos">Somente abertos</option>
                    <option value="critical">Críticos</option>
                    <option value="high">Alta prioridade</option>
                    <option value="medium">Média prioridade</option>
                    <option value="low">Baixa prioridade</option>
                </select>
            </div>

            {actionError && (
                <p className="technician-alert-disclaimer" role="alert">{actionError}</p>
            )}

            <div className="technician-alert-list">
<<<<<<< HEAD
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
=======
                {isLoading ? (
                    <div className="technician-empty">Carregando alertas...</div>
                ) : loadError ? (
                    <div className="technician-empty" role="alert">{loadError}</div>
                ) : filteredAlerts.length === 0 ? (
                    <div className="technician-empty">Nenhum alerta encontrado.</div>
                ) : (
                    filteredAlerts.map((alert) => {
                        const severity = priorityLabel[alert.severity]
                        // Qualquer status diferente de 'open' significa que o alerta já foi tratado.
                        const acknowledged = alert.status !== 'open'

                        return (
                            <article
                                className={`technician-alert-card technician-alert-card--${cssKey(severity)}`}
>>>>>>> integracao-frontend-backend
                                key={alert.id}
                            >
                                <div className="technician-alert-card__header">
                                    <div>
<<<<<<< HEAD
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
=======
                                        <span className="technician-order-id">ALERTA-{alert.id}</span>
                                        <h2>{alert.title}</h2>
                                    </div>

                                    <span className={`technician-alert-severity technician-alert-severity--${cssKey(severity)}`}>
                                        {severity}
                                    </span>
                                </div>

                                <p className="technician-alert-description">{alert.description}</p>

                                <div className="technician-alert-details">
                                    <span>Imóvel: <strong>#{alert.property}</strong></span>
                                    <span>Dispositivo: <strong>#{alert.device}</strong></span>
                                    <span>Ocorrências: <strong>{alert.occurrences_count}</strong></span>
                                    <span>Detectado em: <strong>{formatDateTime(alert.last_detected_at)}</strong></span>
                                </div>

                                <div className="technician-alert-card__footer">
                                    <span className={acknowledged ? 'technician-alert-acknowledged' : 'technician-alert-pending'}>
                                        {alertStatusLabel[alert.status]}
                                    </span>

                                    {!acknowledged && (
                                        <button type="button" onClick={() => handleAcknowledge(alert.id)}>
                                            Reconhecer alerta
>>>>>>> integracao-frontend-backend
                                        </button>
                                    )}
                                </div>
                            </article>
                        )
                    })
                )}
            </div>
<<<<<<< HEAD
=======

            <p className="technician-alert-disclaimer">
                Reconhecer um alerta registra apenas a ciência do técnico. Não significa que o problema foi solucionado.
            </p>
>>>>>>> integracao-frontend-backend
        </section>
    )
}

export default TechnicianAlertsPage