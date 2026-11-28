<<<<<<< HEAD
import { useEffect, useMemo, useState, useCallback } from 'react'
import { commandValve, getDevices } from '../api/operations'
import type { Device } from '../api/types'
import './TechnicianEquipmentPage.css'

type EquipmentFilter = 'Todos' | 'Operacional' | 'Offline'

function formatDate(isoString: string | null): string {
    if (!isoString) return 'Sem registro'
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

import { apiFetch } from '../api/client'
import { formatDateTime, type Paginated } from '../api/types'

import './TechnicianEquipmentPage.css'

// Formato do dispositivo que a API devolve em /api/dispositivos/.
interface Device {
    id: number
    property: number
    name: string
    serial_number: string
    valve_state: 'open' | 'closed' | 'unknown'
    last_reading_at: string | null
    active: boolean
}

// Rótulos da válvula em português.
const valveLabel: Record<Device['valve_state'], string> = {
    open: 'Aberta',
    closed: 'Fechada',
    unknown: 'Desconhecida',
}

// O backend não tem "Atenção"; o status é derivado de dispositivo ativo ou não.
type StatusFilter = 'Todos' | 'Operacional' | 'Offline'

function deviceStatus(device: Device): 'Operacional' | 'Offline' {
    return device.active ? 'Operacional' : 'Offline'
}

function errorMessage(err: unknown) {
    return err instanceof Error ? err.message : 'Erro inesperado.'
>>>>>>> integracao-frontend-backend
}

function TechnicianEquipmentPage() {
    const [devices, setDevices] = useState<Device[]>([])
<<<<<<< HEAD
    const [filter, setFilter] = useState<EquipmentFilter>('Todos')
=======
    const [isLoading, setIsLoading] = useState(true)
    const [loadError, setLoadError] = useState('')
    const [filter, setFilter] = useState<StatusFilter>('Todos')
>>>>>>> integracao-frontend-backend
    const [search, setSearch] = useState('')
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [valveActionId, setValveActionId] = useState<number | null>(null)

<<<<<<< HEAD
    const loadDevices = useCallback(async () => {
        setIsLoading(true)
        setError(null)
        try {
            const data = await getDevices()
            setDevices(data)
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erro ao consultar dispositivos.')
        } finally {
            setIsLoading(false)
        }
    }, [])

    useEffect(() => {
        loadDevices()
    }, [loadDevices])

    async function handleCommandValve(device: Device, targetAction: 'open' | 'close') {
        const actionLabel = targetAction === 'open' ? 'abrir' : 'fechar'
        const reason = window.prompt(
            `Confirmação: Deseja realmente ${actionLabel} a válvula do dispositivo "${device.name}"?\n\nInforme o motivo operacional do comando:`,
            'Manutenção técnica operacional'
        )

        if (!reason || !reason.trim()) {
            return
        }

        setValveActionId(device.id)
        try {
            const res = await commandValve(device.id, targetAction, reason.trim())
            setDevices((current) =>
                current.map((d) =>
                    d.id === device.id ? { ...d, valve_state: res.valve_state as 'open' | 'closed' | 'unknown' } : d
                )
            )
            alert(`Comando de válvula registrado com sucesso. Novo estado: ${res.valve_state}.`)
        } catch (err) {
            alert(err instanceof Error ? err.message : 'Falha ao enviar comando de válvula.')
        } finally {
            setValveActionId(null)
        }
    }

    const filteredDevices = useMemo(() => {
        const normalizedSearch = search.trim().toLowerCase()

        return devices.filter((device) => {
            const statusLabel = device.active ? 'Operacional' : 'Offline'
            const matchesStatus = filter === 'Todos' || statusLabel === filter

            const matchesSearch = [
                String(device.id),
                device.name,
                device.serial_number,
            ].some((value) => value.toLowerCase().includes(normalizedSearch))
=======
    // Carrega os dispositivos dos imóveis que o técnico pode ver.
    useEffect(() => {
        apiFetch<Paginated<Device>>('/api/dispositivos/')
            .then((data) => setDevices(data.results))
            .catch((err) => setLoadError(errorMessage(err)))
            .finally(() => setIsLoading(false))
    }, [])

    // Aplica o filtro de status e a busca por nome ou número de série.
    const filteredDevices = useMemo(() => {
        const term = search.trim().toLowerCase()
>>>>>>> integracao-frontend-backend

        return devices.filter((device) => {
            const matchesStatus = filter === 'Todos' || deviceStatus(device) === filter
            const matchesSearch = [device.name, device.serial_number].some((value) =>
                value.toLowerCase().includes(term),
            )
            return matchesStatus && matchesSearch
        })
    }, [devices, filter, search])

    // Números dos cards de resumo.
    const counts = {
        total: devices.length,
<<<<<<< HEAD
        operational: devices.filter((item) => item.active).length,
        offline: devices.filter((item) => !item.active).length,
    }

    if (isLoading) {
        return (
            <section className="technician-equipment">
                <header className="technician-heading">
                    <div>
                        <span className="technician-eyebrow">ÁREA TÉCNICA</span>
                        <h1>Equipamentos</h1>
                    </div>
                </header>
                <div className="state-card state-card--loading">
                    <p>Consultando equipamentos e hidrômetros instalados...</p>
                </div>
            </section>
        )
    }

    if (error) {
        return (
            <section className="technician-equipment">
                <header className="technician-heading">
                    <div>
                        <span className="technician-eyebrow">ÁREA TÉCNICA</span>
                        <h1>Equipamentos</h1>
                    </div>
                </header>
                <div className="state-card state-card--error">
                    <p>{error}</p>
                    <button className="retry-button" type="button" onClick={() => loadDevices()}>
                        Tentar novamente
                    </button>
                </div>
            </section>
        )
=======
        operational: devices.filter((device) => deviceStatus(device) === 'Operacional').length,
        offline: devices.filter((device) => deviceStatus(device) === 'Offline').length,
>>>>>>> integracao-frontend-backend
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
<<<<<<< HEAD
                    <span>Inativos / Offline</span>
=======
                    <span>Offline</span>
>>>>>>> integracao-frontend-backend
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

            <div className="technician-equipment-list">
<<<<<<< HEAD
                {filteredDevices.length === 0 ? (
                    <div className="technician-empty">
                        Nenhum equipamento cadastrado no escopo.
                    </div>
                ) : (
                    filteredDevices.map((device) => {
                        const isOperating = valveActionId === device.id
                        const valveLabel =
                            device.valve_state === 'open'
                                ? 'Aberta'
                                : device.valve_state === 'closed'
                                    ? 'Fechada'
                                    : 'Desconhecido'

                        return (
                            <article
                                className="technician-equipment-card"
                                key={device.id}
                            >
                                <div className="technician-equipment-card__header">
                                    <div>
                                        <span className="technician-order-id">
                                            #{device.id} · Série: {device.serial_number}
                                        </span>
                                        <h2>{device.name}</h2>
                                        <p>Hidrômetro de Telemetria</p>
                                    </div>

                                    <span
                                        className={`technician-equipment-status technician-equipment-status--${device.active ? 'operacional' : 'offline'}`}
                                    >
                                        {device.active ? 'Operacional' : 'Offline'}
=======
                {isLoading ? (
                    <div className="technician-empty">Carregando equipamentos...</div>
                ) : loadError ? (
                    <div className="technician-empty" role="alert">{loadError}</div>
                ) : filteredDevices.length === 0 ? (
                    <div className="technician-empty">Nenhum equipamento encontrado.</div>
                ) : (
                    filteredDevices.map((device) => {
                        const status = deviceStatus(device)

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
>>>>>>> integracao-frontend-backend
                                    </span>
                                </div>

                                <div className="technician-equipment-details">
                                    <div>
<<<<<<< HEAD
                                        <span>Estado da válvula</span>
                                        <strong>{valveLabel}</strong>
                                    </div>
                                    <div>
                                        <span>Imóvel vinculado</span>
                                        <strong>ID #{device.property}</strong>
                                    </div>
                                    <div>
                                        <span>Última telemetria</span>
                                        <strong>{formatDate(device.last_reading_at)}</strong>
                                    </div>
                                </div>

                                <div style={{ marginTop: '16px', display: 'flex', gap: '8px' }}>
                                    <button
                                        type="button"
                                        disabled={isOperating || !device.active || device.valve_state === 'open'}
                                        onClick={() => handleCommandValve(device, 'open')}
                                        style={{
                                            padding: '6px 12px',
                                            fontSize: '12px',
                                            borderRadius: '4px',
                                            background: 'var(--color-success)',
                                            color: '#fff',
                                            border: 'none',
                                            cursor: 'pointer',
                                            opacity: isOperating || !device.active || device.valve_state === 'open' ? 0.5 : 1,
                                        }}
                                    >
                                        {isOperating ? 'Enviando...' : 'Abrir válvula'}
                                    </button>

                                    <button
                                        type="button"
                                        disabled={isOperating || !device.active || device.valve_state === 'closed'}
                                        onClick={() => handleCommandValve(device, 'close')}
                                        style={{
                                            padding: '6px 12px',
                                            fontSize: '12px',
                                            borderRadius: '4px',
                                            background: 'var(--color-danger)',
                                            color: '#fff',
                                            border: 'none',
                                            cursor: 'pointer',
                                            opacity: isOperating || !device.active || device.valve_state === 'closed' ? 0.5 : 1,
                                        }}
                                    >
                                        {isOperating ? 'Enviando...' : 'Fechar válvula'}
                                    </button>
                                </div>
=======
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
>>>>>>> integracao-frontend-backend
                            </article>
                        )
                    })
                )}
            </div>
        </section>
    )
}

export default TechnicianEquipmentPage