# Tubearchivist Frontend React

This React UI can run separately from an existing Tube Archivist installation. It
does not replace the backend, Redis, Elasticsearch, or their storage. The browser
uses the frontend origin for API and media requests; the frontend server proxies
those requests to the backend.

## Bestehende Tube-Archivist-Installation umstellen

Voraussetzung ist eine bereits funktionierende Tube-Archivist-Installation mit
Docker Compose. Dieses Repository enthält **kein Backend**: Tube Archivist,
Redis, Elasticsearch, deren Konfiguration und alle Volumes bleiben erhalten.
Das Beispiel verwendet den bisherigen öffentlichen Port `8000`; falls Ihre
Installation einen anderen Port verwendet, ersetzen Sie `8000` auf der
**linken** Seite der Portzuordnung durch diesen Port.

### 1. Image auf dem Docker-Host bereitstellen

Klonen Sie dieses Repository auf den Rechner, auf dem Docker läuft, und bauen
Sie das Image im Repository-Stammverzeichnis:

```sh
git clone https://github.com/flox1an/tubearchivist-frontend.git
cd tubearchivist-frontend
docker build -t tubearchivist-frontend:local frontend
```

Das Repository ist privat; der Clone erfordert GitHub-Zugriff. Alternativ können
Sie ein selbst veröffentlichtes Image aus Ihrer Registry auf dem Docker-Host
pull-en und dessen vollständigen Namen mit Tag unten bei `image` eintragen.
Ein fertiges öffentliches Image wird nicht vorausgesetzt.

### 2. Bestehende Compose-Datei ändern

Sichern Sie zuerst Ihre bestehende Compose-Datei und die üblichen
Tube-Archivist-Daten. Öffnen Sie dann die Compose-Datei der **bestehenden**
Installation. Entfernen Sie ausschließlich die öffentliche `ports`-Zuordnung
des Dienstes `tubearchivist`; fügen Sie den Dienst `frontend` hinzu:

```yaml
services:
  frontend:
    image: tubearchivist-frontend:local
    restart: unless-stopped
    ports:
      - "8000:80" # bisheriger Host-Port : Port im Frontend-Container
    environment:
      TA_BACKEND: http://tubearchivist:8000
    depends_on:
      - tubearchivist

  tubearchivist:
    image: bbilly1/tubearchivist
    # Vorher: ports: ["8000:8000"]  <-- diese Zuordnung entfernen.
    # Alle bisherigen environment-, volumes-, healthcheck-, networks- und
    # depends_on-Einträge des Backends unverändert hier stehen lassen.

  # archivist-redis und archivist-es sowie alle volumes- und networks-
  # Definitionen Ihrer Installation ebenfalls unverändert beibehalten.
```

Dies ist ein **Ausschnitt**, keine vollständige Compose-Datei: Ersetzen Sie
nicht die vorhandenen Backend-Einstellungen oder Volumes durch dieses Beispiel.
`tubearchivist` in `TA_BACKEND` ist der Compose-Dienstname, nicht die
Browser-Adresse. Haben Sie den Dienst umbenannt oder `TA_PORT` im Backend
geändert, passen Sie Hostname bzw. internen Port an. `localhost` bezeichnet im
Frontend-Container diesen Container selbst, nicht das Backend.

Ohne eigene `networks`-Einträge verbindet Compose beide Dienste automatisch mit
dem Standardnetz. Verwendet Ihre Installation benannte Netze, muss `frontend`
mindestens einem Netz beitreten, in dem `tubearchivist` erreichbar ist. Redis
und Elasticsearch müssen nicht vom Frontend erreichbar sein. Veröffentlichen
Sie keinen zweiten Backend-Port; vorhandene weitere Portfreigaben und eigene
Sicherheitsanforderungen bleiben Ihre Entscheidung.

Die Browser-Adresse einschließlich Port bleibt gleich. Lassen Sie daher auch
`TA_HOST` im Backend unverändert. Wenn Sie stattdessen eine **andere**
Browser-Adresse einführen, muss diese in `TA_HOST` für Host- und CSRF-Prüfungen
eingetragen sein. Bei vorgeschaltetem TLS-Proxy dessen bestehende
Portweiterleitung beibehalten und auf den Frontend-Container richten.

### 3. Umstellung starten und prüfen

Im Verzeichnis der bestehenden Compose-Datei:

```sh
docker compose config                 # Konfiguration vorab prüfen
docker compose stop tubearchivist      # gibt den bisherigen Host-Port frei
docker compose up -d --no-deps tubearchivist
docker compose up -d --no-deps frontend
docker compose logs --tail=100 frontend
```

Während der Umstellung ist die Oberfläche kurz nicht erreichbar. Redis und
Elasticsearch müssen bereits laufen. Rufen Sie anschließend **dieselbe
Adresse und denselben Port wie bisher** auf. Melden Sie sich mit dem
bestehenden Konto an und prüfen Sie Suche, Downloads, Einstellungen und
Videowiedergabe inklusive Vor-/Zurückspulen. Der Proxy leitet `/api/`,
`/media/`, `/admin/` und `/static/` an das Backend weiter; alle anderen
Pfade gehören zur neuen Oberfläche.

Bei Problemen: `docker compose logs frontend tubearchivist` prüfen; sicherstellen,
dass der bisherige Port frei ist, beide Dienste im selben Netz liegen,
`TA_BACKEND` aus dem Container erreichbar ist und `TA_HOST` zur Browser-Adresse
passt. Das Beispiel beendet TLS nicht selbst.

### Rückgängig machen

`docker compose stop frontend` ausführen, anschließend
`docker compose rm -f frontend`. In der Compose-Datei den Dienst `frontend`
entfernen und die ursprüngliche `ports`-Zuordnung bei `tubearchivist` wieder
eintragen. Mit `docker compose up -d --no-deps tubearchivist` das Backend neu
erstellen. Keine Volumes löschen.

### Separates Compose-Projekt

Das Beispiel [`compose.yml`](compose.yml) ist für einen separat gestarteten
Frontend-Dienst gedacht. Setzen Sie `TA_BACKEND` auf eine aus dem Container
erreichbare Backend-Adresse und `FRONTEND_PORT` auf den gewünschten Host-Port.
Um einen Docker-Dienstnamen zu verwenden, ergänzen Sie dort ein `external`-Netz
mit dem tatsächlichen Namen des Backend-Netzes und verbinden `frontend` damit.
Auch hier muss der bisherige Backend-Port vor der Bindung durch das Frontend
freigegeben werden. Ein Host-Port für das Backend ist nicht nötig.

| Variable | Standard | Bedeutung |
| --- | --- | --- |
| `TA_BACKEND` | im Beispiel erforderlich | Backend-HTTP-Origin aus Sicht des Frontend-Containers |
| `FRONTEND_PORT` | `8080` | Host-Port für Container-Port 80 im separaten Beispiel |
| `FRONTEND_IMAGE` | `tubearchivist-frontend:local` | Image-Name des separaten Beispiels |

## Build and publish an image

From `frontend/`, build the standalone image (Docker uses this directory as its
build context):

```sh
docker build -t tubearchivist-frontend:local .
```

To publish to GitHub Container Registry, create a GitHub personal access token
with `write:packages` (and `read:packages` to pull a private image), then:

```sh
echo "$GHCR_TOKEN" | docker login ghcr.io -u flox1an --password-stdin
docker tag tubearchivist-frontend:local ghcr.io/flox1an/tubearchivist-frontend:latest
docker push ghcr.io/flox1an/tubearchivist-frontend:latest
```

Private packages require authentication when pulling on the deployment host.
Make the corresponding source code available to image recipients under GPLv3.

No published frontend image or automatic publication is assumed. To deploy a
published image instead of building locally, set `FRONTEND_IMAGE` to its tag,
then run `docker compose -f compose.yml pull` followed by
`docker compose -f compose.yml up -d --no-build`.

## Updates

Read release notes and check compatibility with your backend before updating.
For a source build, update your checkout, then run
`docker compose -f compose.yml up -d --build` with the same configuration. For a published image, select the
desired tag and pull and recreate as above. Backend upgrades and backups remain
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
