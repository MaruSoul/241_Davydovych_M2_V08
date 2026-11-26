import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { API_BASE_URL } from '../config/env'
import type { ResourceListArgs } from '../../features/catalog/catalogParams'
import type { Category, Meta, Page, RegistrationRequest, Resource, Summary } from './types'

export interface CreateRequestBody {
  resourceId: string
  quantity: number
  customerCode: string
}

export interface ResourceWriteBody {
  categoryId: string
  title: string
  description: string
  priceMinor: number
  available: number
  tags: string[]
  details: Resource['details']
}

export interface RequestListArgs {
  status?: 'Active' | 'Cancelled'
  resourceId?: string
  sort?: 'createdDesc' | 'createdAsc'
  page?: number
  pageSize?: number
}

/**
 * Єдиний RTK Query API slice клієнта. Усі серверні дані (meta, конференції,
 * майстер-класи, реєстрації, підсумки) читаються й змінюються лише тут.
 * Ключ кешу query = endpoint + аргументи, тому кожна комбінація фільтрів
 * має власний запис, і відповідь для старих аргументів не потрапляє в поточний.
 */
export const api = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({ baseUrl: API_BASE_URL }),
  tagTypes: ['Meta', 'Category', 'Resource', 'Request', 'Summary'],
  endpoints: (build) => ({
    getMeta: build.query<Meta, void>({
      query: () => '/meta',
      providesTags: ['Meta'],
    }),
    getCategories: build.query<Category[], void>({
      query: () => '/categories',
      transformResponse: (body: { items: Category[] }) => body.items,
      providesTags: ['Category'],
    }),
    getResources: build.query<Page<Resource>, ResourceListArgs>({
      query: (args) => ({ url: '/resources', params: { ...args } }),
      providesTags: (result) => [
        { type: 'Resource', id: 'LIST' },
        ...(result?.items.map((item) => ({ type: 'Resource' as const, id: item.id })) ?? []),
      ],
    }),
    getResource: build.query<Resource, string>({
      query: (id) => `/resources/${encodeURIComponent(id)}`,
      providesTags: (_result, _error, id) => [{ type: 'Resource', id }],
    }),
    getRequests: build.query<Page<RegistrationRequest>, RequestListArgs>({
      query: (args) => ({ url: '/requests', params: { ...args } }),
      providesTags: (result) => [
        { type: 'Request', id: 'LIST' },
        ...(result?.items.map((item) => ({ type: 'Request' as const, id: item.id })) ?? []),
      ],
    }),
    getRequest: build.query<RegistrationRequest, string>({
      query: (id) => `/requests/${encodeURIComponent(id)}`,
      providesTags: (_result, _error, id) => [{ type: 'Request', id }],
    }),
    getSummary: build.query<Summary, void>({
      query: () => '/summary',
      providesTags: ['Summary'],
    }),

    /** Створення майстер-класу (демо-роль editor). */
    createResource: build.mutation<Resource, { body: ResourceWriteBody; role: string }>({
      query: ({ body, role }) => ({ url: '/resources', method: 'POST', body, headers: { 'X-Demo-Role': role } }),
      invalidatesTags: (_result, error) => (error ? [] : [{ type: 'Resource', id: 'LIST' }, 'Summary']),
    }),

    /** Редагування з expectedVersion: застаріла версія дає 409 VERSION_CONFLICT. */
    updateResource: build.mutation<Resource, { id: string; expectedVersion: number; body: Partial<ResourceWriteBody>; role: string }>({
      query: ({ id, expectedVersion, body, role }) => ({
        url: `/resources/${encodeURIComponent(id)}`,
        method: 'PATCH',
        body: { ...body, expectedVersion },
        headers: { 'X-Demo-Role': role },
      }),
      invalidatesTags: (_result, error, { id }) =>
        error ? [] : [{ type: 'Resource', id }, { type: 'Resource', id: 'LIST' }, 'Summary'],
    }),

    /** Архівування (isActive=false); за наявності Active-реєстрацій – 409 ACTIVE_REQUESTS. */
    archiveResource: build.mutation<Resource, { id: string; role: string }>({
      query: ({ id, role }) => ({ url: `/resources/${encodeURIComponent(id)}`, method: 'DELETE', headers: { 'X-Demo-Role': role } }),
      invalidatesTags: (_result, error, { id }) =>
        error ? [] : [{ type: 'Resource', id }, { type: 'Resource', id: 'LIST' }, 'Summary'],
    }),

    /**
     * Реєстрація учасників. Idempotency-Key передає виклик: один намір = один ключ.
     * Після успіху залишок ресурсу змінився, тому інвалідуються detail, списки й summary.
     */
    createRequest: build.mutation<RegistrationRequest, { body: CreateRequestBody; idempotencyKey: string }>({
      query: ({ body, idempotencyKey }) => ({
        url: '/requests',
        method: 'POST',
        body,
        headers: { 'Idempotency-Key': idempotencyKey },
      }),
      invalidatesTags: (_result, error, { body }) =>
        // 409 через нестачу теж означає, що наш залишок застарів: перечитуємо ресурс.
        error && error.status !== 409
          ? []
          : [{ type: 'Resource', id: body.resourceId }, { type: 'Resource', id: 'LIST' }, { type: 'Request', id: 'LIST' }, 'Summary'],
    }),

    /** Скасування. Повтор повертає 200 Cancelled без повторного повернення місць. */
    cancelRequest: build.mutation<RegistrationRequest, { id: string; resourceId: string }>({
      query: ({ id }) => ({ url: `/requests/${encodeURIComponent(id)}/cancel`, method: 'POST', body: {} }),
      invalidatesTags: (_result, error, { id, resourceId }) =>
        error
          ? []
          : [
              { type: 'Request', id },
              { type: 'Request', id: 'LIST' },
              { type: 'Resource', id: resourceId },
              { type: 'Resource', id: 'LIST' },
              'Summary',
            ],
    }),
  }),
})

export const {
  useGetMetaQuery,
  useGetCategoriesQuery,
  useGetResourcesQuery,
  useGetResourceQuery,
  useGetRequestsQuery,
  useGetRequestQuery,
  useGetSummaryQuery,
  useCreateRequestMutation,
  useCancelRequestMutation,
  useCreateResourceMutation,
  useUpdateResourceMutation,
  useArchiveResourceMutation,
} = api
