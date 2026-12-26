import { useGameStore } from '../../store/useGameStore'
import styles from './PointerLockOverlay.module.css'

export function PointerLockOverlay({ onRequestPointerLock }) {
  const screen = useGameStore((s) => s.screen)
  const playerName = useGameStore((s) => s.playerName)
  const pointerLocked = useGameStore((s) => s.pointerLocked)
  const buildMode = useGameStore((s) => s.buildMode)

  if (screen === 'connecting') {
    return (
      <div className={styles.overlay}>
        <div className={styles.box}>
          <h2>Conectando ao servidor...</h2>
          <p>Entrando no campus como {playerName}</p>
        </div>
      </div>
    )
  }

  if (buildMode) {
    return null
  }

  if (!pointerLocked) {
    return (
      <div className={styles.overlay} onClick={onRequestPointerLock}>
        <div className={styles.box}>
          <h2>Clique para jogar</h2>
          <p>
            WASD: Mover | Shift: Correr | Espaço: Pular | Mouse: Olhar | B:
            Construir | ESC: Pausar cursor
          </p>
        </div>
      </div>
    )
  }

  return null
}
