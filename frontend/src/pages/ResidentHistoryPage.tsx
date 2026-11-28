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

    return (
        <div className="resident-history">
            <header className="resident-history__heading">
                <div>
                    <span className="resident-history__eyebrow">
                        ÁREA DO MORADOR / HISTÓRICO
                    </span>
                    <h1>Histórico de consumo</h1>
                    <p>Consulte as leituras e o consumo registrado em {property.name}.</p>
                </div>
            </header>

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
        </div>
    )
}

export default ResidentHistoryPage
