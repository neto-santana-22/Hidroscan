import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import './TechnicianProfilePage.css'

function TechnicianProfilePage() {
    const { user } = useAuth()

    const [name, setName] = useState(user?.name ?? '')
    const [email] = useState(user?.email ?? '')
    const [message, setMessage] = useState('')

    function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setMessage('Os dados de perfil são administrados pelo controle central de usuários.')
    }

    return (
        <section className="technician-profile">
            <header className="technician-heading">
                <div>
                    <span className="technician-eyebrow">ÁREA TÉCNICA</span>
                    <h1>Meu perfil</h1>
                    <p>Consulte suas informações profissionais cadastradas.</p>
                </div>
            </header>

            <section className="technician-profile-card">
                <div className="technician-profile-avatar">
                    {name.trim().charAt(0).toUpperCase() || 'T'}
                </div>

                <div className="technician-profile-identity">
                    <h2>{name || 'Técnico'}</h2>
                    <p>{email}</p>
                    <span>Perfil: {user?.role || 'Técnico'}</span>
                </div>
            </section>

            <form className="technician-profile-form" onSubmit={handleSubmit}>
                <div className="technician-profile-section-heading">
                    <h2>Informações cadastrais</h2>
                    <p>Dados de identificação vinculados à sua conta.</p>
                </div>

                <div className="technician-profile-fields">
                    <label>
                        Nome completo
                        <input
                            type="text"
                            value={name}
                            onChange={(event) => {
                                setName(event.target.value)
                                setMessage('')
                            }}
                            disabled
                        />
                    </label>

                    <label>
                        E-mail
                        <input
                            type="email"
                            value={email}
                            disabled
                        />
                    </label>

                    <label>
                        Perfil de acesso
                        <input
                            type="text"
                            value={user?.role || 'tecnico'}
                            disabled
                        />
                    </label>
                </div>

                {message && (
                    <p
                        className="technician-profile-message"
                        role="status"
                    >
                        {message}
                    </p>
                )}
            </form>
        </section>
    )
}

export default TechnicianProfilePage
