import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'

import { commandValve, getDevices } from '../api/operations'
import { formatDateTime, type Device } from '../api/types'
import PaginatedList from '../components/PaginatedList'
import './TechnicianEquipmentPage.css'

// Rótulos da válvula em português.
const valveLabel: Record<Device['valve_state'], string> = {
    open: 'Aberta',
    closed: 'Fechada',
    unknown: 'Desconhecida',
}

// O backend não tem "Atenção"; o status é derivado de dispositivo ativo ou não.
type StatusFilter = 'Todos' | 'Operacional' | 'Offline'
type ValveAction = 'open' | 'close'

function deviceStatus(device: Device): 'Operacional' | 'Offline' {
    return device.active ? 'Operacional' : 'Offline'
}

function errorMessage(err: unknown) {
    return err instanceof Error ? err.message : 'Erro inesperado.'
}

function TechnicianEquipmentPage() {
    const [devices, setDevices] = useState<Device[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [loadError, setLoadError] = useState('')
    const [actionError, setActionError] = useState('')
    const [actionFeedback, setActionFeedback] = useState('')
    const [filter, setFilter] = useState<StatusFilter>('Todos')
    const [search, setSearch] = useState('')
    const [valveActionId, setValveActionId] = useState<number | null>(null)
    const [pendingCommand, setPendingCommand] = useState<{ deviceId: number; action: ValveAction } | null>(null)
    const [reason, setReason] = useState('')

    const loadDevices = useCallback(async () => {
        setIsLoading(true)
        setLoadError('')
        try {
            const data = await getDevices()
            setDevices(data)
        } catch (err) {
            setLoadError(errorMessage(err))
        } finally {
            setIsLoading(false)
        }
    }, [])

    // Carrega os dispositivos dos imóveis que o técnico pode ver.
    useEffect(() => {
        loadDevices()
    }, [loadDevices])

    function prepareValveCommand(deviceId: number, action: ValveAction) {
        setPendingCommand({ deviceId, action })
        setReason('')
        setActionError('')
        setActionFeedback('')
    }

    async function handleCommandValve(event: FormEvent<HTMLFormElement>, device: Device, action: ValveAction) {
        event.preventDefault()
        if (valveActionId !== null || !reason.trim()) return

        setActionError('')
        setActionFeedback('')
        setValveActionId(device.id)
        try {
            const { state: nextState } = await commandValve(device.id, action, reason.trim())
            setDevices((current) =>
                current.map((d) => (d.id === device.id ? { ...d, valve_state: nextState } : d)),
            )
            setActionFeedback(
                `Comando de válvula registrado para ${device.name}. Novo estado: ${valveLabel[nextState]}.`,
            )
            setPendingCommand(null)
        } catch (err) {
            setActionError(errorMessage(err))
        } finally {
            setValveActionId(null)
        }
    }

    // Aplica o filtro de status e a busca por nome ou número de série.
    const filteredDevices = useMemo(() => {
        const term = search.trim().toLowerCase()

        return devices.filter((device) => {
            const matchesStatus = filter === 'Todos' || deviceStatus(device) === filter
            const matchesSearch = [String(device.id), device.name, device.serial_number].some((value) =>
                value.toLowerCase().includes(term),
            )
            return matchesStatus && matchesSearch
        })
    }, [devices, filter, search])

    // Números dos cards de resumo.
    const counts = {
        total: devices.length,
        operational: devices.filter((device) => deviceStatus(device) === 'Operacional').length,
        offline: devices.filter((device) => deviceStatus(device) === 'Offline').length,
    }

    return (
        <section className="technician-equipment">
            <header className="technician-heading">
                <div>
                    <span className="technician-eyebrow">ÁREA TÉCNICA</span>
                    <h1>Equipamentos</h1>
                    <p>Consulte os dispositivos, hidrômetros e comande o bloqueio/liberação de válvulas.</p>
                </div>
            </header>

            <div className="technician-equipment-summary">
                <article>
                    <span>Total de dispositivos</span>
                    <strong>{counts.total}</strong>
                </article>
                <article>
                    <span>Ativos / Operacionais</span>
                    <strong>{counts.operational}</strong>
                </article>
                <article>
                    <span>Offline</span>
                    <strong>{counts.offline}</strong>
                </article>
            </div>

            <div className="technician-equipment-toolbar">
                <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Buscar por nome ou número de série..."
                    aria-label="Buscar equipamentos"
                />

                <select
                    value={filter}
                    onChange={(event) => setFilter(event.target.value as StatusFilter)}
                    aria-label="Filtrar equipamentos por status"
                >
                    <option value="Todos">Todos os status</option>
                    <option value="Operacional">Operacional</option>
                    <option value="Offline">Offline</option>
                </select>
            </div>

            {actionError && (
                <p role="alert" style={{ color: 'var(--color-danger)', marginBottom: '12px' }}>
                    {actionError}
                </p>
            )}

            {actionFeedback && (
                <p role="status" style={{ color: 'var(--color-success)', marginBottom: '12px' }}>
                    {actionFeedback}
                </p>
            )}

            <div className="technician-equipment-list">
                {isLoading ? (
                    <div className="technician-empty">Carregando equipamentos...</div>
                ) : loadError ? (
                    <div className="technician-empty" role="alert">
                        <p>{loadError}</p>
                        <button className="retry-button" type="button" onClick={() => loadDevices()}>
                            Tentar novamente
                        </button>
                    </div>
                ) : filteredDevices.length === 0 ? (
                    <div className="technician-empty">Nenhum equipamento encontrado.</div>
                ) : (
                    <PaginatedList items={filteredDevices} key={JSON.stringify([filter, search])}>
                        {(visibleItems) => visibleItems.map((device) => {
                            const status = deviceStatus(device)
                            const isOperating = valveActionId === device.id
                            const action = pendingCommand?.deviceId === device.id ? pendingCommand.action : null
                            const actionDisabled = valveActionId !== null || !device.active

                            return (
                                <article className="technician-equipment-card" key={device.id}>
                                    <div className="technician-equipment-card__header">
                                        <div>
                                            <span className="technician-order-id">{device.serial_number}</span>
                                            <h2>{device.name}</h2>
                                        </div>

                                        <span
                                            className={`technician-equipment-status technician-equipment-status--${status.toLowerCase()}`}
                                        >
                                            {status}
                                        </span>
                                    </div>

                                    <div className="technician-equipment-details">
                                        <div>
                                            <span>Imóvel</span>
                                            <strong>#{device.property}</strong>
                                        </div>
                                        <div>
                                            <span>Válvula</span>
                                            <strong>{valveLabel[device.valve_state]}</strong>
                                        </div>
                                        <div>
                                            <span>Última comunicação</span>
                                            <strong>{formatDateTime(device.last_reading_at)}</strong>
                                        </div>
                                    </div>

                                    <div style={{ marginTop: '16px', display: 'flex', gap: '8px' }}>
                                        <button
                                            type="button"
                                            disabled={actionDisabled || device.valve_state === 'open'}
                                            onClick={() => prepareValveCommand(device.id, 'open')}
                                            style={{
                                                padding: '6px 12px',
                                                fontSize: '12px',
                                                borderRadius: '4px',
                                                background: 'var(--color-success)',
                                                color: '#fff',
                                                border: 'none',
                                                cursor: 'pointer',
                                                opacity: actionDisabled || device.valve_state === 'open' ? 0.5 : 1,
                                            }}
                                        >
                                            {isOperating ? 'Enviando...' : 'Abrir válvula'}
                                        </button>

                                        <button
                                            type="button"
                                            disabled={actionDisabled || device.valve_state === 'closed'}
                                            onClick={() => prepareValveCommand(device.id, 'close')}
                                            style={{
                                                padding: '6px 12px',
                                                fontSize: '12px',
                                                borderRadius: '4px',
                                                background: 'var(--color-danger)',
                                                color: '#fff',
                                                border: 'none',
                                                cursor: 'pointer',
                                                opacity: actionDisabled || device.valve_state === 'closed' ? 0.5 : 1,
                                            }}
                                        >
                                            {isOperating ? 'Enviando...' : 'Fechar válvula'}
                                        </button>
                                    </div>
                                    {action && (
                                        <form className="valve-confirmation" onSubmit={(event) => handleCommandValve(event, device, action)}>
                                            <label htmlFor={`valve-reason-${device.id}`}>
                                                Motivo para {action === 'open' ? 'abrir' : 'fechar'} a válvula de {device.name}
                                            </label>
                                            <textarea
                                                id={`valve-reason-${device.id}`}
                                                maxLength={1000}
                                                value={reason}
                                                onChange={(event) => setReason(event.target.value)}
                                                disabled={isOperating}
                                                required
                                            />
                                            <div className="valve-confirmation__actions">
                                                <button className="retry-button" type="button" onClick={() => setPendingCommand(null)} disabled={isOperating}>
                                                    Cancelar
                                                </button>
                                                <button className="retry-button" type="submit" disabled={isOperating || !reason.trim()}>
                                                    Confirmar comando
                                                </button>
                                            </div>
                                        </form>
                                    )}
                                </article>
                            )
                        })}
                    </PaginatedList>
                )}
            </div>
        </section>
    )
}

export default TechnicianEquipmentPage
