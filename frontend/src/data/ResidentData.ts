interface ResidentNotice {
    id: number
    title: string
    description: string
    date: string
    type: 'info' | 'warning' | 'success'
}

export const residentNotices: ResidentNotice[] = [
    {
        id: 1,
        title: 'Abastecimento normalizado',
        description:
            'O fornecimento de água na sua região está operando normalmente.',
        date: '31/10/2026',
        type: 'success',
    },
    {
        id: 2,
        title: 'Atualização do sistema',
        description:
            'O portal recebeu melhorias para acompanhamento do consumo.',
        date: '28/10/2026',
        type: 'info',
    },
]
