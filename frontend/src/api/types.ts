<<<<<<< HEAD
import type { UserRole } from '../types/auth'

export interface ApiUser {
    id: number
    email: string
    name: string
    role: UserRole
    todas_regioes: boolean
    email_verificado: boolean
}

export interface PaginatedResponse<T> {
=======
// Formatos de dados que a API Django devolve.
// Os nomes dos campos são os mesmos do backend (em inglês), e os rótulos
// exibidos ao usuário ficam em português, mais abaixo neste arquivo.

// Resposta paginada do Django REST Framework (listas).
// "results" é a lista de itens da página atual; "count" é o total de registros.
export interface Paginated<T> {
>>>>>>> integracao-frontend-backend
    count: number
    next: string | null
    previous: string | null
    results: T[]
}

<<<<<<< HEAD
export interface Property {
    id: number
    name: string
    address: string
    owner: number
    owner_name?: string
    region: number
    region_name?: string
    active: boolean
}

export interface Device {
    id: number
    property: number
    property_name?: string
    name: string
    serial_number: string
    active: boolean
    valve_state: 'open' | 'closed' | 'unknown'
    last_reading_at: string | null
}

export interface Reading {
    id: number
    device: number
    external_id?: string
    measured_at: string
    volume: string | number
    consumption: string | number
    received_at?: string
}

export interface DashboardMetrics {
    properties: number
    devices: number
    consumption_today: number
    last_reading_at: string | null
}

=======
// Prioridade e severidade usam os mesmos valores no backend.
export type Priority = 'low' | 'medium' | 'high' | 'critical'

// Status possíveis de uma ordem de serviço (WorkOrder.Status no backend).
export type WorkOrderStatus = 'pending' | 'in_progress' | 'completed' | 'canceled'

// Uma ordem de serviço atribuída a um técnico.
export interface WorkOrder {
    id: number
    occurrence: number            // id da ocorrência que originou a ordem
    assigned_to: number | null    // id do técnico responsável
    title: string
    description: string
    priority: Priority
    status: WorkOrderStatus
    due_at: string | null         // prazo em ISO (UTC); null se não houver
    created_by: number
    created_at: string
    updated_at: string
}

// Status de um alerta: aberto, reconhecido pelo técnico ou resolvido.
export type AlertStatus = 'open' | 'acknowledged' | 'resolved'

// Um alerta gerado pelo motor de regras a partir das leituras.
>>>>>>> integracao-frontend-backend
export interface Alert {
    id: number
    property: number
    device: number
<<<<<<< HEAD
    rule_code: string
    title: string
    description: string
    severity: 'low' | 'medium' | 'high' | 'critical'
    status: 'open' | 'acknowledged' | 'resolved'
    first_detected_at: string
    last_detected_at: string
    occurrences_count: number
=======
    rule_code: string             // código interno da regra que disparou
    title: string
    description: string
    severity: Priority            // reaproveita a mesma escala de prioridade
    status: AlertStatus
    first_detected_at: string
    last_detected_at: string
    occurrences_count: number     // quantas vezes a regra disparou desde o primeiro alerta
>>>>>>> integracao-frontend-backend
    acknowledged_at: string | null
    acknowledged_by: number | null
}

<<<<<<< HEAD
export interface Occurrence {
    id: number
    property: number
    title: string
    description: string
    status: 'open' | 'in_progress' | 'resolved'
    created_at: string
    resolved_at: string | null
}

export interface WorkOrder {
    id: number
    occurrence: number
    title: string
    description: string
    status: 'pending' | 'in_progress' | 'completed' | 'canceled'
    technician: number | null
    technician_name?: string
    created_at: string
    completed_at: string | null
}

export interface ResidentRequest {
    id: number
    property: number
    title: string
    description: string
    status: 'open' | 'under_review' | 'completed' | 'canceled'
    resolution?: string
    created_at: string
}
=======
// Categorias de solicitação que o morador pode abrir.
export type ResidentRequestCategory = 'leak' | 'meter' | 'billing' | 'other'

// Situação de uma solicitação do morador.
export type ResidentRequestStatus = 'open' | 'under_review' | 'completed' | 'canceled'

// Solicitação aberta pelo morador para um dos seus imóveis.
export interface ResidentRequest {
    id: number
    property: number
    requester: number
    category: ResidentRequestCategory
    description: string
    status: ResidentRequestStatus
    resolution: string            // parecer final; vazio enquanto não concluída
    created_at: string
    updated_at: string
}

// Imóvel cadastrado (o morador vê só os imóveis dos quais é proprietário).
export interface Property {
    id: number
    name: string
    address: string
    region: number
    owner: number
    active: boolean
}

// Rótulos em português para exibir na tela.
// Ex.: priorityLabel['high'] === 'Alta'. Usar estes objetos evita espalhar
// textos traduzidos pelos componentes.

export const priorityLabel: Record<Priority, string> = {
    low: 'Baixa',
    medium: 'Média',
    high: 'Alta',
    critical: 'Crítica',
}

export const workOrderStatusLabel: Record<WorkOrderStatus, string> = {
    pending: 'Pendente',
    in_progress: 'Em andamento',
    completed: 'Concluída',
    canceled: 'Cancelada',
}

export const alertStatusLabel: Record<AlertStatus, string> = {
    open: 'Aberto',
    acknowledged: 'Reconhecido',
    resolved: 'Resolvido',
}

export const residentRequestCategoryLabel: Record<ResidentRequestCategory, string> = {
    leak: 'Vazamento',
    meter: 'Hidrômetro',
    billing: 'Consumo/faturamento',
    other: 'Outro',
}

export const residentRequestStatusLabel: Record<ResidentRequestStatus, string> = {
    open: 'Aberta',
    under_review: 'Em análise',
    completed: 'Concluída',
    canceled: 'Cancelada',
}

// Converte a data da API (UTC) para texto no fuso de Recife, no formato brasileiro.
// Se não houver data (null), mostra um traço.
export function formatDateTime(value: string | null): string {
    if (!value) return '—'
    return new Date(value).toLocaleString('pt-BR', {
        timeZone: 'America/Recife',
        dateStyle: 'short',
        timeStyle: 'short',
    })
}
>>>>>>> integracao-frontend-backend
