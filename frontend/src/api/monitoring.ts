import { apiFetch } from './client'
import type { DashboardMetrics, PaginatedResponse, Property, Reading } from './types'

export const DASHBOARD_POLL_INTERVAL = 30_000

export async function getDashboard(): Promise<DashboardMetrics> {
    return await apiFetch<DashboardMetrics>('/api/dashboard/')
}

export async function getProperties(): Promise<Property[]> {
    const response = await apiFetch<PaginatedResponse<Property> | Property[]>('/api/imoveis/')
    if (Array.isArray(response)) {
        return response
    }
    return response.results || []
}

export async function getPropertyReadings(propertyId: number, limit = 100): Promise<Reading[]> {
    return await apiFetch<Reading[]>(`/api/imoveis/${propertyId}/leituras/?limite=${limit}`)
}

export async function getPropertyConsumption(
    propertyId: number,
    inicio?: string,
    fim?: string
): Promise<{ property: number; consumption: number; unit: string }> {
    const params = new URLSearchParams()
    if (inicio) params.set('inicio', inicio)
    if (fim) params.set('fim', fim)
    const queryString = params.toString() ? `?${params.toString()}` : ''
    return await apiFetch<{ property: number; consumption: number; unit: string }>(
        `/api/imoveis/${propertyId}/consumo/${queryString}`
    )
}
