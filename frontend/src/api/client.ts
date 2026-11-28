<<<<<<< HEAD
export class ApiClientError extends Error {
    status: number
    data?: unknown

    constructor(message: string, status: number, data?: unknown) {
        super(message)
        this.name = 'ApiClientError'
        this.status = status
        this.data = data
    }
}

export function getCookie(name: string): string | null {
    if (typeof document === 'undefined') return null
    const match = document.cookie.match(new RegExp('(^|;\\s*)(' + name + ')=([^;]*)'))
    return match ? decodeURIComponent(match[3]) : null
}

export async function ensureCsrf(): Promise<string> {
    let token = getCookie('csrftoken')
    if (!token) {
        await fetch('/api/auth/csrf/', {
            method: 'GET',
            credentials: 'include',
        })
        token = getCookie('csrftoken')
    }
    return token || ''
}

export async function apiFetch<T>(
    endpoint: string,
    options: RequestInit = {}
): Promise<T> {
    const method = (options.method || 'GET').toUpperCase()
    const headers = new Headers(options.headers || {})

    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
        const csrfToken = await ensureCsrf()
        if (csrfToken) {
            headers.set('X-CSRFToken', csrfToken)
        }
    }

    if (options.body && !(options.body instanceof FormData) && !(options.body instanceof Blob)) {
        if (!headers.has('Content-Type')) {
            headers.set('Content-Type', 'application/json')
        }
    }

    const response = await fetch(endpoint, {
        ...options,
        method,
        headers,
        credentials: 'include',
    })

    if (!response.ok) {
        let errorMessage = `Erro na requisição (${response.status})`
        let errorData: unknown = null

        try {
            const json = await response.json()
            errorData = json
            if (json && typeof json === 'object') {
                if ('detail' in json && typeof (json as { detail: unknown }).detail === 'string') {
                    errorMessage = (json as { detail: string }).detail
                } else {
                    const messages = Object.entries(json).map(([key, value]) => {
                        if (Array.isArray(value)) return `${key}: ${value.join(', ')}`
                        return `${key}: ${value}`
                    })
                    if (messages.length > 0) {
                        errorMessage = messages.join('; ')
                    }
                }
            }
        } catch {
            const text = await response.text().catch(() => '')
            if (text) errorMessage = text
        }

        if (response.status === 401) {
            errorMessage = 'Sessão expirada ou não autenticada.'
        } else if (response.status === 403) {
            errorMessage = 'Você não tem permissão para acessar este recurso.'
        }

        throw new ApiClientError(errorMessage, response.status, errorData)
    }

    if (response.status === 204) {
        return undefined as unknown as T
    }

    return (await response.json()) as T
}

export async function apiDownload(endpoint: string): Promise<Blob> {
    const response = await fetch(endpoint, {
        method: 'GET',
        credentials: 'include',
    })

    if (!response.ok) {
        throw new ApiClientError(`Erro ao baixar arquivo (${response.status})`, response.status)
    }

    return await response.blob()
}
=======
// Cliente HTTP simples para a API Django (sessão + CSRF).

export class ApiError extends Error {
    status: number

    constructor(message: string, status: number) {
        super(message)
        this.status = status
    }
}

function getCookie(name: string): string | null {
    const match = document.cookie.match(new RegExp(`(^|;\\s*)${name}=([^;]*)`))
    return match ? decodeURIComponent(match[2]) : null
}

// Garante o cookie csrftoken antes de qualquer requisição que altera dados.
export async function ensureCsrf() {
    if (!getCookie('csrftoken')) {
        await fetch('/api/auth/csrf/', { credentials: 'include' })
    }
}

export async function apiFetch<T>(
    path: string,
    options: { method?: string; body?: unknown } = {},
): Promise<T> {
    const method = options.method ?? 'GET'
    const headers: Record<string, string> = {}

    if (method !== 'GET') {
        await ensureCsrf()
        headers['X-CSRFToken'] = getCookie('csrftoken') ?? ''
    }
    if (options.body !== undefined) {
        headers['Content-Type'] = 'application/json'
    }

    const response = await fetch(path, {
        method,
        credentials: 'include',
        headers,
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    })

    if (response.status === 204) {
        return undefined as T
    }

    const data = await response.json().catch(() => null)

    if (!response.ok) {
        const message =
            (data && (data.detail || data.non_field_errors?.[0])) ||
            (response.status === 404
                ? 'Recurso não encontrado ou fora do seu escopo.'
                : 'Não foi possível concluir a operação.')
        throw new ApiError(message, response.status)
    }

    return data as T
}
>>>>>>> integracao-frontend-backend
