export const initialDebugStats = {
  rtt: 0,
  pendingInputs: 0,
  lastCorrectionDistance: 0,
  serverTick: 0,
  fps: 0,
  fakeLatencyMs: 0,
}

export const initialDebugState = {
  debugVisible: false,
  debugStats: { ...initialDebugStats },
}

export const getResetDebugState = () => ({
  debugStats: { ...initialDebugStats },
})

export const createDebugActions = (set) => ({
  toggleDebugVisible: () =>
    set((state) => ({ debugVisible: !state.debugVisible })),

  updateDebugStats: (partial) =>
    set((state) => ({
      debugStats: { ...state.debugStats, ...partial },
    })),
})
