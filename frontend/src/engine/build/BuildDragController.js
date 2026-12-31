const DRAG_THRESHOLD_PX = 6
const CAMERA_DRAG_THRESHOLD = 0.05

export class BuildDragController {
  constructor() {
    this.state = null
  }

  get isActive() {
    return this.state !== null
  }

  get isDragging() {
    return Boolean(this.state && this.state.hasMoved)
  }

  start(button, structure, hit, clientX, clientY, freeCamera) {
    this.state = {
      button,
      structureId: structure.id,
      initialStructure: { ...structure },
      hitY: hit.point.y,
      grabDistance: hit.distance,
      offsetX: structure.x - hit.point.x,
      offsetZ: structure.z - hit.point.z,
      startX: clientX,
      startY: clientY,
      movedDist: 0,
      startCamX: freeCamera.x,
      startCamY: freeCamera.y,
      startCamZ: freeCamera.z,
      hasMoved: false,
      targetPos: { x: structure.x, y: structure.y, z: structure.z },
    }
  }

  onMouseMove(e, isPointerLocked) {
    if (!this.state || this.state.hasMoved) return

    if (isPointerLocked) {
      this.state.movedDist += Math.hypot(e.movementX || 0, e.movementY || 0)
      if (this.state.movedDist >= DRAG_THRESHOLD_PX) {
        this.state.hasMoved = true
      }
      return
    }

    const dist = Math.hypot(
      e.clientX - this.state.startX,
      e.clientY - this.state.startY
    )
    if (dist >= DRAG_THRESHOLD_PX) {
      this.state.hasMoved = true
    }
  }

  checkCameraMoved(freeCamera) {
    if (!this.state || this.state.hasMoved) return
    const camMoved = Math.hypot(
      freeCamera.x - this.state.startCamX,
      freeCamera.y - this.state.startCamY,
      freeCamera.z - this.state.startCamZ
    )
    if (camMoved > CAMERA_DRAG_THRESHOLD) {
      this.state.hasMoved = true
    }
  }

  computePosition({
    camera,
    ndc,
    groundMesh,
    structureManager,
    raycaster,
    draftSize,
    mapData,
    verticalOffset,
  }) {
    if (!this.state) return null

    const excludedMesh = structureManager.getMeshById(this.state.structureId)
    const placementPos = raycaster.computePlacement(
      camera,
      ndc.x,
      ndc.y,
      groundMesh,
      structureManager.getMeshes(),
      draftSize,
      mapData.build.grid,
      mapData.ground.y,
      verticalOffset,
      excludedMesh
    )

    const dragPos =
      placementPos ||
      raycaster.computeDragPosition(
        camera,
        ndc.x,
        ndc.y,
        this.state,
        draftSize,
        mapData.build.grid,
        mapData.bounds,
        mapData.ground.y,
        mapData.build.maxY,
        verticalOffset
      )

    this.state.targetPos = dragPos
    structureManager.setTemporaryPosition(this.state.structureId, dragPos)
    return dragPos
  }

  finish(button) {
    if (!this.state || button !== this.state.button) return null

    const drag = this.state
    this.state = null

    if (drag.hasMoved && drag.targetPos) {
      const initial = drag.initialStructure
      const posChanged =
        drag.targetPos.x !== initial.x ||
        drag.targetPos.y !== initial.y ||
        drag.targetPos.z !== initial.z

      if (posChanged) {
        return { action: 'commit', initial, targetPos: drag.targetPos }
      }
      return { action: 'restore' }
    }

    if (!drag.hasMoved && drag.button === 0) {
      return { action: 'place' }
    }

    return null
  }

  cancel(structureManager) {
    if (!this.state) return null
    const wasMoved = this.state.hasMoved
    const initial = this.state.initialStructure
    this.state = null
    if (!wasMoved) return null

    structureManager.restoreAllPositions()
    return initial
  }
}
