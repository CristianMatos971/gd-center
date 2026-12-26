.PHONY: dev dev-stop-db up down db-reset psql logs errors frontend-logs build lint

dev:
	./dev.sh

dev-stop-db:
	./dev.sh --stop-db

up:
	docker compose up -d --wait

down:
	docker compose down

db-reset:
	docker compose down -v && docker compose up -d --wait

psql:
	docker compose exec postgres psql -U gdcenter -d gdcenter

logs:
	tail -f logs/backend.log

errors:
	tail -f logs/backend-error.log

frontend-logs:
	tail -f logs/frontend.log

build:
	cd backend && ./mvnw clean compile
	cd frontend && npm run build

lint:
	cd frontend && npm run lint
