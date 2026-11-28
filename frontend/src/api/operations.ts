import { apiFetch } from './client'
import type { Alert, Device, Occurrence, PaginatedResponse, ResidentRequest, WorkOrder } from './types'

export async function getAlerts(status?: string): Promise<Alert[]> {
    const query = status ? `?status=${encodeURIComponent(status)}` : ''
    const response = await apiFetch<PaginatedResponse<Alert> | Alert[]>(`/api/alertas/${query}`)
    if (Array.isArray(response)) return response
    return response.results || []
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

export async function getWorkOrders(): Promise<WorkOrder[]> {
    const response = await apiFetch<PaginatedResponse<WorkOrder> | WorkOrder[]>('/api/ordens-servico/')
    if (Array.isArray(response)) return response
    return response.results || []
}

export async function updateWorkOrderStatus(orderId: number, status: string): Promise<WorkOrder> {
    return await apiFetch<WorkOrder>(`/api/ordens-servico/${orderId}/status/`, {
        method: 'POST',
        body: JSON.stringify({ status }),
    })
}

export async function getOccurrences(): Promise<Occurrence[]> {
    const response = await apiFetch<PaginatedResponse<Occurrence> | Occurrence[]>('/api/ocorrencias/')
    if (Array.isArray(response)) return response
    return response.results || []
}

export async function getResidentRequests(): Promise<ResidentRequest[]> {
    const response = await apiFetch<PaginatedResponse<ResidentRequest> | ResidentRequest[]>('/api/solicitacoes/')
    if (Array.isArray(response)) return response
    return response.results || []
}

export async function createResidentRequest(data: {
    property: number
    title: string
    description: string
}): Promise<ResidentRequest> {
    return await apiFetch<ResidentRequest>('/api/solicitacoes/', {
        method: 'POST',
        body: JSON.stringify(data),
    })
}

export async function updateResidentRequestStatus(
    requestId: number,
    status: string,
    resolution?: string
): Promise<ResidentRequest> {
    return await apiFetch<ResidentRequest>(`/api/solicitacoes/${requestId}/status/`, {
        method: 'POST',
        body: JSON.stringify({ status, resolution }),
    })
}

export async function getDevices(): Promise<Device[]> {
    const response = await apiFetch<PaginatedResponse<Device> | Device[]>('/api/dispositivos/')
    if (Array.isArray(response)) return response
    return response.results || []
}

export async function getDeviceValve(deviceId: number): Promise<{ device: number; valve_state: string; last_command_at?: string }> {
    return await apiFetch<{ device: number; valve_state: string; last_command_at?: string }>(
        `/api/dispositivos/${deviceId}/valvula/`
    )
}

export async function commandValve(
    deviceId: number,
    action: 'open' | 'close',
    reason: string
): Promise<{ device: number; valve_state: string }> {
    return await apiFetch<{ device: number; valve_state: string }>(
        `/api/dispositivos/${deviceId}/valvula/`,
        {
            method: 'POST',
            body: JSON.stringify({ action, reason }),
        }
    )
}
