import { useEffect, useState, type FormEvent } from 'react'

import { useAuth } from '../contexts/AuthContext'
import { getProperties } from '../api/monitoring'
import type { Property } from '../api/types'
import './ResidentAccountPage.css'

function ResidentAccountPage() {
    const { user } = useAuth()
    const [property, setProperty] = useState<Property | null>(null)
    const [name, setName] = useState(user?.name ?? '')
    const [email] = useState(user?.email ?? '')
    const [feedback, setFeedback] = useState('')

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

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setFeedback('Os dados cadastrais de perfil são sincronizados com a sessão do sistema.')
    }

    return (
        <div className="resident-account">
            <header className="resident-account__heading">
                <div>
                    <span className="resident-account__eyebrow">
                        ÁREA DO MORADOR / MINHA CONTA
                    </span>
                    <h1>Minha conta</h1>
                    <p>Consulte seus dados cadastrais e as unidades vinculadas ao seu perfil.</p>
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
                    <p>Informações cadastrais da sua conta.</p>
                </div>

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
            </section>

            <section className="resident-account__panel">
                <div className="resident-account__panel-heading">
                    <h2>Unidade consumidora</h2>
                    <p>Dados vinculados ao seu cadastro de abastecimento.</p>
                </div>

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
        </div>
    )
}

export default ResidentAccountPage
