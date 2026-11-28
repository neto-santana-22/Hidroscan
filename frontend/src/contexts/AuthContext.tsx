import {
    createContext,
    useContext,
    useEffect,
    useState,
    type ReactNode,
} from 'react'

import { getMe, login as apiLogin, logout as apiLogout } from '../api/auth'
import { ApiClientError } from '../api/client'
import type { ApiUser } from '../api/types'
import type {
    AuthContextData,
    LoginCredentials,
    User,
} from '../types/auth'

const AuthContext = createContext<AuthContextData | undefined>(undefined)

interface AuthProviderProps {
    children: ReactNode
}

function toUser(data: ApiUser): User {
    return {
        id: data.id,
        email: data.email,
        name: data.name || data.email,
        role: data.role,
    }
}

export function AuthProvider({ children }: AuthProviderProps) {
    const [user, setUser] = useState<User | null>(null)
    // Começa como true para não mostrar a tela de login antes de descobrir se já existe sessão.
    const [isLoading, setIsLoading] = useState(true)
    const [sessionError, setSessionError] = useState('')
    const [sessionAttempt, setSessionAttempt] = useState(0)

    // Ao abrir a página, pergunta à API se existe uma sessão ativa.
    useEffect(() => {
        let mounted = true

        async function restoreSession() {
            try {
                const apiUser = await getMe()
                if (mounted) {
                    setUser(toUser(apiUser))
                }
            } catch (error) {
                if (mounted) {
                    setUser(null)
                    // Django REST Framework responde 403 para sessão ausente neste endpoint.
                    if (!(error instanceof ApiClientError && [401, 403].includes(error.status))) {
                        setSessionError('Não foi possível verificar a sessão. Tente novamente.')
                    }
                }
            } finally {
                if (mounted) {
                    setIsLoading(false)
                }
            }
        }

        restoreSession()

        return () => {
            mounted = false
        }
    }, [sessionAttempt])

    function retrySession() {
        setSessionError('')
        setIsLoading(true)
        setSessionAttempt((attempt) => attempt + 1)
    }

    // Faz login: pega o token CSRF, envia e-mail e senha, e guarda o usuário.
    async function login(credentials: LoginCredentials) {
        const apiUser = await apiLogin(credentials)
        setUser(toUser(apiUser))
    }

    async function logout() {
        await apiLogout()
        setUser(null)
    }

    return (
        <AuthContext.Provider
            value={{
                user,
                isAuthenticated: user !== null,
                isLoading,
                sessionError,
                retrySession,
                login,
                logout,
            }}
        >
            {children}
        </AuthContext.Provider>
    )
}

// Hook para os componentes lerem o usuário e as funções de login e logout.
export function useAuth() {
    const context = useContext(AuthContext)

    if (!context) {
        throw new Error('useAuth deve ser utilizado dentro de AuthProvider')
    }

    return context
}
