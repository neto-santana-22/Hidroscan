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
    count: number
    next: string | null
    previous: string | null
    results: T[]
}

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

export interface Alert {
    id: number
    property: number
    device: number
    rule_code: string
    title: string
    description: string
    severity: 'low' | 'medium' | 'high' | 'critical'
    status: 'open' | 'acknowledged' | 'resolved'
    first_detected_at: string
    last_detected_at: string
    occurrences_count: number
    acknowledged_at: string | null
    acknowledged_by: number | null
}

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
