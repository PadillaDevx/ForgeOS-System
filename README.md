# DevTrack

A personal desktop application for software development traceability. Track time invested per GitHub repository and issue, manage work session checklists, and visualize your progress over time.

## Tech Stack

- **Desktop:** Electron (latest stable)
- **Frontend:** React 18 + TypeScript (strict)
- **Styles:** Tailwind CSS v3 with Evergreen dark theme
- **Database:** SQLite via `better-sqlite3` (local, no ORM)
- **Auth:** GitHub OAuth device flow (no backend required)
- **GitHub API:** `@octokit/rest`
- **State:** Zustand
- **Routing:** React Router v6
- **Build:** electron-vite + electron-builder
- **Tests:** Vitest

## Setup

### Prerequisites

- Node.js 18+
- A GitHub account
- A GitHub OAuth App with Device Flow enabled

### GitHub OAuth App Setup

1. Go to [github.com/settings/developers](https://github.com/settings/developers)
2. Click "New OAuth App"
3. Fill in:
   - **Application name:** DevTrack
   - **Homepage URL:** `http://localhost`
   - **Authorization callback URL:** `http://localhost` (not used for device flow)
4. Enable: **"Enable Device Flow"** checkbox
5. Copy the **Client ID**

### Installation

```bash
# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Edit .env and set your GitHub Client ID
# VITE_GITHUB_CLIENT_ID=your_client_id_here
```

## Development

```bash
npm run dev
```

## Build

```bash
npm run build
```

## Testing

```bash
npm test
npm run test:coverage
```

## Type Check

```bash
npm run typecheck
```

## Project Structure

```
devtrack/
├── electron/          # Main process (Node.js, SQLite, IPC)
├── src/               # Renderer process (React, Zustand, Router)
├── plan/              # Project planning (PLAN.md, TASKS.md)
└── index.html         # Renderer entry point
```
