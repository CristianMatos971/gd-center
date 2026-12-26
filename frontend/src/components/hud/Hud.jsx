import { useShallow } from 'zustand/react/shallow'
import { useGameStore } from '../../store/useGameStore'
import { BuildPanel } from './BuildPanel'
import { DebugPanel } from './DebugPanel'
import { PointerLockOverlay } from './PointerLockOverlay'
import { StatusPanel } from './StatusPanel'
import styles from './Hud.module.css'

export function Hud({ engineRef, onRequestPointerLock }) {
  const { screen, buildMode, pointerLocked } = useGameStore(
    useShallow((s) => ({
      screen: s.screen,
      buildMode: s.buildMode,
      pointerLocked: s.pointerLocked,
    }))
  )

  return (
    <>
      {screen === 'playing' && (
        <>
          <div className={styles.leftStack}>
            <StatusPanel />
            <BuildPanel engineRef={engineRef} />
          </div>
          <DebugPanel />
          {(!buildMode || pointerLocked) && (
            <div className={styles.crosshair} />
          )}
        </>
      )}
      <PointerLockOverlay onRequestPointerLock={onRequestPointerLock} />
    </>
  )
}
