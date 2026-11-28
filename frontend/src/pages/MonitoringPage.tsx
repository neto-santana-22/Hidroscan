import { useEffect, useState, useCallback } from 'react'
import {
    CartesianGrid,
    Legend,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts'

import { getDashboard, getProperties, getPropertyReadings } from '../api/monitoring'
import type { DashboardMetrics, Property, Reading } from '../api/types'
import './MonitoringPage.css'

interface ChartPoint {
    time: string
    flow: number
    pressure: number
}

function formatReadingTime(isoString: string): string {
    try {
        const date = new Date(isoString)
        return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    } catch {
        return isoString
    }
}

function formatDateTime(isoString: string | null): string {
    if (!isoString) return 'Sem leituras'
    try {
        const date = new Date(isoString)
        return date.toLocaleString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
        })
    } catch {
        return isoString
    }
}

const DASHBOARD_POLL_INTERVAL = 30000

function MonitoringPage() {
    const [dashboard, setDashboard] = useState<DashboardMetrics | null>(null)
    const [activeProperty, setActiveProperty] = useState<Property | null>(null)
    const [readings, setReadings] = useState<ChartPoint[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [lastUpdated, setLastUpdated] = useState<Date>(new Date())

    const loadData = useCallback(async (isPolling = false) => {
        if (!isPolling) setIsLoading(true)
        setError(null)
        try {
            const [dashData, propsData] = await Promise.all([
                getDashboard(),
                getProperties(),
            ])
            setDashboard(dashData)
            setLastUpdated(new Date())

            if (propsData.length > 0) {
                const firstProp = propsData[0]
                setActiveProperty(firstProp)
                try {
                    const rawReadings = await getPropertyReadings(firstProp.id, 24)
                    // Converte e ordena leituras para o gráfico
                    const chartPoints: ChartPoint[] = rawReadings
                        .slice()
                        .reverse()
                        .map((r: Reading) => ({
                            time: formatReadingTime(r.measured_at),
                            flow: Number(r.consumption) || 0,
                            pressure: Number(r.volume) || 0,
                        }))
                    setReadings(chartPoints)
                } catch {
                    // Leituras opcionais para o imóvel
                    setReadings([])
                }
            } else {
                setActiveProperty(null)
                setReadings([])
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erro ao carregar dados de monitoramento.')
        } finally {
            if (!isPolling) setIsLoading(false)
        }
    }, [])

    useEffect(() => {
        loadData()
        const timer = setInterval(() => {
            loadData(true)
        }, DASHBOARD_POLL_INTERVAL)

        return () => clearInterval(timer)
    }, [loadData])

    if (isLoading) {
        return (
            <div className="monitoring-page">
                <header className="monitoring-heading">
                    <div>
                        <span className="monitoring-eyebrow">VISÃO GERAL / MONITORAMENTO</span>
                        <h1>Monitoramento</h1>
                    </div>
                </header>
                <div className="state-card state-card--loading">
                    <p>Carregando indicadores operacionais...</p>
                </div>
            </div>
        )
    }

    if (error) {
        return (
            <div className="monitoring-page">
                <header className="monitoring-heading">
                    <div>
                        <span className="monitoring-eyebrow">VISÃO GERAL / MONITORAMENTO</span>
                        <h1>Monitoramento</h1>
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

    const consumptionToday = dashboard ? Number(dashboard.consumption_today || 0).toFixed(2) : '0,00'
    const propertiesCount = dashboard ? dashboard.properties : 0
    const devicesCount = dashboard ? dashboard.devices : 0
    const lastReadingText = formatDateTime(dashboard?.last_reading_at || null)

    return (
        <div className="monitoring-page">
            <header className="monitoring-heading">
                <div>
                    <span className="monitoring-eyebrow">VISÃO GERAL / MONITORAMENTO</span>
                    <h1>Monitoramento</h1>
                    <p>Acompanhe os indicadores operacionais da rede de distribuição.</p>
                </div>
                <span className="monitoring-demo">
                    Atualizado às {lastUpdated.toLocaleTimeString('pt-BR')}
                </span>
            </header>

            <section className="monitoring-indicators">
                <article className="indicator-card">
                    <span className="indicator-title">Imóveis monitorados</span>
                    <div className="indicator-value">
                        <strong>{propertiesCount}</strong>
                    </div>
                    <span className="indicator-status indicator-status--normal">
                        {propertiesCount > 0 ? 'No seu escopo' : 'Nenhum imóvel'}
                    </span>
                </article>

                <article className="indicator-card">
                    <span className="indicator-title">Dispositivos em rede</span>
                    <div className="indicator-value">
                        <strong>{devicesCount}</strong>
                    </div>
                    <span className="indicator-status indicator-status--normal">
                        {devicesCount > 0 ? 'Telemetria ativa' : 'Sem dispositivos'}
                    </span>
                </article>

                <article className="indicator-card">
                    <span className="indicator-title">Consumo hoje</span>
                    <div className="indicator-value">
                        <strong>{consumptionToday}</strong>
                        <span>m³</span>
                    </div>
                    <span className="indicator-status indicator-status--normal">
                        Volume acumulado hoje
                    </span>
                </article>

                <article className="indicator-card">
                    <span className="indicator-title">Última telemetria</span>
                    <div className="indicator-value">
                        <strong style={{ fontSize: '18px' }}>{lastReadingText}</strong>
                    </div>
                    <span className="indicator-status indicator-status--normal">
                        Horário de registro
                    </span>
                </article>
            </section>

            <section className="monitoring-section">
                <div className="monitoring-section__header">
                    <div>
                        <h2>Comportamento da rede</h2>
                        <p>
                            {activeProperty
                                ? `Histórico de leituras para: ${activeProperty.name}`
                                : 'Histórico de vazão e consumo das últimas 24 horas.'}
                        </p>
                    </div>
                </div>

                {readings.length === 0 ? (
                    <div className="state-card state-card--empty" style={{ margin: '20px 0' }}>
                        <p>Nenhuma leitura registrada para o período selecionado.</p>
                    </div>
                ) : (
                    <div className="monitoring-chart">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart
                                data={readings}
                                margin={{
                                    top: 20,
                                    right: 20,
                                    bottom: 10,
                                    left: 10,
                                }}
                            >
                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    stroke="var(--color-border)"
                                />
                                <XAxis
                                    dataKey="time"
                                    tick={{ fill: 'var(--color-text-secondary)', fontSize: 12 }}
                                    axisLine={{ stroke: 'var(--color-border)' }}
                                    tickLine={false}
                                />
                                <YAxis
                                    yAxisId="flow"
                                    orientation="left"
                                    tick={{ fill: 'var(--color-text-secondary)', fontSize: 12 }}
                                    axisLine={false}
                                    tickLine={false}
                                    label={{
                                        value: 'Consumo (m³)',
                                        angle: -90,
                                        position: 'insideLeft',
                                        fill: 'var(--color-text-secondary)',
                                        fontSize: 12,
                                    }}
                                />
                                <YAxis
                                    yAxisId="pressure"
                                    orientation="right"
                                    tick={{ fill: 'var(--color-text-secondary)', fontSize: 12 }}
                                    axisLine={false}
                                    tickLine={false}
                                    label={{
                                        value: 'Volume (m³)',
                                        angle: 90,
                                        position: 'insideRight',
                                        fill: 'var(--color-text-secondary)',
                                        fontSize: 12,
                                    }}
                                />
                                <Tooltip
                                    contentStyle={{
                                        backgroundColor: 'var(--color-background)',
                                        border: '1px solid var(--color-border)',
                                        borderRadius: '8px',
                                        color: 'var(--color-text)',
                                    }}
                                    labelStyle={{
                                        color: 'var(--color-text)',
                                        fontWeight: 600,
                                    }}
                                />
                                <Legend />
                                <Line
                                    yAxisId="flow"
                                    type="monotone"
                                    dataKey="flow"
                                    name="Consumo (m³)"
                                    stroke="#087EBA"
                                    strokeWidth={2.5}
                                    dot={false}
                                    activeDot={{ r: 5 }}
                                />
                                <Line
                                    yAxisId="pressure"
                                    type="monotone"
                                    dataKey="pressure"
                                    name="Volume acumulado (m³)"
                                    stroke="#20A6D2"
                                    strokeWidth={2.5}
                                    dot={false}
                                    activeDot={{ r: 5 }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                )}
            </section>
        </div>
    )
}

export default MonitoringPage
