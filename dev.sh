#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LOG_DIR="$ROOT_DIR/logs"
mkdir -p "$LOG_DIR"

BACKEND_PID=""
FRONTEND_PID=""
STOP_DB=false

for arg in "$@"; do
  case "$arg" in
    --stop-db)
      STOP_DB=true
      ;;
  esac
done

cleanup() {
  trap - INT TERM EXIT
  echo ""
  echo "Stopping GD Center services..."

  if [[ -n "$FRONTEND_PID" ]] && kill -0 "$FRONTEND_PID" 2>/dev/null; then
    kill -TERM -- -"$FRONTEND_PID" 2>/dev/null || kill -TERM "$FRONTEND_PID" 2>/dev/null || true
  fi

  if [[ -n "$BACKEND_PID" ]] && kill -0 "$BACKEND_PID" 2>/dev/null; then
    kill -TERM -- -"$BACKEND_PID" 2>/dev/null || kill -TERM "$BACKEND_PID" 2>/dev/null || true
  fi

  wait 2>/dev/null || true

  if [[ "$STOP_DB" == true ]]; then
    echo "Stopping PostgreSQL container..."
    (cd "$ROOT_DIR" && docker compose stop postgres >/dev/null 2>&1) || true
  fi

  echo "Stopped."
}

trap cleanup INT TERM EXIT

echo "[1/3] Starting PostgreSQL (docker compose)..."
(cd "$ROOT_DIR" && docker compose up -d --wait)

if [[ ! -d "$ROOT_DIR/frontend/node_modules" ]]; then
  echo "[2/3] Installing frontend dependencies..."
  (cd "$ROOT_DIR/frontend" && npm install >> "$LOG_DIR/frontend.log" 2>&1)
fi

echo "[2/3] Starting Spring Boot backend..."
(
  cd "$ROOT_DIR/backend"
  export GDCENTER_LOG_DIR="$LOG_DIR"
  exec setsid ./mvnw spring-boot:run > "$LOG_DIR/backend-stdout.log" 2>&1
) &
BACKEND_PID=$!

echo "[3/3] Starting Vite frontend..."
(
  cd "$ROOT_DIR/frontend"
  exec setsid npm run dev > "$LOG_DIR/frontend.log" 2>&1
) &
FRONTEND_PID=$!

echo "Waiting for backend (http://localhost:8080/api/map)..."
for _ in $(seq 1 45); do
  if ! kill -0 "$BACKEND_PID" 2>/dev/null; then
    echo "Backend exited unexpectedly. Check $LOG_DIR/backend-error.log and $LOG_DIR/backend-stdout.log"
    exit 1
  fi
  if curl -sf http://localhost:8080/api/map >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

echo ""
echo "GD Center is running:"
echo "  Frontend:     http://localhost:5173"
echo "  Backend API:  http://localhost:8080/api/map"
echo "  PostgreSQL:   localhost:5432 (db: gdcenter)"
echo ""
echo "Logs:"
echo "  Backend all:    $LOG_DIR/backend.log"
echo "  Backend errors: $LOG_DIR/backend-error.log"
echo "  Frontend:       $LOG_DIR/frontend.log"
echo ""
echo "Press Ctrl+C to stop backend and frontend."

wait "$BACKEND_PID" "$FRONTEND_PID"
