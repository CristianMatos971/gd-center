import { useShallow } from 'zustand/react/shallow'
import { useGameStore } from '../../store/useGameStore'
import styles from './DebugPanel.module.css'

export function DebugPanel() {
  const { debugVisible, debugStats } = useGameStore(
    useShallow((s) => ({
      debugVisible: s.debugVisible,
      debugStats: s.debugStats,
    }))
  )

  if (!debugVisible) {
    return null
  }

  return (
    <div className={styles.panel}>
      <div className={styles.title}>Diagnóstico de Rede / Motor (F3)</div>
      <div>RTT (ping/pong): {debugStats.rtt} ms</div>
      <div>Inputs pendentes: {debugStats.pendingInputs}</div>
      <div>
        Última correção: {debugStats.lastCorrectionDistance.toFixed(4)} m
      </div>
      <div>Tick do servidor: {debugStats.serverTick}</div>
      <div>FPS: {debugStats.fps}</div>
      <div>
        Latência simulada (F4): ±{debugStats.fakeLatencyMs} ms (
        {debugStats.fakeLatencyMs * 2} ms RTT extra)
      </div>
    </div>
  )
}
