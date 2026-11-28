import { useEffect, useState, useCallback, type FormEvent } from 'react'

import { getProperties } from '../api/monitoring'
import { createResidentRequest, getResidentRequests } from '../api/operations'
import type { Property, ResidentRequest } from '../api/types'
import './ResidentRequestsPage.css'

function formatDate(isoString: string): string {
    try {
        const d = new Date(isoString)
        return d.toLocaleDateString('pt-BR')
    } catch {
        return isoString
    }
}

function mapStatusLabel(status: string): string {
    switch (status) {
        case 'open':
            return 'Aberta'
        case 'under_review':
            return 'Em análise'
        case 'completed':
            return 'Concluída'
        case 'canceled':
            return 'Cancelada'
        default:
            return status
    }
}

function ResidentRequestsPage() {
    const [property, setProperty] = useState<Property | null>(null)
    const [requests, setRequests] = useState<ResidentRequest[]>([])
    const [category, setCategory] = useState('Vazamento')
    const [description, setDescription] = useState('')
    const [filter, setFilter] = useState('Todas')
    const [feedback, setFeedback] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const loadData = useCallback(async () => {
        setIsLoading(true)
        setError(null)
        try {
            const [propsData, reqsData] = await Promise.all([
                getProperties(),
                getResidentRequests(),
            ])
            if (propsData.length > 0) {
                setProperty(propsData[0])
            }
            setRequests(reqsData)
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erro ao carregar solicitações.')
        } finally {
            setIsLoading(false)
        }
    }, [])

    useEffect(() => {
        loadData()
    }, [loadData])

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (!property) {
            setFeedback('Nenhum imóvel disponível para registrar a solicitação.')
            return
        }

        setIsSubmitting(true)
        setFeedback('')

        try {
            const created = await createResidentRequest({
                property: property.id,
                title: category,
                description: description.trim(),
            })

            setRequests((previous) => [created, ...previous])
            setDescription('')
            setCategory('Vazamento')
            setFeedback(`Solicitação SOL-${String(created.id).padStart(4, '0')} registrada com sucesso no sistema.`)
        } catch (err) {
            setFeedback(err instanceof Error ? err.message : 'Erro ao registrar solicitação.')
        } finally {
            setIsSubmitting(false)
        }
    }

    const filteredRequests = requests.filter((request) => {
        if (filter === 'Todas') return true
        return mapStatusLabel(request.status) === filter
    })

    if (isLoading) {
        return (
            <div className="resident-requests">
                <header className="resident-requests__heading">
                    <div>
                        <span className="resident-requests__eyebrow">ÁREA DO MORADOR / SOLICITAÇÕES</span>
                        <h1>Minhas solicitações</h1>
                    </div>
                </header>
                <div className="state-card state-card--loading">
                    <p>Carregando solicitações...</p>
                </div>
            </div>
        )
    }

    if (error) {
        return (
            <div className="resident-requests">
                <header className="resident-requests__heading">
                    <div>
                        <span className="resident-requests__eyebrow">ÁREA DO MORADOR / SOLICITAÇÕES</span>
                        <h1>Minhas solicitações</h1>
                    </div>
                </header>
                <div className="state-card state-card--error">
                    <p>{error}</p>
                    <button className="retry-button" type="button" onClick={() => loadData()}>
                        Tentar novamente
                    </button>
                </div>
            </div>
        )
    }

    return (
        <div className="resident-requests">
            <header className="resident-requests__heading">
                <div>
                    <span className="resident-requests__eyebrow">
                        ÁREA DO MORADOR / SOLICITAÇÕES
                    </span>
                    <h1>Minhas solicitações</h1>
                    <p>
                        {property
                            ? `Registre ocorrências e acompanhe seus atendimentos para ${property.name}.`
                            : 'Registre ocorrências e acompanhe seus atendimentos.'}
                    </p>
                </div>
            </header>

            <section className="resident-requests__panel">
                <div className="resident-requests__panel-heading">
                    <h2>Nova solicitação</h2>
                    <p>Descreva o que está acontecendo para registrar seu pedido.</p>
                </div>

                <form className="resident-request-form" onSubmit={handleSubmit}>
                    <div className="resident-request-form__field">
                        <label htmlFor="request-category">Categoria</label>
                        <select
                            id="request-category"
                            value={category}
                            onChange={(event) => setCategory(event.target.value)}
                        >
                            <option value="Vazamento">Vazamento</option>
                            <option value="Falta de água">Falta de água</option>
                            <option value="Verificação de hidrômetro">
                                Verificação de hidrômetro
                            </option>
                            <option value="Qualidade da água">Qualidade da água</option>
                            <option value="Dúvida sobre consumo">Dúvida sobre consumo</option>
                            <option value="Outro">Outro</option>
                        </select>
                    </div>

                    <div className="resident-request-form__field">
                        <label htmlFor="request-description">Descrição</label>
                        <textarea
                            id="request-description"
                            value={description}
                            onChange={(event) => setDescription(event.target.value)}
                            placeholder="Descreva sua solicitação com detalhes..."
                            rows={4}
                            minLength={5}
                            maxLength={1000}
                            required
                        />
                    </div>

                    {feedback && (
                        <p className="resident-requests__feedback" role="status">
                            {feedback}
                        </p>
                    )}

                    <button
                        type="submit"
                        className="resident-requests__submit"
                        disabled={isSubmitting || !property}
                    >
                        {isSubmitting ? 'Registrando...' : 'Registrar solicitação'}
                    </button>
                </form>
            </section>

            <section className="resident-requests__panel">
                <div className="resident-requests__list-heading">
                    <div>
                        <h2>Solicitações registradas</h2>
                        <p>{filteredRequests.length} registro(s) encontrado(s).</p>
                    </div>

                    <select
                        aria-label="Filtrar solicitações por situação"
                        value={filter}
                        onChange={(event) => setFilter(event.target.value)}
                    >
                        <option value="Todas">Todas</option>
                        <option value="Aberta">Abertas</option>
                        <option value="Em análise">Em análise</option>
                        <option value="Concluída">Concluídas</option>
                        <option value="Cancelada">Canceladas</option>
                    </select>
                </div>

                <div className="resident-requests__list">
                    {filteredRequests.length > 0 ? (
                        filteredRequests.map((request) => (
                            <article className="resident-request-item" key={request.id}>
                                <div>
                                    <strong>{request.title}</strong>
                                    <span>
                                        SOL-{String(request.id).padStart(4, '0')} · Registrada em {formatDate(request.created_at)}
                                    </span>
                                    {request.resolution && (
                                        <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--color-text-secondary)' }}>
                                            Resolução: {request.resolution}
                                        </p>
                                    )}
                                </div>

                                <span
                                    className={`resident-request-item__status resident-request-item__status--${request.status}`}
                                >
                                    {mapStatusLabel(request.status)}
                                </span>
                            </article>
                        ))
                    ) : (
                        <p className="resident-requests__empty">
                            Nenhuma solicitação encontrada.
                        </p>
                    )}
                </div>
            </section>
        </div>
    )
}

export default ResidentRequestsPage
