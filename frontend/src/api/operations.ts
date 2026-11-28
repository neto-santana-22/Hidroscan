import { apiFetch } from './client'
import type {
    Alert,
    Device,
    Occurrence,
    PaginatedResponse,
    Property,
    ResidentRequest,
    ResidentRequestCategory,
    ResidentRequestStatus,
    WorkOrder,
    WorkOrderStatus,
} from './types'

async function getAllPages<T>(endpoint: string): Promise<T[]> {
    const items: T[] = []
    let page: string | null = endpoint

    while (page) {
        const response: PaginatedResponse<T> | T[] = await apiFetch(page)
        if (Array.isArray(response)) {
            return items.concat(response)
        }

        items.push(...response.results)
        page = null
        if (response.next) {
            // O DRF pode devolver o endereço do Django quando o acesso usa o proxy do Vite.
            const nextPage = new URL(response.next, window.location.origin)
            page = `${nextPage.pathname}${nextPage.search}`
        }
    }

    return items
}

export function getAlerts(status?: string): Promise<Alert[]> {
    const query = status ? `?status=${encodeURIComponent(status)}` : ''
    return getAllPages<Alert>(`/api/alertas/${query}`)
}

export function listAlerts() {
    return apiFetch<PaginatedResponse<Alert>>('/api/alertas/')
}

export async function acknowledgeAlert(alertId: number): Promise<Alert> {
    return await apiFetch<Alert>(`/api/alertas/${alertId}/reconhecer/`, {
        method: 'POST',
    })
}

export async function resolveAlert(alertId: number): Promise<Alert> {
    return await apiFetch<Alert>(`/api/alertas/${alertId}/resolver/`, {
        method: 'POST',
    })
}

export function getWorkOrders(): Promise<WorkOrder[]> {
    return getAllPages<WorkOrder>('/api/ordens-servico/')
}

export function listWorkOrders() {
    return apiFetch<PaginatedResponse<WorkOrder>>('/api/ordens-servico/')
}

export async function updateWorkOrderStatus(orderId: number, status: string): Promise<WorkOrder> {
    return await apiFetch<WorkOrder>(`/api/ordens-servico/${orderId}/status/`, {
        method: 'POST',
        body: JSON.stringify({ status }),
    })
}

export function changeWorkOrderStatus(id: number, status: WorkOrderStatus) {
    return apiFetch<WorkOrder>(`/api/ordens-servico/${id}/status/`, {
        method: 'POST',
        body: JSON.stringify({ status }),
    })
}

export async function getOccurrences(): Promise<Occurrence[]> {
    const response = await apiFetch<PaginatedResponse<Occurrence> | Occurrence[]>('/api/ocorrencias/')
    if (Array.isArray(response)) return response
    return response.results || []
}

export function getResidentRequests(): Promise<ResidentRequest[]> {
    return getAllPages<ResidentRequest>('/api/solicitacoes/')
}

export function listResidentRequests() {
    return apiFetch<PaginatedResponse<ResidentRequest> | ResidentRequest[]>('/api/solicitacoes/')
}

export async function createResidentRequest(data: {
    property: number
    category?: ResidentRequestCategory
    title?: string
    description: string
}): Promise<ResidentRequest> {
    return await apiFetch<ResidentRequest>('/api/solicitacoes/', {
        method: 'POST',
        body: JSON.stringify(data),
    })
}

export async function updateResidentRequestStatus(
    requestId: number,
    status: ResidentRequestStatus,
    resolution?: string
): Promise<ResidentRequest> {
    return await apiFetch<ResidentRequest>(`/api/solicitacoes/${requestId}/status/`, {
        method: 'POST',
        body: JSON.stringify({ status, resolution }),
    })
}

export function listProperties() {
    return apiFetch<PaginatedResponse<Property>>('/api/imoveis/')
}

export function getDevices(): Promise<Device[]> {
    return getAllPages<Device>('/api/dispositivos/')
}

export function getDeviceValve(deviceId: number) {
    return apiFetch<{ device: number; state: Device['valve_state'] }>(`/api/dispositivos/${deviceId}/valvula/`)
}

interface ValveCommandResult {
    command: {
        id: number
        device: number
        requested_by: number
        action: 'open' | 'close'
        reason: string
        status: 'applied' | 'rejected'
        requested_at: string
    }
    state: Device['valve_state']
}

export function commandValve(deviceId: number, action: ValveCommandResult['command']['action'], reason: string) {
    return apiFetch<ValveCommandResult>(`/api/dispositivos/${deviceId}/valvula/`, {
        method: 'POST',
        body: JSON.stringify({ action, reason }),
    })
}
