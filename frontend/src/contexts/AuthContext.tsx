import {
    createContext,
    useContext,
    useEffect,
    useState,
    type ReactNode,
} from 'react'

import { getMe, login as apiLogin, logout as apiLogout } from '../api/auth'
import type {
    AuthContextData,
    LoginCredentials,
    User,
} from '../types/auth'

const AuthContext = createContext<AuthContextData | undefined>(undefined)

interface AuthProviderProps {
    children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
    const [user, setUser] = useState<User | null>(null)
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        let mounted = true

        async function restoreSession() {
            try {
                const apiUser = await getMe()
                if (mounted && apiUser) {
                    setUser({
                        id: String(apiUser.id),
                        name: apiUser.name || apiUser.email,
                        email: apiUser.email,
                        role: apiUser.role,
                    })
                }
            } catch {
                if (mounted) {
                    setUser(null)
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
    }, [])

    async function login(credentials: LoginCredentials) {
        const apiUser = await apiLogin(credentials)
        setUser({
            id: String(apiUser.id),
            name: apiUser.name || apiUser.email,
            email: apiUser.email,
            role: apiUser.role,
        })
    }

    async function logout() {
        try {
            await apiLogout()
        } catch {
            // Continua limpeza de estado local mesmo com falha de rede
        } finally {
            setUser(null)
        }
    }

    return (
        <AuthContext.Provider
            value={{
                user,
                isAuthenticated: user !== null,
                isLoading,
                login,
                logout,
            }}
        >
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth() {
    const context = useContext(AuthContext)

    if (!context) {
        throw new Error('useAuth deve ser utilizado dentro de AuthProvider')
    }

    return context
}
