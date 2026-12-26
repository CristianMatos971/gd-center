import { useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useGameStore } from '../store/useGameStore'
import styles from './LoginScreen.module.css'

const MAX_NAME_LENGTH = 32

export function LoginScreen() {
  const { screen, playerName, errorMessage } = useGameStore(
    useShallow((s) => ({
      screen: s.screen,
      playerName: s.playerName,
      errorMessage: s.errorMessage,
    }))
  )

  const {
    setPlayerName,
    setMapData,
    setScreen,
    setConnectionStatus,
    setErrorMessage,
    resetToLogin,
  } = useGameStore((s) => s.actions)

  const [isFetchingMap, setIsFetchingMap] = useState(false)

  const handlePlay = async (e) => {
    e.preventDefault()
    const trimmed = playerName.trim()
    if (trimmed.length < 1 || trimmed.length > MAX_NAME_LENGTH) {
      setErrorMessage(
        `O nome deve ter entre 1 e ${MAX_NAME_LENGTH} caracteres.`
      )
      return
    }

    setErrorMessage(null)
    setIsFetchingMap(true)

    try {
      const response = await fetch('/api/map', { cache: 'no-store' })
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`)
      }
      const data = await response.json()
      setPlayerName(trimmed)
      setMapData(data)
      setConnectionStatus('connecting')
      setScreen('connecting')
    } catch {
      setErrorMessage(
        'Falha ao carregar o mapa do servidor. Verifique se o backend está rodando.'
      )
    } finally {
      setIsFetchingMap(false)
    }
  }

  return (
    <div className={styles.backdrop}>
      <div className={styles.card}>
        <h1>GD Center</h1>
        <p className={styles.subtitle}>Campus UFGD — Multiplayer 3D</p>

        {errorMessage && (
          <div className={styles.errorBanner} role="alert">
            <span>{errorMessage}</span>
            {screen === 'error' && (
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={() => resetToLogin(null)}
              >
                Voltar ao início
              </button>
            )}
          </div>
        )}

        {screen === 'login' && (
          <form onSubmit={handlePlay} className={styles.form}>
            <label htmlFor="player-name">Seu nome</label>
            <input
              id="player-name"
              type="text"
              maxLength={MAX_NAME_LENGTH}
              placeholder={`Digite seu nome (máx. ${MAX_NAME_LENGTH})`}
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              disabled={isFetchingMap}
              autoFocus
            />
            <button
              type="submit"
              className={styles.playButton}
              disabled={isFetchingMap || playerName.trim().length === 0}
            >
              {isFetchingMap ? 'CARREGANDO...' : 'JOGAR'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
