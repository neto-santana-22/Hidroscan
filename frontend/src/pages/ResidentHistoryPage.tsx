<<<<<<< HEAD
import { useEffect, useState, useCallback } from 'react'

import { getProperties, getPropertyReadings } from '../api/monitoring'
import type { Property, Reading } from '../api/types'
import './ResidentHistoryPage.css'

interface HistoryItem {
    id: string
    date: string
    reading: number
    consumption: number
    status: string
}

function formatDate(isoString: string): string {
    try {
        const d = new Date(isoString)
        return d.toLocaleString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        })
    } catch {
        return isoString
    }
}

function ResidentHistoryPage() {
    const [property, setProperty] = useState<Property | null>(null)
    const [history, setHistory] = useState<HistoryItem[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const loadData = useCallback(async () => {
        setIsLoading(true)
        setError(null)
        try {
            const properties = await getProperties()
            if (properties.length > 0) {
                const activeProp = properties[0]
                setProperty(activeProp)

                const rawReadings = await getPropertyReadings(activeProp.id, 100)
                const items: HistoryItem[] = rawReadings.map((r: Reading) => ({
                    id: `LEI-${r.id}`,
                    date: formatDate(r.measured_at),
                    reading: Number(r.volume) || 0,
                    consumption: Number(r.consumption) || 0,
                    status: 'Confirmada',
                }))
                setHistory(items)
            } else {
                setProperty(null)
                setHistory([])
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erro ao consultar histórico.')
        } finally {
            setIsLoading(false)
        }
    }, [])

    useEffect(() => {
        loadData()
    }, [loadData])

    if (isLoading) {
        return (
            <div className="resident-history">
                <header className="resident-history__heading">
                    <div>
                        <span className="resident-history__eyebrow">ÁREA DO MORADOR / HISTÓRICO</span>
                        <h1>Histórico de consumo</h1>
                    </div>
                </header>
                <div className="state-card state-card--loading">
                    <p>Consultando histórico de leituras...</p>
                </div>
            </div>
        )
    }

    if (error) {
        return (
            <div className="resident-history">
                <header className="resident-history__heading">
                    <div>
                        <span className="resident-history__eyebrow">ÁREA DO MORADOR / HISTÓRICO</span>
                        <h1>Histórico de consumo</h1>
                    </div>
                </header>
                <div className="state-card state-card--error">
                    <p>{error}</p>
                    <button className="retry-button" type="button" onClick={() => loadData()}>
                        Tentar novamente
                    </button>
                </div>
            </div>
        )
    }

    if (!property) {
        return (
            <div className="resident-history">
                <header className="resident-history__heading">
                    <div>
                        <span className="resident-history__eyebrow">ÁREA DO MORADOR / HISTÓRICO</span>
                        <h1>Histórico de consumo</h1>
                    </div>
                </header>
                <div className="state-card state-card--empty">
                    <p>Nenhum imóvel vinculado à sua conta.</p>
                </div>
            </div>
        )
    }

    const totalConsumption = history.reduce((acc, item) => acc + item.consumption, 0)
=======
import { useEffect, useMemo, useState } from 'react'

import { apiFetch } from '../api/client'
import { formatDateTime, type Paginated, type Property } from '../api/types'

import './ResidentHistoryPage.css'

// Uma leitura de /api/imoveis/{id}/leituras/.
interface Reading {
    id: number
    device: number
    external_id: string
    measured_at: string
    volume: string | number
    consumption: string | number
}

function errorMessage(err: unknown) {
    return err instanceof Error ? err.message : 'Erro inesperado.'
}

// Formata um número com vírgula decimal, como no padrão brasileiro.
function formatM3(value: number) {
    return `${value.toFixed(2).replace('.', ',')} m³`
}

function ResidentHistoryPage() {
    const [readings, setReadings] = useState<Reading[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [loadError, setLoadError] = useState('')

    // Busca as leituras do primeiro imóvel do morador quando a tela abre.
    useEffect(() => {
        apiFetch<Paginated<Property>>('/api/imoveis/')
            .then(async (propertyData) => {
                if (propertyData.results.length === 0) return
                const propertyId = propertyData.results[0].id
                const readingData = await apiFetch<Reading[]>(
                    `/api/imoveis/${propertyId}/leituras/?limite=500`,
                )
                setReadings(readingData)
            })
            .catch((err) => setLoadError(errorMessage(err)))
            .finally(() => setIsLoading(false))
    }, [])

    // A tabela mostra a leitura mais recente primeiro.
    const sortedReadings = useMemo(
        () => [...readings].sort((a, b) => b.measured_at.localeCompare(a.measured_at)),
        [readings],
    )

    const totalConsumption = sortedReadings.reduce(
        (sum, reading) => sum + Number(reading.consumption),
        0,
    )
>>>>>>> integracao-frontend-backend

    const lastReading = sortedReadings[0]?.measured_at ?? null

    return (
        <div className="resident-history">
            <header className="resident-history__heading">
                <div>
                    <span className="resident-history__eyebrow">ÁREA DO MORADOR / HISTÓRICO</span>
                    <h1>Histórico de consumo</h1>
                    <p>Consulte as leituras e o consumo registrado em {property.name}.</p>
                </div>
            </header>

<<<<<<< HEAD
            <section className="resident-history__summary">
                <article>
                    <span>Registros disponíveis</span>
                    <strong>{history.length}</strong>
                    <small>Leituras registradas</small>
                </article>

                <article>
                    <span>Consumo acumulado</span>
                    <strong>{totalConsumption.toFixed(3).replace('.', ',')} m³</strong>
                    <small>Soma dos períodos exibidos</small>
                </article>

                <article>
                    <span>Última leitura</span>
                    <strong>{history[0]?.date ?? '—'}</strong>
                    <small>Registro mais recente</small>
                </article>
            </section>

            <section className="resident-history__panel">
                <div className="resident-history__panel-heading">
                    <div>
                        <h2>Leituras registradas</h2>
                        <p>Histórico de telemetria da unidade consumidora.</p>
                    </div>
                </div>

                <div className="resident-history__table-wrapper">
                    {history.length === 0 ? (
                        <div className="state-card state-card--empty">
                            <p>Nenhum registro de leitura disponível no histórico.</p>
                        </div>
                    ) : (
                        <table className="resident-history__table">
                            <thead>
                                <tr>
                                    <th>Identificação</th>
                                    <th>Data e hora</th>
                                    <th>Volume do hidrômetro</th>
                                    <th>Consumo do período</th>
                                    <th>Situação</th>
                                </tr>
                            </thead>
                            <tbody>
                                {history.map((item) => (
                                    <tr key={item.id}>
                                        <td>{item.id}</td>
                                        <td>{item.date}</td>
                                        <td>{item.reading.toFixed(3).replace('.', ',')} m³</td>
                                        <td>{item.consumption.toFixed(3).replace('.', ',')} m³</td>
                                        <td>
                                            <span className="resident-history__status resident-history__status--confirmada">
                                                {item.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </section>
=======
            {isLoading ? (
                <p>Carregando histórico...</p>
            ) : loadError ? (
                <p role="alert">{loadError}</p>
            ) : (
                <>
                    <section className="resident-history__summary">
                        <article>
                            <span>Registros disponíveis</span>
                            <strong>{sortedReadings.length}</strong>
                            <small>Leituras registradas</small>
                        </article>

                        <article>
                            <span>Consumo acumulado</span>
                            <strong>{formatM3(totalConsumption)}</strong>
                            <small>Soma de todas as leituras</small>
                        </article>

                        <article>
                            <span>Última leitura</span>
                            <strong>{formatDateTime(lastReading)}</strong>
                            <small>Registro mais recente</small>
                        </article>
                    </section>

                    <section className="resident-history__panel">
                        <div className="resident-history__panel-heading">
                            <div>
                                <h2>Leituras registradas</h2>
                                <p>Histórico de consumo da unidade consumidora.</p>
                            </div>
                        </div>

                        {sortedReadings.length === 0 ? (
                            <p>Nenhuma leitura registrada ainda.</p>
                        ) : (
                            <div className="resident-history__table-wrapper">
                                <table className="resident-history__table">
                                    <thead>
                                        <tr>
                                            <th>Data</th>
                                            <th>Leitura do hidrômetro</th>
                                            <th>Consumo do período</th>
                                            <th>Dispositivo</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {sortedReadings.map((reading) => (
                                            <tr key={reading.id}>
                                                <td>{formatDateTime(reading.measured_at)}</td>
                                                <td>{formatM3(Number(reading.volume))}</td>
                                                <td>{formatM3(Number(reading.consumption))}</td>
                                                <td>#{reading.device}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                </>
            )}
>>>>>>> integracao-frontend-backend
        </div>
    )
}

export default ResidentHistoryPage
