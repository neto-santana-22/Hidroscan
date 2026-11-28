import { useCallback, useEffect, useState, type FormEvent } from 'react'

import { ApiClientError } from '../api/client'
import { getProperties } from '../api/monitoring'
import { createResidentRequest, getResidentRequests } from '../api/operations'
import {
    formatDateTime,
    residentRequestCategoryLabel,
    residentRequestStatusLabel,
    type Property,
    type ResidentRequest,
    type ResidentRequestCategory,
    type ResidentRequestStatus,
} from '../api/types'
import PaginatedList from '../components/PaginatedList'
import './ResidentRequestsPage.css'

// 'Todas' mostra tudo; os demais são os status da API.
type StatusFilter = 'Todas' | ResidentRequestStatus

// Listas de valores na ordem em que aparecem nos selects.
const categories = Object.keys(residentRequestCategoryLabel) as ResidentRequestCategory[]
const statuses = Object.keys(residentRequestStatusLabel) as ResidentRequestStatus[]

function errorMessage(err: unknown) {
    return err instanceof ApiClientError || err instanceof Error ? err.message : 'Erro inesperado.'
}

function ResidentRequestsPage() {
    const [requests, setRequests] = useState<ResidentRequest[]>([])
    const [properties, setProperties] = useState<Property[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [loadError, setLoadError] = useState('')

    // Campos do formulário de nova solicitação.
    const [propertyId, setPropertyId] = useState<number | ''>('')
    const [category, setCategory] = useState<ResidentRequestCategory>('leak')
    const [description, setDescription] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [formError, setFormError] = useState('')
    const [feedback, setFeedback] = useState('')

    const [filter, setFilter] = useState<StatusFilter>('Todas')

    const loadData = useCallback(async () => {
        setIsLoading(true)
        setLoadError('')
        try {
            const [reqsData, propsData] = await Promise.all([
                getResidentRequests(),
                getProperties(),
            ])
            setRequests(reqsData)
            setProperties(propsData)
            if (propsData.length > 0) {
                setPropertyId(propsData[0].id)
            }
        } catch (err) {
            setLoadError(errorMessage(err))
        } finally {
            setIsLoading(false)
        }
    }, [])

    // Busca as solicitações e os imóveis ao abrir a tela.
    // Se o morador tiver só um imóvel, ele já fica selecionado.
    useEffect(() => {
        loadData()
    }, [loadData])

    // Envia a nova solicitação e adiciona o retorno no topo da lista.
    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (propertyId === '') return

        setFormError('')
        setFeedback('')
        setIsSubmitting(true)

        try {
            const created = await createResidentRequest({
                property: propertyId,
                category,
                description: description.trim(),
            })
            setRequests((previous) => [created, ...previous])
            setDescription('')
            setCategory('leak')
            setFeedback(`Solicitação #${created.id} registrada com sucesso.`)
        } catch (err) {
            setFormError(errorMessage(err))
        } finally {
            setIsSubmitting(false)
        }
    }

    // Lista filtrada pelo status escolhido.
    const filteredRequests = requests.filter(
        (request) => filter === 'Todas' || request.status === filter,
    )

    const selectedProperty = properties.find((p) => p.id === propertyId) ?? null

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

    if (loadError) {
        return (
            <div className="resident-requests">
                <header className="resident-requests__heading">
                    <div>
                        <span className="resident-requests__eyebrow">ÁREA DO MORADOR / SOLICITAÇÕES</span>
                        <h1>Minhas solicitações</h1>
                    </div>
                </header>
                <div className="state-card state-card--error">
                    <p role="alert">{loadError}</p>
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
                    <span className="resident-requests__eyebrow">ÁREA DO MORADOR / SOLICITAÇÕES</span>
                    <h1>Minhas solicitações</h1>
                    <p>
                        {selectedProperty
                            ? `Registre ocorrências e acompanhe seus atendimentos para ${selectedProperty.name}.`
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
                    {/* O select de imóvel só aparece se o morador tiver mais de um. */}
                    {properties.length > 1 && (
                        <div className="resident-request-form__field">
                            <label htmlFor="request-property">Imóvel</label>
                            <select
                                id="request-property"
                                value={propertyId}
                                onChange={(event) => setPropertyId(Number(event.target.value))}
                            >
                                {properties.map((property) => (
                                    <option key={property.id} value={property.id}>
                                        {property.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    <div className="resident-request-form__field">
                        <label htmlFor="request-category">Categoria</label>
                        <select
                            id="request-category"
                            value={category}
                            onChange={(event) => setCategory(event.target.value as ResidentRequestCategory)}
                        >
                            {categories.map((value) => (
                                <option key={value} value={value}>
                                    {residentRequestCategoryLabel[value]}
                                </option>
                            ))}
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

                    {formError && (
                        <p className="resident-requests__feedback" role="alert">{formError}</p>
                    )}

                    {feedback && (
                        <p className="resident-requests__feedback" role="status">{feedback}</p>
                    )}

                    <button
                        type="submit"
                        className="resident-requests__submit"
                        disabled={isSubmitting || propertyId === ''}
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
                        onChange={(event) => setFilter(event.target.value as StatusFilter)}
                    >
                        <option value="Todas">Todas</option>
                        {statuses.map((value) => (
                            <option key={value} value={value}>
                                {residentRequestStatusLabel[value]}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="resident-requests__list">
                    {filteredRequests.length === 0 ? (
                        <p className="resident-requests__empty">Nenhuma solicitação encontrada.</p>
                    ) : (
                        <PaginatedList items={filteredRequests} key={filter}>
                            {(visibleItems) => visibleItems.map((request) => {
                                const status = residentRequestStatusLabel[request.status]
                                return (
                                    <article className="resident-request-item" key={request.id}>
                                        <div>
                                            <strong>{residentRequestCategoryLabel[request.category]}</strong>
                                            <span>
                                                #{request.id} · Registrada em {formatDateTime(request.created_at)}
                                            </span>
                                            <p>{request.description}</p>
                                            {request.resolution && (
                                                <p><em>Parecer: {request.resolution}</em></p>
                                            )}
                                        </div>

                                        <span
                                            className={`resident-request-item__status resident-request-item__status--${request.status.replaceAll('_', '-')}`}
                                        >
                                            {status}
                                        </span>
                                    </article>
                                )
                            })}
                        </PaginatedList>
                    )}
                </div>
            </section>
        </div>
    )
}

export default ResidentRequestsPage
