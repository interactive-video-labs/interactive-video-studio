# Interactive Video Studio

Interactive Video Studio is a browser-based editor for creating branching video projects for [IVLabsPlayer](https://github.com/interactive-video-labs). Organize video segments, place interactive cues on a timeline, inspect the branching structure, and preview the viewer experience.

## Features

- Create and edit video segments, choose an entry segment, and connect segments with branching choices.
- Add timed cues for text input, choices, or segment-changing choices.
- Scrub and preview video and adjust playback speed.
- Inspect and arrange the project as a branch graph, with validation warnings and errors for issues such as missing targets and unreachable segments.
- Run a live player preview and inspect its state and interaction event log.
- Import, edit, copy, and export project bundle JSON.
- Load the default remote player configuration or synchronize a project with a compatible backend.

## Requirements

- Node.js with Corepack-enabled `pnpm`

## Getting started

From the project directory:

```sh
pnpm install
pnpm dev
```

Open the local URL printed by Vite to use the editor.

## Available commands

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the development server. |
| `pnpm build` | Type-check the application and create a production build in `dist/`. |
| `pnpm preview` | Serve the production build locally. Run `pnpm build` first. |
| `pnpm lint` | Run ESLint. |
| `pnpm exec vitest run` | Run the test suite. |

## Authoring workflow

1. Select a segment or add one, then set its title and video URL.
2. Scrub the video and add cues at the desired time. Configure the prompt, interaction type, options, and any branch targets.
3. Use the timeline and branch graph to review timing and flow. Check the validation status for errors and warnings.
4. Open **Live Preview** to try the project from the selected segment.
5. Use **Export** to download a portable project bundle, or **Copy**/**JSON** to copy or edit its JSON.

Projects can also be loaded through **Import**. The JSON editor's **Load Remote Config** action fetches the default configuration at `https://interactive-video-labs.github.io/data/ivlabs-player-config.json`. The importer accepts either an IVLabs project bundle or a player-style configuration containing a `videoUrl` and `cues`.

## Project bundle

The portable bundle contains:

- `version` and `entrySegmentId`
- `segments`, each with an ID, title, video URL, and optional duration or next segment
- `cues`, each associated with a segment and timestamp, with an interaction type and optional options, subtitle match, placeholder, or payload
- Optional `translations`

Editor-only state, such as graph node positions, selection, and playhead time, is not included in exported JSON.

## Backend synchronization

The **Backend Sync** panel connects to an existing FastAPI- or Flask-style service. In development, leave **Base URL** blank to use Vite's proxy to `http://localhost:8000`; or enter a full base URL to connect directly. The proxy avoids browser CORS restrictions during local development. These routes are used:

| Operation | Method and path |
| --- | --- |
| Load project | `GET /api/v1/projects/{projectId}` |
| Save project | `PUT /api/v1/projects/{projectId}` |
| Validate transition | `POST /api/v1/transitions/validate` |
| Record decision | `POST /api/v1/decisions` |
| Fetch session state | `GET /api/v1/sessions/{sessionId}` |

An optional bearer token can be configured in the panel. The backend service is not included in this repository. The client also supports route overrides for integrations with different API paths.

The Vite proxy is development-only. For production, configure the backend to allow the deployed studio origin through CORS or provide an equivalent same-origin reverse proxy.

## Technology

Built with React, TypeScript, and Vite. Interactive video player packages are provided by `@interactive-video-labs/core` and `@interactive-video-labs/react`.
