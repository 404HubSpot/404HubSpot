# Backend deployment instructions

Runtime files belong to Specs 17, 19-22 only. Use Node 20+ locally; Node 24+ is the production target candidate.

## Commands

- `npm install`
- `npm run dev`
- `npm run check`
- `npm run build`
- `npm start`

## Rules

- Keep secrets in environment variables and never log bodies, headers, tokens or provider keys.
- `/health` reports process liveness; `/ready` reports actual dependency readiness.
- Production routing and inquiry delivery remain disabled until Spec 30 and Spec 19 provider gates.
