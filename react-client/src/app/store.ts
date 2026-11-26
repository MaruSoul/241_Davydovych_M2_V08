import { combineReducers, configureStore } from '@reduxjs/toolkit'
import { api } from '../shared/api/apiSlice'
import { selectionSlice } from '../features/catalog/selectionSlice'

const rootReducer = combineReducers({
  [api.reducerPath]: api.reducer,
  [selectionSlice.name]: selectionSlice.reducer,
})

export type RootState = ReturnType<typeof rootReducer>

export function makeStore(preloadedState?: Partial<RootState>) {
  return configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefault) => getDefault().concat(api.middleware),
  })
}

export const store = makeStore()

export type AppStore = ReturnType<typeof makeStore>
export type AppDispatch = AppStore['dispatch']
