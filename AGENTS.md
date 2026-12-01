# Project context

This repository is a standalone frontend for an existing
[Tube Archivist](https://github.com/tubearchivist/tubearchivist) installation.
The repository retains the original project's Git history; `origin` is this
frontend's repository.
The backend, Redis, Elasticsearch, and their data remain in the existing
installation, not this repository.

The React application and its build configuration live in `frontend/`. Its
container serves the UI and proxies backend routes on the same browser origin.
Preserve the existing host, cookies, authentication, and media range requests
when changing routing. The backend address is configured with `TA_BACKEND`.

See `frontend/README.md` for the Compose migration, development commands,
image builds, and backend configuration. Keep those instructions current when
changing the deployment contract. The project is licensed under `LICENSE`.
