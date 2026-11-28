<<<<<<< HEAD
import { useEffect, useState, type FormEvent } from 'react'
=======
import { useEffect, useState } from 'react'
>>>>>>> integracao-frontend-backend

import { apiFetch } from '../api/client'
import { type Paginated, type Property } from '../api/types'
import { useAuth } from '../contexts/AuthContext'
<<<<<<< HEAD
import { getProperties } from '../api/monitoring'
import type { Property } from '../api/types'
=======

>>>>>>> integracao-frontend-backend
import './ResidentAccountPage.css'

function errorMessage(err: unknown) {
    return err instanceof Error ? err.message : 'Erro inesperado.'
}

function ResidentAccountPage() {
    // Nome e e-mail vêm de /api/auth/me/, guardados no AuthContext.
    const { user } = useAuth()
<<<<<<< HEAD
    const [property, setProperty] = useState<Property | null>(null)
    const [name, setName] = useState(user?.name ?? '')
    const [email] = useState(user?.email ?? '')
    const [feedback, setFeedback] = useState('')
=======

    // Imóveis do morador, vindos de /api/imoveis/ (a API já filtra pelo dono).
    const [properties, setProperties] = useState<Property[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [loadError, setLoadError] = useState('')

    useEffect(() => {
        apiFetch<Paginated<Property>>('/api/imoveis/')
            .then((data) => setProperties(data.results))
            .catch((err) => setLoadError(errorMessage(err)))
            .finally(() => setIsLoading(false))
    }, [])
>>>>>>> integracao-frontend-backend

    useEffect(() => {
        let mounted = true
        getProperties()
            .then((props) => {
                if (mounted && props.length > 0) {
                    setProperty(props[0])
                }
            })
            .catch(() => {
                // silencioso
            })
        return () => {
            mounted = false
        }
    }, [])

    if (!user) {
        return null
    }

<<<<<<< HEAD
    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setFeedback('Os dados cadastrais de perfil são sincronizados com a sessão do sistema.')
    }
=======
    const name = user.name
    const email = user.email
>>>>>>> integracao-frontend-backend

    return (
        <div className="resident-account">
            <header className="resident-account__heading">
                <div>
                    <span className="resident-account__eyebrow">
                        ÁREA DO MORADOR / MINHA CONTA
                    </span>
                    <h1>Minha conta</h1>
<<<<<<< HEAD
                    <p>Consulte seus dados cadastrais e as unidades vinculadas ao seu perfil.</p>
=======
                    <p>Consulte seus dados cadastrais e os imóveis vinculados.</p>
>>>>>>> integracao-frontend-backend
                </div>
            </header>

            <section className="resident-account__profile">
                <div className="resident-account__avatar">
                    {name.trim().charAt(0).toUpperCase() || 'M'}
                </div>

                <div>
                    <h2>{name || 'Morador'}</h2>
                    <p>{email}</p>
                    <span>Perfil de {user.role}</span>
                </div>
            </section>

            <section className="resident-account__panel">
                <div className="resident-account__panel-heading">
                    <h2>Dados pessoais</h2>
                    <p>Estes dados são gerenciados pelo administrador do sistema.</p>
                </div>

<<<<<<< HEAD
                <form className="resident-account__form" onSubmit={handleSubmit}>
                    <div className="resident-account__fields">
                        <div className="resident-account__field">
                            <label htmlFor="account-name">Nome completo</label>
                            <input
                                id="account-name"
                                value={name}
                                onChange={(event) => setName(event.target.value)}
                                disabled
                            />
                        </div>

                        <div className="resident-account__field">
                            <label htmlFor="account-email">E-mail</label>
                            <input
                                id="account-email"
                                type="email"
                                value={email}
                                disabled
                            />
                        </div>
                    </div>

                    {feedback && (
                        <p className="resident-account__feedback" role="status">
                            {feedback}
                        </p>
                    )}
                </form>
=======
                <div className="resident-account__fields">
                    <div className="resident-account__field">
                        <label htmlFor="account-name">Nome completo</label>
                        <input id="account-name" value={name} readOnly />
                    </div>

                    <div className="resident-account__field">
                        <label htmlFor="account-email">E-mail</label>
                        <input id="account-email" type="email" value={email} readOnly />
                    </div>
                </div>
>>>>>>> integracao-frontend-backend
            </section>

            <section className="resident-account__panel">
                <div className="resident-account__panel-heading">
                    <h2>Unidade consumidora</h2>
                    <p>Imóveis vinculados ao seu cadastro.</p>
                </div>

<<<<<<< HEAD
                <div className="resident-account__unit">
                    <div>
                        <span>Identificação da unidade</span>
                        <strong>{property ? property.name : 'Nenhum imóvel vinculado'}</strong>
                    </div>

                    <div>
                        <span>Endereço</span>
                        <strong>{property ? property.address : '—'}</strong>
                    </div>

                    <div>
                        <span>Situação</span>
                        <strong>{property ? (property.active ? 'Ativa' : 'Inativa') : '—'}</strong>
                    </div>
                </div>
            </section>
=======
                {isLoading ? (
                    <p>Carregando imóveis...</p>
                ) : loadError ? (
                    <p role="alert">{loadError}</p>
                ) : properties.length === 0 ? (
                    <p>Nenhum imóvel vinculado à sua conta.</p>
                ) : (
                    properties.map((property) => (
                        <div className="resident-account__unit" key={property.id}>
                            <div>
                                <span>Identificação da unidade</span>
                                <strong>{property.name}</strong>
                            </div>

                            <div>
                                <span>Endereço</span>
                                <strong>{property.address}</strong>
                            </div>
                        </div>
                    ))
                )}
            </section>

            <p className="resident-account__disclaimer">
                Para alterar seus dados, procure a administração do sistema.
            </p>
>>>>>>> integracao-frontend-backend
        </div>
    )
}

export default ResidentAccountPage
