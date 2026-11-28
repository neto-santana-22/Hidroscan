import { apiFetch, ensureCsrf } from './client'
import type { ApiUser } from './types'
import type { LoginCredentials } from '../types/auth'

export async function getCsrfToken(): Promise<string> {
    return await ensureCsrf()
}

export async function login(credentials: LoginCredentials): Promise<ApiUser> {
    await ensureCsrf()
    return await apiFetch<ApiUser>('/api/auth/login/', {
        method: 'POST',
        body: JSON.stringify({
            email: credentials.email.trim().toLowerCase(),
            password: credentials.password,
        }),
    })
}

export async function logout(): Promise<void> {
    await apiFetch<void>('/api/auth/logout/', {
        method: 'POST',
    })
}

export async function getMe(): Promise<ApiUser> {
    return await apiFetch<ApiUser>('/api/auth/me/')
}
