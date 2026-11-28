<<<<<<< HEAD
import { useState } from 'react'
=======
>>>>>>> integracao-frontend-backend
import { useAuth } from '../contexts/AuthContext'
import './TechnicianProfilePage.css'

function TechnicianProfilePage() {
    // Dados vindos de /api/auth/me/, guardados no AuthContext quando a sessão é verificada.
    const { user } = useAuth()

<<<<<<< HEAD
    const [name, setName] = useState(user?.name ?? '')
    const [email] = useState(user?.email ?? '')
    const [message, setMessage] = useState('')

    function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setMessage('Os dados de perfil são administrados pelo controle central de usuários.')
    }
=======
    const name = user?.name ?? ''
    const email = user?.email ?? ''
>>>>>>> integracao-frontend-backend

    return (
        <section className="technician-profile">
            <header className="technician-heading">
                <div>
                    <span className="technician-eyebrow">ÁREA TÉCNICA</span>
                    <h1>Meu perfil</h1>
<<<<<<< HEAD
                    <p>Consulte suas informações profissionais cadastradas.</p>
=======
                    <p>Dados da sua conta no sistema.</p>
>>>>>>> integracao-frontend-backend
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

            <form className="technician-profile-form">
                <div className="technician-profile-section-heading">
<<<<<<< HEAD
                    <h2>Informações cadastrais</h2>
                    <p>Dados de identificação vinculados à sua conta.</p>
=======
                    <h2>Informações da conta</h2>
                    <p>Estes dados são gerenciados pelo administrador do sistema.</p>
>>>>>>> integracao-frontend-backend
                </div>

                <div className="technician-profile-fields">
                    <label>
                        Nome completo
<<<<<<< HEAD
                        <input
                            type="text"
                            value={name}
                            onChange={(event) => {
                                setName(event.target.value)
                                setMessage('')
                            }}
                            disabled
                        />
=======
                        <input type="text" value={name} readOnly />
>>>>>>> integracao-frontend-backend
                    </label>

                    <label>
                        E-mail
<<<<<<< HEAD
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
=======
                        <input type="email" value={email} readOnly />
                    </label>

                    <label>
                        Função
                        <input type="text" value="Técnico de campo" readOnly />
                    </label>
                </div>
>>>>>>> integracao-frontend-backend
            </form>
        </section>
    )
}

export default TechnicianProfilePage