import { useEffect, useState, useCallback } from 'react'
import {
    CartesianGrid,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts'

import { getProperties, getPropertyReadings } from '../api/monitoring'
import type { Property, Reading } from '../api/types'
import './ResidentConsumptionPage.css'

interface FormattedReading {
    id: string
    date: string
    label: string
    reading: number
    consumption: number
    status: string
}

function formatDateLabel(isoString: string): string {
    try {
        const d = new Date(isoString)
        return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
    } catch {
        return isoString
    }
}

function formatFullDate(isoString: string): string {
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

function ResidentConsumptionPage() {
    const [property, setProperty] = useState<Property | null>(null)
    const [readings, setReadings] = useState<FormattedReading[]>([])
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

                const rawReadings = await getPropertyReadings(activeProp.id, 50)
                const formatted: FormattedReading[] = rawReadings.map((r: Reading) => ({
                    id: `LEI-${r.id}`,
                    date: formatFullDate(r.measured_at),
                    label: formatDateLabel(r.measured_at),
                    reading: Number(r.volume) || 0,
                    consumption: Number(r.consumption) || 0,
                    status: 'Confirmada',
                }))
                setReadings(formatted)
            } else {
                setProperty(null)
                setReadings([])
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erro ao consultar consumo.')
        } finally {
            setIsLoading(false)
        }
    }, [])

    useEffect(() => {
        loadData()
    }, [loadData])

    if (isLoading) {
        return (
            <div className="consumption-page">
                <header className="consumption-heading">
                    <div>
                        <span className="consumption-eyebrow">ÁREA DO MORADOR / MEU CONSUMO</span>
                        <h1>Meu consumo</h1>
                    </div>
                </header>
                <div className="state-card state-card--loading">
                    <p>Consultando histórico de consumo da sua unidade...</p>
                </div>
            </div>
        )
    }

    if (error) {
        return (
            <div className="consumption-page">
                <header className="consumption-heading">
                    <div>
                        <span className="consumption-eyebrow">ÁREA DO MORADOR / MEU CONSUMO</span>
                        <h1>Meu consumo</h1>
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
            <div className="consumption-page">
                <header className="consumption-heading">
                    <div>
                        <span className="consumption-eyebrow">ÁREA DO MORADOR / MEU CONSUMO</span>
                        <h1>Meu consumo</h1>
                    </div>
                </header>
                <div className="state-card state-card--empty">
                    <p>Nenhum imóvel vinculado à sua conta.</p>
                </div>
            </div>
        )
    }

    const totalConsumption = readings.reduce((acc, r) => acc + r.consumption, 0)
    const avgConsumption = readings.length > 0 ? totalConsumption / readings.length : 0
    const chartData = readings.slice().reverse()

    return (
        <div className="consumption-page">
            <header className="consumption-heading">
                <div>
                    <span className="consumption-eyebrow">
                        ÁREA DO MORADOR / MEU CONSUMO
                    </span>
                    <h1>Meu consumo</h1>
                    <p>
                        Acompanhe suas leituras e entenda como está seu consumo de água em {property.name}.
                    </p>
                </div>
            </header>

            <section className="consumption-indicators">
                <article className="consumption-card">
                    <span>Consumo acumulado</span>
                    <strong>{totalConsumption.toFixed(2).replace('.', ',')} m³</strong>
                    <small>Histórico recente ({readings.length} leituras)</small>
                </article>

                <article className="consumption-card">
                    <span>Média por leitura</span>
                    <strong>{avgConsumption.toFixed(3).replace('.', ',')} m³</strong>
                    <small>Média observada</small>
                </article>

                <article className="consumption-card">
                    <span>Último volume</span>
                    <strong>
                        {readings.length > 0 ? `${readings[0].reading.toFixed(3).replace('.', ',')} m³` : '0 m³'}
                    </strong>
                    <small>Leitura do hidrômetro</small>
                </article>

                <article className="consumption-card">
                    <span>Status da unidade</span>
                    <strong className="consumption-card__positive">
                        {property.active ? 'Regular' : 'Inativo'}
                    </strong>
                    <small>{property.region_name || 'Rede de distribuição'}</small>
                </article>
            </section>

            <section className="consumption-panel">
                <div className="consumption-panel__header">
                    <div>
                        <h2>Evolução do consumo</h2>
                        <p>Visualize o consumo registrado a cada medição.</p>
                    </div>
                </div>

                <div className="consumption-chart">
                    {chartData.length === 0 ? (
                        <div className="state-card state-card--empty">
                            <p>Nenhuma leitura registrada para gerar o gráfico.</p>
                        </div>
                    ) : (
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart
                                data={chartData}
                                margin={{ top: 15, right: 15, bottom: 5, left: -15 }}
                            >
                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    stroke="var(--color-border)"
                                />
                                <XAxis
                                    dataKey="label"
                                    tick={{ fill: 'var(--color-text-secondary)', fontSize: 11 }}
                                    axisLine={{ stroke: 'var(--color-border)' }}
                                    tickLine={false}
                                />
                                <YAxis
                                    tick={{ fill: 'var(--color-text-secondary)', fontSize: 11 }}
                                    axisLine={false}
                                    tickLine={false}
                                />
                                <Tooltip
                                    formatter={(value) => [
                                        `${Number(value).toFixed(3)} m³`,
                                        'Consumo',
                                    ]}
                                    contentStyle={{
                                        backgroundColor: 'var(--color-background)',
                                        border: '1px solid var(--color-border)',
                                        borderRadius: '8px',
                                        color: 'var(--color-text)',
                                    }}
                                />
                                <Line
                                    type="monotone"
                                    dataKey="consumption"
                                    name="Consumo"
                                    stroke="#087EBA"
                                    strokeWidth={2.5}
                                    dot={{ r: 4, fill: '#087EBA' }}
                                    activeDot={{ r: 6 }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    )}
                </div>
            </section>

            <section className="consumption-panel">
                <div className="consumption-panel__header">
                    <div>
                        <h2>Histórico de leituras</h2>
                        <p>Consulte as últimas leituras registradas para sua unidade.</p>
                    </div>
                </div>

                <div className="consumption-table-wrapper">
                    {readings.length === 0 ? (
                        <div className="state-card state-card--empty">
                            <p>Nenhuma leitura no histórico.</p>
                        </div>
                    ) : (
                        <table className="consumption-table">
                            <thead>
                                <tr>
                                    <th>Identificação</th>
                                    <th>Data e hora</th>
                                    <th>Volume do hidrômetro</th>
                                    <th>Consumo</th>
                                    <th>Situação</th>
                                </tr>
                            </thead>
                            <tbody>
                                {readings.map((reading) => (
                                    <tr key={reading.id}>
                                        <td>{reading.id}</td>
                                        <td>{reading.date}</td>
                                        <td>{reading.reading.toFixed(3).replace('.', ',')} m³</td>
                                        <td>{reading.consumption.toFixed(3).replace('.', ',')} m³</td>
                                        <td>
                                            <span className="consumption-status consumption-status--confirmada">
                                                {reading.status}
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

export default ResidentConsumptionPage
