import { createSelector, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { RootState } from '../../app/store'

/**
 * Клієнтський стан «Моя добірка майстер-класів»: лише масив ID.
 * Самі майстер-класи (ціна, залишок) живуть у кеші RTK Query, тому в добірці
 * немає застарілих копій серверних даних.
 */
export const MAX_SELECTION = 20

interface SelectionState {
  ids: string[]
}

const initialState: SelectionState = { ids: [] }

export const selectionSlice = createSlice({
  name: 'selection',
  initialState,
  reducers: {
    // Immer: «мутуючий» синтаксис працює з чернеткою, а createSlice повертає новий незмінний стан.
    toggleSelected(state, action: PayloadAction<string>) {
      const index = state.ids.indexOf(action.payload)
      if (index >= 0) state.ids.splice(index, 1)
      else if (state.ids.length < MAX_SELECTION) state.ids.push(action.payload)
    },
    removeSelected(state, action: PayloadAction<string>) {
      state.ids = state.ids.filter((id) => id !== action.payload)
    },
    clearSelection(state) {
      state.ids = []
    },
  },
})

export const { toggleSelected, removeSelected, clearSelection } = selectionSlice.actions

export const selectSelectedIds = (state: RootState) => state.selection.ids
export const selectSelectionCount = (state: RootState) => state.selection.ids.length
export const selectIsSelected = (state: RootState, id: string) => state.selection.ids.includes(id)
/** Мемоізований похідний вигляд: ID у стабільному порядку для відображення. */
export const selectSortedSelectedIds = createSelector([selectSelectedIds], (ids) => [...ids].sort())
