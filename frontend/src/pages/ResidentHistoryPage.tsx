import { useCallback, useEffect, useMemo, useState } from 'react'

import { getProperties, getPropertyReadings } from '../api/monitoring'
import { formatDateTime, type Property, type Reading } from '../api/types'
import './ResidentHistoryPage.css'

function errorMessage(err: unknown) {
    return err instanceof Error ? err.message : 'Erro inesperado.'
}

// Formata um número com vírgula decimal, como no padrão brasileiro.
function formatM3(value: number) {
    return `${value.toFixed(2).replace('.', ',')} m³`
}

function ResidentHistoryPage() {
    const [property, setProperty] = useState<Property | null>(null)
    const [readings, setReadings] = useState<Reading[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [loadError, setLoadError] = useState('')

    const loadData = useCallback(async () => {
        setIsLoading(true)
        setLoadError('')
        try {
            const properties = await getProperties()
            if (properties.length === 0) {
                setProperty(null)
                setReadings([])
                return
            }
            const activeProp = properties[0]
            setProperty(activeProp)
            const readingData = await getPropertyReadings(activeProp.id, 500)
            setReadings(readingData)
        } catch (err) {
            setLoadError(errorMessage(err))
        } finally {
            setIsLoading(false)
        }
    }, [])

    // Busca as leituras do primeiro imóvel do morador quando a tela abre.
    useEffect(() => {
        loadData()
    }, [loadData])

    // A tabela mostra a leitura mais recente primeiro.
    const sortedReadings = useMemo(
        () => [...readings].sort((a, b) => b.measured_at.localeCompare(a.measured_at)),
        [readings],
    )

    const totalConsumption = sortedReadings.reduce(
        (sum, reading) => sum + Number(reading.consumption),
        0,
    )

    const lastReading = sortedReadings[0]?.measured_at ?? null

    return (
        <div className="resident-history">
            <header className="resident-history__heading">
                <div>
                    <span className="resident-history__eyebrow">ÁREA DO MORADOR / HISTÓRICO</span>
                    <h1>Histórico de consumo</h1>
                    <p>
                        {property
                            ? `Consulte as leituras e o consumo registrado em ${property.name}.`
                            : 'Consulte as leituras e o consumo registrado na sua unidade.'}
                    </p>
                </div>
            </header>

            {isLoading ? (
                <div className="state-card state-card--loading">
                    <p>Carregando histórico...</p>
                </div>
            ) : loadError ? (
                <div className="state-card state-card--error">
                    <p role="alert">{loadError}</p>
                    <button className="retry-button" type="button" onClick={() => loadData()}>
                        Tentar novamente
                    </button>
                </div>
            ) : !property ? (
                <div className="state-card state-card--empty">
                    <p>Nenhum imóvel vinculado à sua conta.</p>
                </div>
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
        </div>
    )
}

export default ResidentHistoryPage
