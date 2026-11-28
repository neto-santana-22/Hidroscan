import { apiDownload } from './client'

export async function downloadReport(
    tipo: 'consumo' | 'leituras' | 'alertas' | 'ocorrencias',
    formato: 'csv' | 'pdf',
    filters: Record<string, string> = {}
): Promise<Blob> {
    const params = new URLSearchParams({ formato, ...filters })
    return await apiDownload(`/api/relatorios/${tipo}/?${params.toString()}`)
}
