# Infivitt CBT – Frontend

Next.js frontend for the Infivitt computer-based-test platform. All data comes from the
`infivitt-cbt-backend` API (Spring Boot); nothing is stored in the browser except the sign-in tokens.

## Running

1. Start the backend (see its README). For a sample school, start it with `DEMO_DATA=true`.
2. Point the frontend at it. `NEXT_PUBLIC_API_URL` defaults to `http://localhost:8080`; to change it,
   copy `.env.example` to `.env.local` and edit it. The value is fixed when the app is built.
3. Start the frontend:

```powershell
npm run dev
```

The backend must allow the frontend's origin in `CORS_ALLOWED_ORIGINS` (localhost:3000 and :4000 are
allowed by default).

Demo accounts (with `DEMO_DATA=true`): the teacher `anita.sharma@sunrise.edu.in` and the student
`aarav.patel@student.sunrise.edu.in`, both with password `Demo@1234`. The admin is
`admin@infivitt.local`, using the password you set in `BOOTSTRAP_ADMIN_PASSWORD`.

## How data flows

- `src/lib/api.ts` is the HTTP client. It sends the bearer token, refreshes it on a 401, and turns error responses into readable messages.
- `src/lib/adapters.ts` converts between the API's data and the frontend types in `src/lib/types.ts`. Ids are strings on the frontend.
- `src/lib/store.ts` is the zustand store the screens read from. It loads from the API after sign-in. Writes appear on screen immediately, then go to the server one at a time, in order. The server's copy replaces the local one when it returns; if a write fails, an error toast shows and the list is reloaded.
- Students never receive the question bank or other students' attempts:
  - `src/lib/exam.ts` runs the live exam against the server session: the paper without answers, autosave, tab-switch reporting, and submit.
  - `src/lib/student.ts` fetches the student's own results and analytics from the server.
- Admins and teachers get the raw attempts, and the report screens compute their views from them with `src/lib/scoring.ts`. That file uses the same marking rules as the server's scoring engine.

```powershell
npm run build
```
