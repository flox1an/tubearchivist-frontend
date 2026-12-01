# Tube Archivist Frontend

An alternative web interface for an existing Tube Archivist installation.
Nothing about your backend changes: Tube Archivist, Redis, Elasticsearch,
their configuration, and all volumes stay exactly as they are. A small nginx
container serves this UI and proxies `/api/`, `/media/`, `/admin/`, and
`/static/` to your existing backend on the same origin.

## Install

You need a working Tube Archivist installation managed with Docker Compose.

### 1. Change the Compose file

Open the Compose file of your existing installation and make three changes:

- Add the `frontend` service shown below.
- Remove the `ports` mapping from the `tubearchivist` service (the frontend
  now owns that port). Every other setting on `tubearchivist` — environment,
  volumes, healthcheck, networks — stays untouched.
- Leave `archivist-redis`, `archivist-es`, all volumes, and all networks as
  they are.

```yaml
services:
  frontend:
    image: ghcr.io/flox1an/tubearchivist-frontend:latest
    restart: unless-stopped
    ports:
      - "8000:80" # your existing host port : frontend container port
    environment:
      TA_BACKEND: http://tubearchivist:8000
    depends_on:
      - tubearchivist

  tubearchivist:
    image: bbilly1/tubearchivist
    # Before: ports: ["8000:8000"]  <-- remove this line.
```

Only the left side of the port mapping is yours: if your installation used a
different public port, put that on the left. `TA_BACKEND` is the backend
service name **inside** Compose, not the browser address; adjust it if you
renamed the service or changed `TA_PORT`. Leave `TA_HOST` unchanged, since the
browser still uses the same address and port.

### 2. Start it

From the directory with your Compose file:

```sh
docker compose up -d
```

Then open the same address and port you always used. Sign in with your
existing account.

## Build an image

GitHub Actions publishes `ghcr.io/flox1an/tubearchivist-frontend` for
`linux/amd64` and `linux/arm64` on every push to `develop`, tagged `latest`
and `sha-<commit>`. To build locally instead:

```sh
docker build -t tubearchivist-frontend:local frontend
```

Use that tag as `image:` in the Compose file.

## Development

From `frontend/`, using the Node version in `.nvmrc`:

```sh
npm install
TA_BACKEND=http://host:8000 npm run dev
```

Vite serves on `http://localhost:3000` and proxies `/api`, `/media`, `/admin`,
and `/static` to the backend, rewriting `Origin`/`Referer` so Django's CSRF
check passes. `npm run build` type-checks and writes `dist/`.

## License

This frontend originated in [Tube Archivist](https://github.com/tubearchivist/tubearchivist)
and remains under the repository's [GNU GPL v3 license](../LICENSE).
