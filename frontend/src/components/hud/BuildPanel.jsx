import { useEffect, useRef } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useGameStore } from '../../store/useGameStore'
import styles from './BuildPanel.module.css'

const KIND_LABELS = [
  { key: 'wall', label: 'Parede', shortcut: '1' },
  { key: 'floor', label: 'Piso', shortcut: '2' },
  { key: 'block', label: 'Bloco', shortcut: '3' },
]

export function BuildPanel({ engineRef }) {
  const {
    mapData,
    buildMode,
    selectedKind,
    draftSize,
    draftColor,
    selectedStructureId,
    selectedStructurePos,
    rejectionToast,
    canUndo,
    canRedo,
    pointerLocked,
  } = useGameStore(
    useShallow((s) => ({
      mapData: s.mapData,
      buildMode: s.buildMode,
      selectedKind: s.selectedKind,
      draftSize: s.draftSize,
      draftColor: s.draftColor,
      selectedStructureId: s.selectedStructureId,
      selectedStructurePos: s.selectedStructurePos,
      rejectionToast: s.rejectionToast,
      canUndo: s.canUndo,
      canRedo: s.canRedo,
      pointerLocked: s.pointerLocked,
    }))
  )

  const { selectBuildKind, clearRejectionToast } = useGameStore(
    (s) => s.actions
  )

  const colorInputRef = useRef(null)

  useEffect(() => {
    const ctrl = engineRef?.current?.buildController
    if (!ctrl) return
    ctrl.setOpenColorPickerCallback(() => {
      const input = colorInputRef.current
      if (!input) return
      if (typeof input.showPicker === 'function') {
        try {
          input.showPicker()
          return
        } catch {
          input.click()
          return
        }
      }
      input.click()
    })
    return () => {
      ctrl.setOpenColorPickerCallback(null)
    }
  }, [engineRef, buildMode])

  useEffect(() => {
    if (!rejectionToast) return
    const timer = window.setTimeout(() => {
      clearRejectionToast()
    }, 2600)
    return () => clearTimeout(timer)
  }, [rejectionToast, clearRejectionToast])

  if (!buildMode || !mapData?.build) {
    return null
  }

  const { grid, minSize, maxSize } = mapData.build
  const getBuildCtrl = () => engineRef?.current?.buildController

  return (
    <>
      {rejectionToast && (
        <div className={styles.toast} role="status">
          {rejectionToast.message}
        </div>
      )}

      <div className={styles.panel}>
        <div className={styles.header}>
          <span className={styles.title}>Modo Construção</span>
          <button
            type="button"
            className={`${styles.button} ${styles.exitButton}`}
            onClick={() => getBuildCtrl()?.exitBuildMode()}
          >
            Sair (B)
          </button>
        </div>

        <div className={styles.buttonRow}>
          <button
            type="button"
            className={`${styles.button} ${pointerLocked ? styles.active : ''}`}
            onClick={() => getBuildCtrl()?.toggleFreeLook()}
          >
            Free Look (F): {pointerLocked ? 'Ativo' : 'Livre'}
          </button>
          <button
            type="button"
            className={styles.button}
            disabled={!canUndo}
            onClick={() => getBuildCtrl()?.undo()}
          >
            Desfazer
          </button>
          <button
            type="button"
            className={styles.button}
            disabled={!canRedo}
            onClick={() => getBuildCtrl()?.redo()}
          >
            Refazer
          </button>
        </div>

        <div className={styles.section}>
          <span className={styles.sectionLabel}>
            Tipo para Colocar (1 / 2 / 3)
          </span>
          <div className={styles.buttonRow}>
            {KIND_LABELS.map((item) => (
              <button
                key={item.key}
                type="button"
                className={`${styles.button} ${
                  !selectedStructureId && selectedKind === item.key
                    ? styles.active
                    : ''
                }`}
                onClick={() => {
                  const ctrl = getBuildCtrl()
                  if (ctrl) {
                    ctrl.verticalOffset = 0
                  }
                  selectBuildKind(item.key)
                }}
              >
                {item.label} ({item.shortcut})
              </button>
            ))}
          </div>
        </div>

        {selectedStructureId && selectedStructurePos && (
          <div className={styles.section}>
            <span className={styles.sectionLabel}>
              Posição do Objeto (Arraste ou Setas/PgUp/PgDn)
            </span>
            <div className={styles.dimensionsGrid}>
              <label className={styles.field}>
                <span>X</span>
                <input
                  type="number"
                  step={grid}
                  value={selectedStructurePos.x}
                  onChange={(e) =>
                    getBuildCtrl()?.updateSelectedPositionField(
                      'x',
                      e.target.value
                    )
                  }
                />
              </label>
              <label className={styles.field}>
                <span>Y</span>
                <input
                  type="number"
                  step={grid}
                  value={selectedStructurePos.y}
                  onChange={(e) =>
                    getBuildCtrl()?.updateSelectedPositionField(
                      'y',
                      e.target.value
                    )
                  }
                />
              </label>
              <label className={styles.field}>
                <span>Z</span>
                <input
                  type="number"
                  step={grid}
                  value={selectedStructurePos.z}
                  onChange={(e) =>
                    getBuildCtrl()?.updateSelectedPositionField(
                      'z',
                      e.target.value
                    )
                  }
                />
              </label>
            </div>
          </div>
        )}

        <div className={styles.section}>
          <span className={styles.sectionLabel}>Dimensões (m)</span>
          <div className={styles.dimensionsGrid}>
            <label className={styles.field}>
              <span>Largura</span>
              <input
                type="number"
                step={grid}
                min={minSize}
                max={maxSize}
                value={draftSize.width}
                onChange={(e) =>
                  getBuildCtrl()?.updateDraftDimension('width', e.target.value)
                }
              />
            </label>
            <label className={styles.field}>
              <span>Altura</span>
              <input
                type="number"
                step={grid}
                min={minSize}
                max={maxSize}
                value={draftSize.height}
                onChange={(e) =>
                  getBuildCtrl()?.updateDraftDimension('height', e.target.value)
                }
              />
            </label>
            <label className={styles.field}>
              <span>Profund.</span>
              <input
                type="number"
                step={grid}
                min={minSize}
                max={maxSize}
                value={draftSize.depth}
                onChange={(e) =>
                  getBuildCtrl()?.updateDraftDimension('depth', e.target.value)
                }
              />
            </label>
          </div>
        </div>

        <div className={`${styles.section} ${styles.inlineRow}`}>
          <label className={styles.colorLabel}>
            <span>Cor (X)</span>
            <input
              ref={colorInputRef}
              type="color"
              value={draftColor}
              onChange={(e) => getBuildCtrl()?.updateDraftColor(e.target.value)}
            />
          </label>

          <button
            type="button"
            className={styles.button}
            onClick={() => getBuildCtrl()?.rotate90()}
          >
            Girar 90° (R)
          </button>

          <button
            type="button"
            className={styles.button}
            onClick={() => getBuildCtrl()?.copyHoveredOrSelectedStructure()}
          >
            Copiar (G)
          </button>

          <button
            type="button"
            className={`${styles.button} ${styles.dangerButton}`}
            onClick={() => getBuildCtrl()?.removeSelectedOrHoveredStructure()}
          >
            Remover (Q)
          </button>
        </div>

        <div className={styles.shortcuts}>
          <div>
            <strong>Mouse Esq:</strong> Colocar |{' '}
            <strong>Mouse Dir:</strong> Selecionar / Arrastar
          </div>
          <div>
            <strong>F:</strong> Free Look | <strong>Q:</strong> Remover |{' '}
            <strong>X:</strong> Cor | <strong>R:</strong> Girar |{' '}
            <strong>G:</strong> Copiar
          </div>
          <div>
            <strong>WASD/Espaço/C/Shift:</strong> Voar |{' '}
            <strong>Setas/PgUp/PgDn:</strong> Mover
          </div>
        </div>
      </div>
    </>
  )
}
