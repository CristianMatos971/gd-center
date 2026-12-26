import { getDefaultDraftState } from './buildSlice'

export const initialSessionState = {
  screen: 'login',
  playerName: '',
  playerId: null,
  mapData: null,
  connectionStatus: 'disconnected',
  errorMessage: null,
  pointerLocked: false,
  onlinePlayers: {},
}

export const getResetSessionState = (errorMessage = null) => ({
  screen: errorMessage ? 'error' : 'login',
  playerId: null,
  connectionStatus: 'disconnected',
  errorMessage,
  pointerLocked: false,
  onlinePlayers: {},
})

export const createSessionActions = (set) => ({
  setPlayerName: (playerName) => set({ playerName }),

  setScreen: (screen) => set({ screen }),

  setMapData: (mapData) =>
    set({
      mapData,
      ...getDefaultDraftState(mapData),
    }),

  setConnectionStatus: (connectionStatus) => set({ connectionStatus }),

  setErrorMessage: (errorMessage) => set({ errorMessage }),

  setPointerLocked: (pointerLocked) => set({ pointerLocked }),

  setPlayerId: (playerId) => set({ playerId }),

  setOnlinePlayers: (onlinePlayers) => set({ onlinePlayers }),

  upsertOnlinePlayer: (id, name) =>
    set((state) => ({
      onlinePlayers: { ...state.onlinePlayers, [id]: name },
    })),

  removeOnlinePlayer: (id) =>
    set((state) => {
      const next = { ...state.onlinePlayers }
      delete next[id]
      return { onlinePlayers: next }
    }),
})
