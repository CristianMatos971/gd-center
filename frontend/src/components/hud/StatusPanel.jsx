import { useShallow } from 'zustand/react/shallow'
import { useGameStore } from '../../store/useGameStore'
import styles from './StatusPanel.module.css'

export function StatusPanel() {
  const { playerName, onlinePlayers, buildMode } = useGameStore(
    useShallow((s) => ({
      playerName: s.playerName,
      onlinePlayers: s.onlinePlayers,
      buildMode: s.buildMode,
    }))
  )

  const onlineCount = Object.keys(onlinePlayers).length

  return (
    <div className={styles.panel}>
      <div>
        <span className={styles.label}>Jogador:</span>{' '}
        <strong>{playerName}</strong>
      </div>
      <div>
        <span className={styles.label}>Online:</span>{' '}
        <strong>{onlineCount}</strong>
      </div>
      <div className={styles.hint}>
        B: {buildMode ? 'Sair Construção' : 'Construir'} | F3: Debug | F4:
        Latência
      </div>
    </div>
  )
}
