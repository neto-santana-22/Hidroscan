import type { UserRole } from '../types/auth'

// Todas as telas que o menu pode abrir. Cada nome aparece como título de um item.
export type PageName =
    | 'Visão geral'
    | 'Monitoramento'
    | 'Meu consumo'
    | 'Histórico de consumo'
    | 'Comunicados'
    | 'Minhas solicitações'
    | 'Solicitações'
    | 'Minha conta'
    | 'Minhas ordens'
    | 'Histórico técnico'
    | 'Alertas técnicos'
    | 'Meu perfil'
    | 'Equipamentos'

export interface NavigationItem {
    path: string
    label: PageName
    description: string
}

const requestsItem: NavigationItem = {
    path: '/solicitacoes/',
    label: 'Solicitações',
    description: 'Analise e atualize solicitações dos moradores',
}

const monitoringItems: NavigationItem[] = [
    { path: '/monitoramento/', label: 'Monitoramento', description: 'Acompanhe os indicadores operacionais' },
    requestsItem,
]

export const navigationByRole: Record<UserRole, NavigationItem[]> = {
    operador: monitoringItems,
    administrador: monitoringItems,
    morador: [
        {
            path: '/visao-geral/',
            label: 'Visão geral',
            description: 'Resumo da sua conta e situação',
        },
        {
            path: '/meu-consumo/',
            label: 'Meu consumo',
            description: 'Acompanhe seu consumo de água',
        },
        {
            path: '/historico-de-consumo/',
            label: 'Histórico de consumo',
            description: 'Consulte seu histórico',
        },
        {
            path: '/comunicados/',
            label: 'Comunicados',
            description: 'Avisos e informações importantes',
        },
        {
            path: '/minhas-solicitacoes/',
            label: 'Minhas solicitações',
            description: 'Registre e acompanhe solicitações',
        },
        {
            path: '/minha-conta/',
            label: 'Minha conta',
            description: 'Dados pessoais e preferências',
        },
    ],

    tecnico: [
        {
            path: '/minhas-ordens/',
            label: 'Minhas ordens',
            description: 'Serviços atribuídos a você',
        },
        {
            path: '/equipamentos/',
            label: 'Equipamentos',
            description: 'Consulte equipamentos e sensores',
        },
        {
            path: '/historico-tecnico/',
            label: 'Histórico técnico',
            description: 'Intervenções e manutenções realizadas',
        },
        {
            path: '/alertas-tecnicos/',
            label: 'Alertas técnicos',
            description: 'Alertas relacionados aos equipamentos',
        },
        requestsItem,
        {
            path: '/meu-perfil/',
            label: 'Meu perfil',
            description: 'Seus dados profissionais',
        },
    ],
}
