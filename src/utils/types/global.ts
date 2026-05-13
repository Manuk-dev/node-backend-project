export interface QueryParamsITF {
    page: number
    limit: number
    search: string
}

export interface ClientFilterITF {
    type?: 'whatsApp' | 'email'
    value?: string
    page?: number
    limit?: number
}