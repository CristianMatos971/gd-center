import { create } from 'zustand'
import {
  createBuildActions,
  getResetBuildState,
  initialBuildState,
  REJECTION_MESSAGES_PT_BR,
} from './slices/buildSlice'
import {
  createDebugActions,
  getResetDebugState,
  initialDebugState,
} from './slices/debugSlice'
import {
  createSessionActions,
  getResetSessionState,
  initialSessionState,
} from './slices/sessionSlice'

export { REJECTION_MESSAGES_PT_BR }

export const useGameStore = create((set) => ({
  ...initialSessionState,
  ...initialDebugState,
  ...initialBuildState,

  actions: {
    ...createSessionActions(set),
    ...createDebugActions(set),
    ...createBuildActions(set),

    resetToLogin: (errorMessage = null) =>
      set({
        ...getResetSessionState(errorMessage),
        ...getResetDebugState(),
        ...getResetBuildState(),
      }),
  },
}))
