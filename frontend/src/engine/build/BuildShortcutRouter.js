import { useGameStore } from '../../store/useGameStore'

export class BuildShortcutRouter {
  constructor(controller) {
    this.controller = controller
  }

  onToggleBuildMode() {
    this.controller.toggleBuildMode()
  }

  onMouseDown(e) {
    this.controller.handleMouseDown(e)
  }

  onMouseUp(e) {
    this.controller.handleMouseUp(e)
  }

  onMouseMove(e, isPointerLocked) {
    this.controller.handleMouseMove(e, isPointerLocked)
  }

  onBlur() {
    this.controller.cancelDrag()
  }

  onKeyDown(e, isInputFocused) {
    if (e.code === 'Escape') {
      if (isInputFocused) {
        document.activeElement.blur()
      }
      this.controller.clearSelection()
      return
    }

    if (isInputFocused) return

    if (e.ctrlKey || e.metaKey) {
      if (e.code === 'KeyZ') {
        e.preventDefault()
        if (e.shiftKey) {
          this.controller.redo()
        } else {
          this.controller.undo()
        }
      } else if (e.code === 'KeyY') {
        e.preventDefault()
        this.controller.redo()
      } else if (e.code === 'KeyC') {
        e.preventDefault()
        this.controller.copyHoveredOrSelectedStructure()
      }
      return
    }

    const grid = this.controller.mapData.build.grid
    const hasSelection = Boolean(useGameStore.getState().selectedStructureId)

    switch (e.code) {
      case 'KeyF':
        e.preventDefault()
        this.controller.toggleFreeLook()
        break
      case 'KeyX':
        e.preventDefault()
        this.controller.openColorPicker()
        break
      case 'Digit1':
        this.controller.selectKind('wall')
        break
      case 'Digit2':
        this.controller.selectKind('floor')
        break
      case 'Digit3':
        this.controller.selectKind('block')
        break
      case 'KeyQ':
      case 'Delete':
        e.preventDefault()
        this.controller.removeSelectedOrHoveredStructure()
        break
      case 'KeyR':
        this.controller.rotate90()
        break
      case 'KeyG':
        this.controller.copyHoveredOrSelectedStructure()
        break
      case 'ArrowUp':
        if (hasSelection) {
          e.preventDefault()
          this.controller.nudgeSelectedStructure(0, 0, -grid)
        }
        break
      case 'ArrowDown':
        if (hasSelection) {
          e.preventDefault()
          this.controller.nudgeSelectedStructure(0, 0, grid)
        }
        break
      case 'ArrowLeft':
        if (hasSelection) {
          e.preventDefault()
          this.controller.nudgeSelectedStructure(-grid, 0, 0)
        }
        break
      case 'ArrowRight':
        if (hasSelection) {
          e.preventDefault()
          this.controller.nudgeSelectedStructure(grid, 0, 0)
        }
        break
      case 'PageUp':
        e.preventDefault()
        this.controller.adjustVertical(grid)
        break
      case 'PageDown':
        e.preventDefault()
        this.controller.adjustVertical(-grid)
        break
    }
  }
}
