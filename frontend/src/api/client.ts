// Cliente HTTP para a API Django (sessão + CSRF).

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

// Garante o cookie csrftoken antes de qualquer requisição que altera dados.
export async function ensureCsrf(): Promise<string> {
    let token = getCookie('csrftoken')
    if (!token) {
        const response = await fetch('/api/auth/csrf/', {
            method: 'GET',
            credentials: 'include',
        })
        if (!response.ok) {
            throw new ApiClientError('Não foi possível obter o token de segurança.', response.status)
        }
        token = getCookie('csrftoken')
    }
    if (!token) {
        throw new ApiClientError('Habilite os cookies para continuar.', 403)
    }
    return token
}

export async function apiFetch<T>(
    endpoint: string,
    options: RequestInit = {}
): Promise<T> {
    const method = (options.method || 'GET').toUpperCase()
    const headers = new Headers(options.headers || {})

    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
        headers.set('X-CSRFToken', await ensureCsrf())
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
            // Respostas HTML do Django ou do proxy usam a mensagem padrão.
        }

        if (response.status === 401) {
            errorMessage = 'Sessão expirada ou não autenticada.'
        } else if (response.status === 403) {
            errorMessage = 'Você não tem permissão para acessar este recurso.'
        } else if (response.status === 404) {
            errorMessage = 'Recurso não encontrado ou fora do seu escopo.'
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
