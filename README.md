# Web IDE

A lightweight, self-hosted web-based IDE with integrated terminal and live preview.

https://github.com/user-attachments/assets/99e672f5-2a2f-4b01-ad1c-4010b4d0490b

## Features

- **Editor** - VS Code's editor with syntax highlighting, multi-tab support, and Ctrl+S to save
- **Integrated Terminal** - Full PTY terminal, run any shell command
- **Live Preview** - Auto-detect dev server URLs and display preview
- **File Explorer** - Browse and edit files with real-time sync
- **Resizable Panels** - Drag to resize any panel


## Terminal

![Terminal](./docs/images/dev.gif)

## Quick Start

### Prerequisites

- Node.js 18+ or Bun
- Go 1.21+

### 1. Run Backend

```bash
cd backend
go run .
```

### 2. Run Frontend

```bash
cd frontend
cp .env.example .env
bun install
bun dev
```


## Configuration

### Backend Port

`backend/config.yaml`

```yaml
server:
  port: 50081
```


### WebSocket URL

`frontend/.env`

```env
VITE_WS_URL=ws://localhost:50081/ws
```

