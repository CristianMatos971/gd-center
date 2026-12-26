# GD Center

**GD Center** is a 3D multiplayer browser game set on the Universidade Federal da Grande Dourados (UFGD) campus, developed as an academic project.

## Prerequisites

Make sure you have the following installed on your machine:
- **Java 21 (LTS)** (recommended: Eclipse Temurin 21)
- **Node.js 22 LTS** (minimum 22.12; includes `npm`)
- **Docker** (with Docker Compose)
- **Git**

*(You do not need to install Maven globally, as the backend uses the Maven Wrapper.)*

## Folder Structure

```text
gd-center/
├── backend/            # Java 21 + Spring Boot 4.1.2 server (Web, WebSocket, JPA, Flyway)
├── frontend/           # React + JavaScript + Three.js web client (Vite)
├── tools/              # Procedural campus layout generator
├── docker-compose.yml  # Local PostgreSQL 17 database
├── .gitattributes      # Line ending normalization (LF/CRLF)
├── .gitignore          # Git ignore rules for the monorepo root
└── README.md           # Project documentation
```

## How to Run the Project

### 1. Database (PostgreSQL — Port `5432`)

From the repository root, start the PostgreSQL container:

```bash
docker compose up -d
```

Flyway runs schema and initial campus seed migrations automatically when the backend starts.

### 2. Backend (Port `8080`)

Navigate to the `backend/` folder and start the server using the Maven Wrapper:

**On Linux / macOS:**
```bash
cd backend
./mvnw spring-boot:run
```

**On Windows:**
```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

The server will be available at `http://localhost:8080`.

### 3. Frontend (Port `5173`)

In another terminal, navigate to the `frontend/` folder, install dependencies, and start the development server:

```bash
cd frontend
npm install
npm run dev
```

The web application will be available at `http://localhost:5173` (with proxy rules configured for `/api` -> `http://localhost:8080` and `/ws` -> `ws://localhost:8080`).
