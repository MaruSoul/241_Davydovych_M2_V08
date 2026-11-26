import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { API_BASE_URL } from '../config/env'
import type { ResourceListArgs } from '../../features/catalog/catalogParams'
import type { Category, Meta, Page, RegistrationRequest, Resource, Summary } from './types'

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
    getRequests: build.query<Page<RegistrationRequest>, { resourceId?: string; status?: 'Active' | 'Cancelled'; page?: number; pageSize?: number }>({
      query: (args) => ({ url: '/requests', params: { ...args } }),
      providesTags: (result) => [
        { type: 'Request', id: 'LIST' },
        ...(result?.items.map((item) => ({ type: 'Request' as const, id: item.id })) ?? []),
      ],
    }),
    getSummary: build.query<Summary, void>({
      query: () => '/summary',
      providesTags: ['Summary'],
    }),
  }),
})

export const {
  useGetMetaQuery,
  useGetCategoriesQuery,
  useGetResourcesQuery,
  useGetResourceQuery,
  useGetRequestsQuery,
  useGetSummaryQuery,
} = api
