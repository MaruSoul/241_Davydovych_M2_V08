import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { API_BASE_URL } from '../config/env'
import type { Category, Meta } from './types'

/**
 * Єдиний RTK Query API slice клієнта. Усі серверні дані (meta, категорії,
 * майстер-класи, реєстрації, підсумки) читаються й змінюються лише тут.
 */
export const api = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({ baseUrl: API_BASE_URL }),
  tagTypes: ['Meta', 'Category'],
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
  }),
})

export const { useGetMetaQuery, useGetCategoriesQuery } = api
