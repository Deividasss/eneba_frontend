# Pixel Market frontend

A React + TypeScript digital-game marketplace frontend. The backend is a separate Symfony project; implementation requirements and its API contract are in [BACKEND_AGENT_PROMPT.md](./BACKEND_AGENT_PROMPT.md).

## Run locally

```sh
npm install
npm run dev
```

The checked-in `.env.example` shows the local backend URL. Copy it to `.env.local` if needed; this project is configured for `http://localhost:8080`. The frontend has no mock-data fallback and reads all marketplace data from `/api/v1`. To deploy, set `VITE_API_BASE_URL` to the Symfony API origin (for example `https://your-api.up.railway.app`) in Vercel project settings. The frontend sends credentials and obtains a CSRF token for state-changing requests.

For local browser requests, configure the backend to allow the Vite origin `http://localhost:5173` in `CORS_ALLOW_ORIGIN`. Restart Vite after changing environment variables.

## Build and deploy

```sh
npm run build
npm run preview
```

Deploy this project to Vercel using its Vite defaults. Configure `VITE_API_BASE_URL` in the Vercel project settings and allow the deployed Vercel origin in the backend's CORS configuration. Never use live payment credentials; checkout is a test flow.
