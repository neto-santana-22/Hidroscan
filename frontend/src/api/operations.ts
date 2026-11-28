import { apiFetch } from './client'
<<<<<<< HEAD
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
=======
import type {
    Alert,
    Paginated,
    Property,
    ResidentRequest,
    ResidentRequestCategory,
    WorkOrder,
    WorkOrderStatus,
} from './types'

// Lista os alertas que o técnico pode ver (a API já filtra pelo escopo da região).
export function listAlerts() {
    return apiFetch<Paginated<Alert>>('/api/alertas/')
}

// Marca um alerta como reconhecido pelo técnico.
export function acknowledgeAlert(id: number) {
    return apiFetch<Alert>(`/api/alertas/${id}/reconhecer/`, { method: 'POST' })
}

// Lista as ordens de serviço. Para o técnico, a API devolve só as atribuídas a ele.
export function listWorkOrders() {
    return apiFetch<Paginated<WorkOrder>>('/api/ordens-servico/')
}

// Troca o status de uma ordem (ex.: de 'pending' para 'in_progress').
export function changeWorkOrderStatus(id: number, status: WorkOrderStatus) {
    return apiFetch<WorkOrder>(`/api/ordens-servico/${id}/status/`, {
        method: 'POST',
        body: { status },
    })
}

// Lista as solicitações do morador logado.
export function listResidentRequests() {
    return apiFetch<Paginated<ResidentRequest>>('/api/solicitacoes/')
}

// Cria uma nova solicitação para um dos imóveis do morador.
export function createResidentRequest(payload: {
    property: number
    category: ResidentRequestCategory
    description: string
}) {
    return apiFetch<ResidentRequest>('/api/solicitacoes/', { method: 'POST', body: payload })
}

// Lista os imóveis do morador, para ele escolher onde abrir a solicitação.
export function listProperties() {
    return apiFetch<Paginated<Property>>('/api/imoveis/')
}
>>>>>>> integracao-frontend-backend
