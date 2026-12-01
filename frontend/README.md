# Tubearchivist Frontend React

## Development against a remote backend

```sh
npm install
npm run dev                                  # proxies /api + /media to the NAS backend
TA_BACKEND=http://host:8000 npm run dev      # any other backend
```

Vite proxies `/api` and `/media` (see `vite.config.ts`) and rewrites `Origin`/`Referer`, so
Django's CSRF check passes without touching backend settings. Sign in with your normal account.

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
