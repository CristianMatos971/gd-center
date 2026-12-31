const PING_INTERVAL_MS = 1000

export class NetworkClient {
  constructor(playerName, handlers) {
    this.playerName = playerName
    this.handlers = handlers

    this.ws = null
    this.pingTimerId = null
    this.isDisposed = false
    this.hasWelcomed = false
    this.latestRtt = 0
  }

  connect() {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const wsUrl = `${protocol}//${window.location.host}/ws`
    const ws = new WebSocket(wsUrl)
    this.ws = ws

    ws.addEventListener('open', () => {
      if (this.isDisposed) {
        ws.close()
        return
      }
      this.send({ type: 'join', name: this.playerName })

      this.pingTimerId = window.setInterval(() => {
        if (!this.isDisposed && this.hasWelcomed) {
          this.send({ type: 'ping', t: performance.now() })
        }
      }, PING_INTERVAL_MS)
    })

    ws.addEventListener('message', (event) => {
      if (this.isDisposed) return
      let parsed
      try {
        parsed = JSON.parse(String(event.data))
      } catch {
        return
      }
      this.dispatchMessage(parsed)
    })

    ws.addEventListener('close', () => {
      if (this.isDisposed) return
      this.handlers.onClose?.()
    })

    ws.addEventListener('error', () => {
      if (this.isDisposed) return
      this.handlers.onError?.(this.hasWelcomed)
    })
  }

  send(payload) {
    if (this.isDisposed || this.ws?.readyState !== WebSocket.OPEN) return
    this.ws.send(JSON.stringify(payload))
  }

  sendInput(stepInput) {
    this.send({
      type: 'input',
      seq: stepInput.seq,
      forward: stepInput.forward,
      back: stepInput.back,
      left: stepInput.left,
      right: stepInput.right,
      run: stepInput.run,
      jump: stepInput.jump,
      yaw: stepInput.yaw,
      pitch: stepInput.pitch,
    })
  }

  sendBuildPlace(payload) {
    this.send({
      type: 'build_place',
      kind: payload.kind,
      x: payload.x,
      y: payload.y,
      z: payload.z,
      width: payload.width,
      height: payload.height,
      depth: payload.depth,
      color: payload.color,
    })
  }

  sendBuildUpdate(payload) {
    this.send({
      type: 'build_update',
      id: payload.id,
      x: payload.x,
      y: payload.y,
      z: payload.z,
      width: payload.width,
      height: payload.height,
      depth: payload.depth,
      color: payload.color,
    })
  }

  sendBuildRemove(id) {
    this.send({
      type: 'build_remove',
      id,
    })
  }

  dispatchMessage(msg) {
    switch (msg.type) {
      case 'welcome':
        this.hasWelcomed = true
        this.handlers.onWelcome?.(msg)
        break
      case 'player_joined':
        this.handlers.onPlayerJoined?.(msg)
        break
      case 'player_left':
        this.handlers.onPlayerLeft?.(msg)
        break
      case 'snapshot':
        this.handlers.onSnapshot?.(msg)
        break
      case 'structures_update':
        this.handlers.onStructuresUpdate?.(msg)
        break
      case 'build_rejected':
        this.handlers.onBuildRejected?.(msg)
        break
      case 'pong':
        if (typeof msg.t === 'number') {
          this.latestRtt = Math.max(0, Math.round(performance.now() - msg.t))
        }
        break
      case 'error':
        this.handlers.onServerError?.(msg.message)
        break
    }
  }

  dispose() {
    if (this.isDisposed) return
    this.isDisposed = true

    if (this.pingTimerId !== null) {
      clearInterval(this.pingTimerId)
      this.pingTimerId = null
    }

    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
  }
}
