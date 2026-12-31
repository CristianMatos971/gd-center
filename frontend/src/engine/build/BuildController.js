import { useGameStore } from '../../store/useGameStore'
import { BuildDragController } from './BuildDragController'
import { BuildHistory } from './BuildHistory'
import { BuildRaycaster, roundCoord } from './BuildRaycaster'
import { BuildShortcutRouter } from './BuildShortcutRouter'
import { BuildVisuals } from './BuildVisuals'
import { FreeCameraController } from './FreeCameraController'

const UPDATE_DEBOUNCE_MS = 200

export class BuildController {
  constructor({
    sceneManager,
    groundMesh,
    structureManager,
    localPlayer,
    inputManager,
    networkClient,
    mapData,
  }) {
    this.sceneManager = sceneManager
    this.groundMesh = groundMesh
    this.structureManager = structureManager
    this.localPlayer = localPlayer
    this.inputManager = inputManager
    this.networkClient = networkClient
    this.mapData = mapData

    this.freeCamera = new FreeCameraController()
    this.raycaster = new BuildRaycaster()
    this.visuals = new BuildVisuals(sceneManager.scene)
    this.drag = new BuildDragController()
    this.shortcutRouter = new BuildShortcutRouter(this)
    this.history = new BuildHistory(networkClient, (historyState) => {
      useGameStore.getState().actions.setHistoryState(historyState)
    })

    this.verticalOffset = 0
    this.lastPlacement = null
    this.debounceTimerId = null
    this.pendingPositionOverride = null
    this.openColorPickerCallback = null

    this.inputManager.setBuildHandler(this.shortcutRouter)
  }

  get isActive() {
    return useGameStore.getState().buildMode
  }

  setOpenColorPickerCallback(fn) {
    this.openColorPickerCallback = fn
  }

  openColorPicker() {
    this.openColorPickerCallback?.()
  }

  toggleBuildMode() {
    if (this.isActive) {
      this.exitBuildMode()
    } else {
      this.enterBuildMode()
    }
  }

  enterBuildMode() {
    const store = useGameStore.getState()
    if (store.screen !== 'playing' || store.buildMode) return

    this.inputManager.clearKeys()
    this.drag.cancel(this.structureManager)
    this.verticalOffset = 0

    const eyePos = this.localPlayer.getInterpolatedEyePosition(1.0)
    this.freeCamera.enter(
      eyePos,
      this.inputManager.yaw,
      this.inputManager.pitch,
      this.mapData.build.maxY
    )

    this.inputManager.requestPointerLock({ allowInBuildMode: true })
    store.actions.setBuildMode(true)
  }

  exitBuildMode() {
    const store = useGameStore.getState()
    if (!store.buildMode) return

    this.cancelDrag()
    this.clearPendingDebounce()
    this.inputManager.clearKeys()
    this.verticalOffset = 0
    this.lastPlacement = null
    this.visuals.hideAll()

    if (store.screen === 'playing') {
      this.inputManager.requestPointerLock({ allowInBuildMode: true })
    } else {
      this.inputManager.exitPointerLock()
    }

    this.inputManager.setLookAngles(
      this.freeCamera.frozenPlayerYaw,
      this.freeCamera.frozenPlayerPitch
    )
    this.localPlayer.updateCamera(
      this.sceneManager.camera,
      this.freeCamera.frozenPlayerYaw,
      this.freeCamera.frozenPlayerPitch,
      1.0
    )

    store.actions.setBuildMode(false)
  }

  toggleFreeLook() {
    if (!this.isActive) return
    this.inputManager.togglePointerLock()
  }

  clearSelection() {
    this.cancelDrag()
    this.clearPendingDebounce()
    useGameStore.getState().actions.setSelectedStructure(null)
  }

  selectKind(kind) {
    this.cancelDrag()
    this.verticalOffset = 0
    useGameStore.getState().actions.selectBuildKind(kind)
  }

  adjustVertical(delta) {
    const hasSelection = Boolean(useGameStore.getState().selectedStructureId)
    if (this.drag.isActive || !hasSelection) {
      this.verticalOffset = roundCoord(this.verticalOffset + delta)
    } else {
      this.nudgeSelectedStructure(0, delta, 0)
    }
  }

  cancelDrag() {
    const restored = this.drag.cancel(this.structureManager)
    if (!restored) return
    const store = useGameStore.getState()
    if (store.selectedStructureId === restored.id) {
      store.actions.setSelectedStructurePos({
        x: restored.x,
        y: restored.y,
        z: restored.z,
      })
    }
  }

  samplePlayerInput() {
    return this.freeCamera.buildFrozenIdleInput()
  }

  updateFrame(dt) {
    if (!this.isActive) {
      this.visuals.hideAll()
      return
    }

    this.freeCamera.update(
      dt,
      this.inputManager.keys,
      this.mapData.bounds,
      this.mapData.build.maxY
    )
    this.freeCamera.applyToCamera(this.sceneManager.camera)

    const store = useGameStore.getState()
    const ndc = this.inputManager.getActiveNdc()

    this.drag.checkCameraMoved(this.freeCamera)

    if (this.drag.isDragging) {
      const dragPos = this.drag.computePosition({
        camera: this.sceneManager.camera,
        ndc,
        groundMesh: this.groundMesh,
        structureManager: this.structureManager,
        raycaster: this.raycaster,
        draftSize: store.draftSize,
        mapData: this.mapData,
        verticalOffset: this.verticalOffset,
      })
      if (dragPos) {
        store.actions.setSelectedStructurePos(dragPos)
        this.visuals.updateGhost(dragPos, store.draftSize, store.draftColor, true)
        this.visuals.updateSelectionHighlight(
          { ...dragPos, ...store.draftSize },
          true
        )
      }
      return
    }

    this.lastPlacement = this.raycaster.computePlacement(
      this.sceneManager.camera,
      ndc.x,
      ndc.y,
      this.groundMesh,
      this.structureManager.getMeshes(),
      store.draftSize,
      this.mapData.build.grid,
      this.mapData.ground.y,
      this.verticalOffset
    )

    const showGhost = this.lastPlacement !== null && !store.selectedStructureId
    this.visuals.updateGhost(
      this.lastPlacement,
      store.draftSize,
      store.draftColor,
      showGhost
    )

    const selected = store.selectedStructureId
      ? this.structureManager.getById(store.selectedStructureId)
      : null
    this.visuals.updateSelectionHighlight(selected, Boolean(selected))
  }

  handleMouseDown(e) {
    const ndc = this.inputManager.getActiveNdc()
    const store = useGameStore.getState()

    if (e.button === 0) {
      if (e.altKey) {
        const pickedId = this.pickStructureIdAt(ndc)
        if (pickedId) {
          this.copyStructure(this.structureManager.getById(pickedId))
        }
        return
      }

      if (store.selectedStructureId) {
        const hit = this.pickStructureHitAt(ndc)
        if (hit && hit.structureId === store.selectedStructureId) {
          const selected = this.structureManager.getById(hit.structureId)
          if (selected) {
            this.clearPendingDebounce()
            this.verticalOffset = 0
            this.drag.start(0, selected, hit, e.clientX, e.clientY, this.freeCamera)
            return
          }
        }
      }

      this.placeStructureAtNdc(ndc)
      return
    }

    if (e.button === 2) {
      e.preventDefault()
      this.cancelDrag()
      this.clearPendingDebounce()

      const hit = this.pickStructureHitAt(ndc)
      const picked = hit ? this.structureManager.getById(hit.structureId) : null

      if (picked) {
        store.actions.setSelectedStructure(picked)
        this.verticalOffset = 0
        this.drag.start(2, picked, hit, e.clientX, e.clientY, this.freeCamera)
      } else {
        store.actions.setSelectedStructure(null)
      }
    }
  }

  handleMouseUp(e) {
    const result = this.drag.finish(e.button)
    if (!result) return

    this.verticalOffset = 0

    if (result.action === 'commit') {
      const store = useGameStore.getState()
      const updatedPayload = {
        id: result.initial.id,
        kind: result.initial.kind,
        x: result.targetPos.x,
        y: result.targetPos.y,
        z: result.targetPos.z,
        width: store.draftSize.width,
        height: store.draftSize.height,
        depth: store.draftSize.depth,
        color: store.draftColor,
      }
      store.actions.setSelectedStructure(updatedPayload)
      this.history.recordUpdate(result.initial, updatedPayload)
      this.networkClient.sendBuildUpdate(updatedPayload)
    } else if (result.action === 'restore') {
      this.structureManager.restoreAllPositions()
    } else if (result.action === 'place') {
      this.placeStructureAtNdc(this.inputManager.getActiveNdc())
    }
  }

  handleMouseMove(e, isPointerLocked) {
    if (isPointerLocked) {
      this.freeCamera.applyLookDelta(e.movementX, e.movementY)
      this.freeCamera.applyToCamera(this.sceneManager.camera)
    }
    this.drag.onMouseMove(e, isPointerLocked)
  }

  placeStructureAtNdc(ndc) {
    const store = useGameStore.getState()
    const placement = this.raycaster.computePlacement(
      this.sceneManager.camera,
      ndc.x,
      ndc.y,
      this.groundMesh,
      this.structureManager.getMeshes(),
      store.draftSize,
      this.mapData.build.grid,
      this.mapData.ground.y,
      this.verticalOffset
    )
    if (!placement) return

    const payload = {
      kind: store.selectedKind,
      x: placement.x,
      y: placement.y,
      z: placement.z,
      width: store.draftSize.width,
      height: store.draftSize.height,
      depth: store.draftSize.depth,
      color: store.draftColor,
    }
    this.history.recordPendingPlace(payload)
    this.networkClient.sendBuildPlace(payload)
  }

  handleStructuresUpdate(msg) {
    this.history.handleStructuresAdded(msg.added || [])

    const store = useGameStore.getState()
    if (store.selectedStructureId && Array.isArray(msg.updated)) {
      const updatedSelected = msg.updated.find(
        (s) => s.id === store.selectedStructureId
      )
      if (updatedSelected && this.debounceTimerId === null) {
        store.actions.setSelectedStructure(updatedSelected)
      }
    }
  }

  handleBuildRejected() {
    this.structureManager.restoreAllPositions()
    const store = useGameStore.getState()
    if (store.selectedStructureId) {
      const authoritative = this.structureManager.getById(
        store.selectedStructureId
      )
      if (authoritative) {
        store.actions.setSelectedStructure(authoritative)
      }
    }
    this.history.handleRejected()
  }

  handleStructureRemoved(removedId) {
    const store = useGameStore.getState()
    if (store.selectedStructureId === removedId) {
      this.clearPendingDebounce()
      store.actions.setSelectedStructure(null)
    }
  }

  undo() {
    this.cancelDrag()
    this.clearPendingDebounce()
    this.history.undo()
  }

  redo() {
    this.cancelDrag()
    this.clearPendingDebounce()
    this.history.redo()
  }

  copyStructure(structure) {
    if (!structure) return
    this.cancelDrag()
    this.clearPendingDebounce()
    this.verticalOffset = 0
    useGameStore.getState().actions.copyStructureToDraft(structure)
  }

  copyHoveredOrSelectedStructure() {
    const store = useGameStore.getState()
    const targetId =
      store.selectedStructureId ||
      this.pickStructureIdAt(this.inputManager.getActiveNdc())
    if (targetId) {
      this.copyStructure(this.structureManager.getById(targetId))
    }
  }

  rotate90() {
    const store = useGameStore.getState()
    const { width, height, depth } = store.draftSize
    const nextSize = { width: depth, height, depth: width }
    store.actions.setDraftSize(nextSize)

    if (store.selectedStructureId) {
      this.scheduleSelectedUpdate(null, nextSize, store.draftColor)
    }
  }

  removeSelectedOrHoveredStructure() {
    this.cancelDrag()
    const store = useGameStore.getState()
    const targetId =
      store.selectedStructureId ||
      this.pickStructureIdAt(this.inputManager.getActiveNdc())
    if (!targetId) return

    const existing = this.structureManager.getById(targetId)
    this.clearPendingDebounce()
    if (store.selectedStructureId === targetId) {
      store.actions.setSelectedStructure(null)
    }
    if (existing) {
      this.history.recordRemove(existing)
    }
    this.networkClient.sendBuildRemove(targetId)
  }

  nudgeSelectedStructure(dx, dy, dz) {
    const store = useGameStore.getState()
    const current = this.getSelectedStructure(store)
    if (!current) return

    const basePos = this.getPendingBasePos(current)
    const minY = this.mapData.ground.y + store.draftSize.height * 0.5
    const nextPos = {
      x: roundCoord(basePos.x + dx),
      y: roundCoord(Math.max(minY, basePos.y + dy)),
      z: roundCoord(basePos.z + dz),
    }
    this.applySelectedPositionPreview(current.id, nextPos, store)
  }

  updateSelectedPositionField(axis, rawValue) {
    const parsed = Number(rawValue)
    if (!Number.isFinite(parsed)) return

    const store = useGameStore.getState()
    const current = this.getSelectedStructure(store)
    if (!current) return

    const nextPos = {
      ...this.getPendingBasePos(current),
      [axis]: roundCoord(parsed),
    }
    this.applySelectedPositionPreview(current.id, nextPos, store)
  }

  updateDraftDimension(field, rawValue) {
    const parsed = Number(rawValue)
    if (!Number.isFinite(parsed)) return

    const { minSize, maxSize } = this.mapData.build
    const clamped = roundCoord(Math.max(minSize, Math.min(maxSize, parsed)))

    const store = useGameStore.getState()
    const nextSize = { ...store.draftSize, [field]: clamped }
    store.actions.setDraftSize({ [field]: clamped })

    if (store.selectedStructureId) {
      this.scheduleSelectedUpdate(null, nextSize, store.draftColor)
    }
  }

  updateDraftColor(nextColor) {
    if (typeof nextColor !== 'string') return
    const store = useGameStore.getState()
    store.actions.setDraftColor(nextColor)

    if (store.selectedStructureId) {
      this.scheduleSelectedUpdate(null, store.draftSize, nextColor)
    }
  }

  getSelectedStructure(store) {
    if (!store.selectedStructureId) return null
    return this.structureManager.getById(store.selectedStructureId)
  }

  getPendingBasePos(current) {
    return (
      this.pendingPositionOverride || {
        x: current.x,
        y: current.y,
        z: current.z,
      }
    )
  }

  applySelectedPositionPreview(id, nextPos, store) {
    this.pendingPositionOverride = nextPos
    this.structureManager.setTemporaryPosition(id, nextPos)
    store.actions.setSelectedStructurePos(nextPos)
    this.scheduleSelectedUpdate(nextPos, store.draftSize, store.draftColor)
  }

  pickStructureHitAt(ndc) {
    return this.raycaster.pickStructureHit(
      this.sceneManager.camera,
      ndc.x,
      ndc.y,
      this.structureManager.getMeshes()
    )
  }

  pickStructureIdAt(ndc) {
    return this.raycaster.pickStructureId(
      this.sceneManager.camera,
      ndc.x,
      ndc.y,
      this.structureManager.getMeshes()
    )
  }

  scheduleSelectedUpdate(positionOverride, size, color) {
    this.clearPendingDebounce()
    if (positionOverride) {
      this.pendingPositionOverride = positionOverride
    }

    this.debounceTimerId = window.setTimeout(() => {
      this.debounceTimerId = null
      const store = useGameStore.getState()
      if (!store.buildMode) return
      const current = this.getSelectedStructure(store)
      if (!current) return

      const targetPos = this.getPendingBasePos(current)
      this.pendingPositionOverride = null

      const updatedPayload = {
        id: current.id,
        kind: current.kind,
        x: targetPos.x,
        y: targetPos.y,
        z: targetPos.z,
        width: size.width,
        height: size.height,
        depth: size.depth,
        color,
      }
      this.history.recordUpdate(current, updatedPayload)
      this.networkClient.sendBuildUpdate(updatedPayload)
    }, UPDATE_DEBOUNCE_MS)
  }

  clearPendingDebounce() {
    if (this.debounceTimerId !== null) {
      clearTimeout(this.debounceTimerId)
      this.debounceTimerId = null
    }
    this.pendingPositionOverride = null
  }

  dispose() {
    this.inputManager.setBuildHandler(null)
    this.cancelDrag()
    this.clearPendingDebounce()
    this.history.clear()
    this.openColorPickerCallback = null
    this.visuals.dispose()
  }
}
