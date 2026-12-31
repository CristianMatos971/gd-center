import { useGameStore } from '../../store/useGameStore'

const MOUSE_SENSITIVITY = 0.002
const MAX_PITCH = (89 * Math.PI) / 180

export class InputManager {
  constructor(canvasElement, callbacks) {
    this.canvasElement = canvasElement
    this.callbacks = callbacks
    this.buildHandler = null

    this.yaw = 0
    this.pitch = 0

    this.cursorNdcX = 0
    this.cursorNdcY = 0
    this.hasCursorPosition = false

    this.keys = {
      KeyW: false,
      KeyA: false,
      KeyS: false,
      KeyD: false,
      ShiftLeft: false,
      Space: false,
      KeyC: false,
    }

    this.attachListeners()
  }

  get isPointerLocked() {
    return document.pointerLockElement === this.canvasElement
  }

  setBuildHandler(handler) {
    this.buildHandler = handler
  }

  setLookAngles(yaw, pitch) {
    this.yaw = yaw
    this.pitch = pitch
  }

  sampleInput(seq) {
    const locked = this.isPointerLocked && !useGameStore.getState().buildMode
    return {
      seq,
      forward: locked ? this.keys.KeyW : false,
      back: locked ? this.keys.KeyS : false,
      left: locked ? this.keys.KeyA : false,
      right: locked ? this.keys.KeyD : false,
      run: locked ? this.keys.ShiftLeft : false,
      jump: locked ? this.keys.Space : false,
      yaw: this.yaw,
      pitch: this.pitch,
    }
  }

  clearKeys() {
    for (const code of Object.keys(this.keys)) {
      this.keys[code] = false
    }
  }

  requestPointerLock({ allowInBuildMode = false } = {}) {
    if (!allowInBuildMode && useGameStore.getState().buildMode) return
    if (!this.isPointerLocked) {
      this.canvasElement.requestPointerLock?.()
    } else {
      this.callbacks.onPointerLockChange?.(true)
    }
  }

  exitPointerLock() {
    if (this.isPointerLocked) {
      document.exitPointerLock?.()
    }
  }

  togglePointerLock() {
    if (this.isPointerLocked) {
      this.exitPointerLock()
    } else {
      this.requestPointerLock({ allowInBuildMode: true })
    }
  }

  updateCursorNdc(clientX, clientY) {
    const rect = this.canvasElement.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return
    this.cursorNdcX = ((clientX - rect.left) / rect.width) * 2 - 1
    this.cursorNdcY = -((clientY - rect.top) / rect.height) * 2 + 1
    this.hasCursorPosition = true
  }

  getActiveNdc() {
    if (this.isPointerLocked) {
      return { x: 0, y: 0 }
    }
    return {
      x: this.hasCursorPosition ? this.cursorNdcX : 0,
      y: this.hasCursorPosition ? this.cursorNdcY : 0,
    }
  }

  onCanvasClick = () => {
    if (useGameStore.getState().buildMode) return
    this.requestPointerLock()
  }

  onContextMenu = (e) => {
    if (useGameStore.getState().buildMode) {
      e.preventDefault()
    }
  }

  onMouseDown = (e) => {
    if (!useGameStore.getState().buildMode) return
    if (e.target !== this.canvasElement) return
    if (!this.isPointerLocked) {
      this.updateCursorNdc(e.clientX, e.clientY)
    }
    this.buildHandler?.onMouseDown?.(e)
  }

  onMouseUp = (e) => {
    if (!useGameStore.getState().buildMode) return
    this.buildHandler?.onMouseUp?.(e)
  }

  onPointerLockChange = () => {
    const locked = this.isPointerLocked
    if (!locked && !useGameStore.getState().buildMode) {
      this.clearKeys()
    }
    this.callbacks.onPointerLockChange?.(locked)
  }

  onMouseMove = (e) => {
    if (useGameStore.getState().buildMode) {
      if (!this.isPointerLocked) {
        this.updateCursorNdc(e.clientX, e.clientY)
      }
      this.buildHandler?.onMouseMove?.(e, this.isPointerLocked)
      return
    }

    if (!this.isPointerLocked) return
    this.yaw -= e.movementX * MOUSE_SENSITIVITY
    this.pitch = Math.max(
      -MAX_PITCH,
      Math.min(MAX_PITCH, this.pitch - e.movementY * MOUSE_SENSITIVITY)
    )
    this.callbacks.onLookChange?.(this.yaw, this.pitch)
  }

  onKeyDown = (e) => {
    if (e.code === 'F3') {
      e.preventDefault()
      this.callbacks.onToggleDebug?.()
      return
    }

    const store = useGameStore.getState()
    const activeTag = document.activeElement?.tagName
    const isInputFocused = activeTag === 'INPUT' || activeTag === 'TEXTAREA'

    if (
      store.screen === 'playing' &&
      e.code === 'KeyB' &&
      !isInputFocused &&
      !e.ctrlKey &&
      !e.metaKey
    ) {
      e.preventDefault()
      this.buildHandler?.onToggleBuildMode?.()
      return
    }

    if (store.buildMode) {
      if (
        !isInputFocused &&
        !e.ctrlKey &&
        !e.metaKey &&
        e.code in this.keys
      ) {
        if (e.code === 'Space') {
          e.preventDefault()
        }
        this.keys[e.code] = true
        return
      }
      this.buildHandler?.onKeyDown?.(e, isInputFocused)
      return
    }

    if (!this.isPointerLocked) return

    if (e.code in this.keys) {
      if (e.code === 'Space') {
        e.preventDefault()
      }
      this.keys[e.code] = true
    }
  }

  onKeyUp = (e) => {
    if (e.code in this.keys) {
      this.keys[e.code] = false
    }
  }

  onVisibilityChange = () => {
    if (document.visibilityState === 'visible') {
      this.callbacks.onTabVisible?.()
    } else {
      this.clearKeys()
    }
  }

  onWindowBlur = () => {
    this.clearKeys()
    this.buildHandler?.onBlur?.()
  }

  attachListeners() {
    this.canvasElement.addEventListener('click', this.onCanvasClick)
    this.canvasElement.addEventListener('mousedown', this.onMouseDown)
    window.addEventListener('mouseup', this.onMouseUp)
    window.addEventListener('contextmenu', this.onContextMenu)
    document.addEventListener('pointerlockchange', this.onPointerLockChange)
    document.addEventListener('mousemove', this.onMouseMove)
    window.addEventListener('keydown', this.onKeyDown)
    window.addEventListener('keyup', this.onKeyUp)
    document.addEventListener('visibilitychange', this.onVisibilityChange)
    window.addEventListener('blur', this.onWindowBlur)
  }

  dispose() {
    this.buildHandler = null
    this.canvasElement.removeEventListener('click', this.onCanvasClick)
    this.canvasElement.removeEventListener('mousedown', this.onMouseDown)
    window.removeEventListener('mouseup', this.onMouseUp)
    window.removeEventListener('contextmenu', this.onContextMenu)
    document.removeEventListener('pointerlockchange', this.onPointerLockChange)
    document.removeEventListener('mousemove', this.onMouseMove)
    window.removeEventListener('keydown', this.onKeyDown)
    window.removeEventListener('keyup', this.onKeyUp)
    document.removeEventListener('visibilitychange', this.onVisibilityChange)
    window.removeEventListener('blur', this.onWindowBlur)

    this.exitPointerLock()
  }
}
