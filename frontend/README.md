# Tubearchivist Frontend React

This React UI can run separately from an existing Tube Archivist installation. It
does not replace the backend, Redis, Elasticsearch, or their storage. The browser
uses the frontend origin for API and media requests; the frontend server proxies
those requests to the backend.

The Shorts filter on the home page and the Shorts tab on channel pages use a
portrait grid when grid view is selected; list and table views remain available.

Opening a video from a playlist keeps the playlist in the URL and shows its
entries beside the player. Play all enables autoplay and skips videos that are
not archived.

## Install on iPhone

Serve the frontend over HTTPS with a certificate trusted by the iPhone. A plain
HTTP LAN or Tailscale address is not a secure context, even when the network is
private; service workers require HTTPS (except on localhost). Configure your
TLS proxy to preserve the external host and use the same HTTPS origin in the
backend's `TA_HOST`.

Open the frontend in Safari, tap **Share**, then **Add to Home Screen**. Launch
the new icon for the standalone, full-screen app. iOS may use separate website
storage for the installed app and Safari, so sign in again inside the app if
necessary.

**Keep me signed in** is selected by default and can be unchecked on shared
devices. It requests a persistent session from Tube Archivist; the backend
controls its lifetime and can invalidate it. Passwords are not stored by the
frontend. iOS Passwords or another password manager can offer to save and
autofill credentials separately.

The app and archived media require a reachable backend. The service worker
does not cache API responses, credentials, or media; it shows an offline
message when a navigation fails. Service worker updates are checked in the
background without interrupting playback and activate after existing app
windows close. Reload the app to load a new frontend build. On iPhone, the
video fullscreen control uses the native player when the browser does not
support element fullscreen.

## Migrate an existing Tube Archivist installation

You need a working Tube Archivist installation managed with Docker Compose.
This repository contains **no backend**: Tube Archivist, Redis, Elasticsearch,
their configuration, and all volumes remain in place. The example uses the
existing public port `8000`; if your installation uses a different port,
replace `8000` on the **left** side of the port mapping with that port.

### 1. Pull the frontend image on the Docker host

The GitHub Actions workflow publishes the public image
`ghcr.io/flox1an/tubearchivist-frontend:latest`. Pull it without signing in:

```sh
docker pull ghcr.io/flox1an/tubearchivist-frontend:latest
```

Alternatively, build the image locally as described below and use its tag in
the Compose file.

### 2. Modify the existing Compose file

First, back up your existing Compose file and Tube Archivist data. Then open
the Compose file for your **existing** installation. Remove only the public
`ports` mapping from the `tubearchivist` service and add the `frontend` service:

```yaml
services:
  frontend:
    image: ghcr.io/flox1an/tubearchivist-frontend:latest
    restart: unless-stopped
    ports:
      - "8000:80" # existing host port : frontend container port
    environment:
      TA_BACKEND: http://tubearchivist:8000
    depends_on:
      - tubearchivist

  tubearchivist:
    image: bbilly1/tubearchivist
    # Before: ports: ["8000:8000"]  <-- remove this mapping.
    # Keep all existing backend environment, volumes, healthcheck, networks,
    # and depends_on entries unchanged.

  # Also keep archivist-redis, archivist-es, and all volumes and networks
  # definitions from your existing installation unchanged.
```

This is an **excerpt**, not a complete Compose file: do not replace the
existing backend settings or volumes with this example. `tubearchivist` in
`TA_BACKEND` is the Compose service name, not the browser address. If you have
renamed the service or changed the backend's `TA_PORT`, adjust the hostname or
internal port accordingly. Inside the frontend container, `localhost` refers
to that container, not the backend.

Without explicit `networks` entries, Compose connects both services to the
default network. If your installation uses named networks, `frontend` must join
at least one network where `tubearchivist` is reachable. The frontend does not
need access to Redis or Elasticsearch. Do not publish a second backend port;
existing additional port mappings and security requirements remain your choice.

The browser address and port stay the same, so leave `TA_HOST` in the backend
unchanged. If you use a **different** browser address instead, add it to
`TA_HOST` for host and CSRF checks. If a TLS proxy is already in front of the
installation, keep its existing port forwarding and point it to the frontend
container.

### 3. Start and verify the migration

From the directory containing the existing Compose file:

```sh
docker compose config                 # validate the configuration first
docker compose stop tubearchivist      # release the existing host port
docker compose up -d --no-deps tubearchivist
docker compose up -d --no-deps frontend
docker compose logs --tail=100 frontend
```

The interface will be briefly unavailable during the migration. Redis and
Elasticsearch must already be running. Then open the **same address and port as
before**. Sign in with your existing account and check search, downloads,
settings, and video playback, including seeking. The proxy forwards `/api/`,
`/media/`, `/admin/`, and `/static/` to the backend; all other paths belong to
the new interface.

If something goes wrong, check `docker compose logs frontend tubearchivist`.
Make sure the existing port is free, both services share a network,
`TA_BACKEND` is reachable from the container, and `TA_HOST` matches the browser
address. The example does not terminate TLS itself.

### Roll back

Run `docker compose stop frontend`, followed by `docker compose rm -f frontend`.
Remove the `frontend` service from the Compose file and restore the original
`ports` mapping on `tubearchivist`. Run
`docker compose up -d --no-deps tubearchivist` to recreate the backend. Do not
delete any volumes.

### Separate Compose project

The example [`compose.yml`](compose.yml) is intended for a separately started
frontend service. Set `TA_BACKEND` to a backend address reachable from the
container and `FRONTEND_PORT` to the desired host port. To use a Docker service
name, add an `external` network using the actual backend network name and
connect `frontend` to it. The existing backend port must also be released
before the frontend can bind to it. The backend does not need a host port.

| Variable | Default | Description |
| --- | --- | --- |
| `TA_BACKEND` | Required by the example | Backend HTTP origin from the frontend container's perspective |
| `FRONTEND_PORT` | `8080` | Host port for container port 80 in the separate example |
| `FRONTEND_IMAGE` | `ghcr.io/flox1an/tubearchivist-frontend:latest` | Image name for the separate example |

## Build and publish an image

GitHub Actions builds and publishes the image for `linux/amd64` and
`linux/arm64` on each push to `develop` and on manual workflow dispatch.
Each build receives `latest` and `sha-<full-commit-sha>` tags. The workflow
uses `GITHUB_TOKEN` with package write permission. Make the corresponding
source code available to image recipients under GPLv3.

To build locally instead, run from the repository root:

```sh
docker build -t tubearchivist-frontend:local frontend
```

Use that local tag in the Compose file or set
`FRONTEND_IMAGE=tubearchivist-frontend:local` for the separate example.

## Updates

Read release notes and check compatibility with your backend before updating.
For a published image, select the desired tag, then run
`docker compose pull frontend` and `docker compose up -d --no-deps frontend`
from the directory containing your Compose file. For a local image, rebuild it
first and recreate the frontend service. Backend upgrades and backups remain
separate; this frontend container holds no backend data.

## License and history

This frontend originated in [Tube Archivist](https://github.com/tubearchivist/tubearchivist)
and remains under the repository's [GNU GPL v3 license](../LICENSE). The
frontend stays in `frontend/`; its development history is available in Git
(for example, `git log --follow -- frontend/README.md` for this file, or
`git log -- frontend/` for the directory, run from the repository root). Preserve
the Git history and license when creating or distributing an independent
frontend repository.

## Development against a remote backend

```sh
npm install
TA_BACKEND=http://host:8000 npm run dev      # replace with your backend origin
```

Vite proxies `/api` and `/media` (see `vite.config.ts`) and rewrites `Origin`/`Referer`, so
Django's CSRF check passes without touching backend settings. Sign in with your normal account.

Run these commands from `frontend/` using the Node version in `.nvmrc`. Vite
defaults to `http://localhost:8000`, listens on port 3000, and also proxies
`/admin` and `/static`. The backend must be reachable from the machine running
Vite. `npm run build` type-checks and writes assets to `dist/`; `npm run preview`
serves those assets locally and is not the container's backend proxy.

# Folder structure

```
src ┐
    ├───api
    │   ├───action    // Functions that do write (POST,DELETE) calls to the backend
    │   └───loader    // Functions that do read-only (GET,HEAD) calls to the backend
    ├───components    // React components to be used in pages
    │   └───player    // Custom video player
    ├───configuration // Application configuration.
    │   ├───constants // global constants that have no good place
    │   └───routes    // Routes definitions used in Links and react-router-dom configuration
    ├───functions     // Useful functions and hooks
    ├───pages         // React components that define a page/route
    ├───stores        // zustand stores (UiPrefsStore: device-local UI prefs)
    └───styles        // tokens.css (design tokens + primitives), one file per area, legacy.css
```
