import { useEffect, useState, type FormEvent } from 'react'

import { getResidentRequests, updateResidentRequestStatus } from '../api/operations'
import {
    formatDateTime,
    residentRequestCategoryLabel,
    residentRequestStatusLabel,
    type ResidentRequest,
    type ResidentRequestStatus,
} from '../api/types'
import PaginatedList from '../components/PaginatedList'
import './ResidentRequestsPage.css'

const nextStatuses: Record<ResidentRequestStatus, ResidentRequestStatus[]> = {
    open: ['under_review', 'canceled'],
    under_review: ['completed', 'canceled'],
    completed: [],
    canceled: [],
}

function RequestStatusForm({ request, onUpdated }: {
    request: ResidentRequest
    onUpdated: (request: ResidentRequest) => void
}) {
    const [status, setStatus] = useState<ResidentRequestStatus | ''>('')
    const [resolution, setResolution] = useState('')
    const [error, setError] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (!status || isSubmitting || (status === 'completed' && !resolution.trim())) return

        setError('')
        setIsSubmitting(true)
        try {
            const updated = await updateResidentRequestStatus(
                request.id, status, status === 'completed' ? resolution.trim() : undefined,
            )
            onUpdated(updated)
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Não foi possível atualizar a solicitação.')
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <form className="resident-request-form" onSubmit={submit}>
            <div className="resident-request-form__field">
                <label htmlFor={`request-status-${request.id}`}>Novo status</label>
                <select
                    id={`request-status-${request.id}`}
                    value={status}
                    onChange={(event) => setStatus(event.target.value as ResidentRequestStatus | '')}
                    disabled={isSubmitting}
                    required
                >
                    <option value="">Selecione um status</option>
                    {nextStatuses[request.status].map((option) => (
                        <option key={option} value={option}>{residentRequestStatusLabel[option]}</option>
                    ))}
                </select>
            </div>
            {status === 'completed' && (
                <div className="resident-request-form__field">
                    <label htmlFor={`request-resolution-${request.id}`}>Resolução</label>
                    <textarea
                        id={`request-resolution-${request.id}`}
                        value={resolution}
                        onChange={(event) => setResolution(event.target.value)}
                        disabled={isSubmitting}
                        required
                    />
                </div>
            )}
            {error && <p role="alert">{error}</p>}
            <button
                type="submit"
                className="resident-requests__submit"
                disabled={!status || isSubmitting || (status === 'completed' && !resolution.trim())}
            >
                {isSubmitting ? 'Atualizando...' : 'Atualizar status'}
            </button>
        </form>
    )
}

export default function OperationalRequestsPage() {
    const [requests, setRequests] = useState<ResidentRequest[]>([])
    const [loadError, setLoadError] = useState('')
    const [isLoading, setIsLoading] = useState(true)
    const [loadAttempt, setLoadAttempt] = useState(0)
    const [feedback, setFeedback] = useState('')

    useEffect(() => {
        let mounted = true

        getResidentRequests()
            .then((items) => { if (mounted) setRequests(items) })
            .catch((err: unknown) => {
                if (mounted) setLoadError(err instanceof Error ? err.message : 'Não foi possível carregar as solicitações.')
            })
            .finally(() => { if (mounted) setIsLoading(false) })

        return () => { mounted = false }
    }, [loadAttempt])

    function retry() {
        setLoadError('')
        setIsLoading(true)
        setLoadAttempt((attempt) => attempt + 1)
    }

    function updateRequest(updated: ResidentRequest) {
        setRequests((items) => items.map((item) => item.id === updated.id ? updated : item))
        setFeedback(`Solicitação #${updated.id} atualizada para ${residentRequestStatusLabel[updated.status]}.`)
    }

    return (
        <section className="resident-requests">
            <header className="resident-requests__heading">
                <h1>Solicitações</h1>
            </header>
            <div className="resident-requests__panel" aria-busy={isLoading}>
                {feedback && <p className="resident-requests__feedback" role="status">{feedback}</p>}
                {isLoading ? (
                    <p>Carregando solicitações...</p>
                ) : loadError ? (
                    <div>
                        <p role="alert">{loadError}</p>
                        <button className="retry-button" type="button" onClick={retry}>Tentar novamente</button>
                    </div>
                ) : requests.length === 0 ? (
                    <p className="resident-requests__empty">Nenhuma solicitação encontrada.</p>
                ) : (
                    <PaginatedList items={requests}>
                        {(visibleItems) => visibleItems.map((request) => (
                            <article className="resident-request-item" key={request.id}>
                                <div>
                                    <h2>#{request.id} · {residentRequestCategoryLabel[request.category]}</h2>
                                    <span>Imóvel #{request.property} · {formatDateTime(request.created_at)}</span>
                                    <p>{request.description}</p>
                                    <p>Status: {residentRequestStatusLabel[request.status]}</p>
                                    {request.resolution && <p>Resolução: {request.resolution}</p>}
                                </div>
                                {nextStatuses[request.status].length > 0 && (
                                    <RequestStatusForm key={request.status} request={request} onUpdated={updateRequest} />
                                )}
                            </article>
                        ))}
                    </PaginatedList>
                )}
            </div>
        </section>
    )
}
