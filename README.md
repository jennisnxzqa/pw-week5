# pw-week5 (learner)

Week 5: Zod schema validation, your first Pull Request, and the checkpoint.

## Setup

```bash
node -v                  # 20.12 or higher
npm install
cp .env.example .env     # then edit .env (token goes here, never in code)
npm run check:setup      # must pass
```

## Commands

| Command | What it runs |
|---|---|
| `npm run check:setup` | is my machine ready? |
| `npm run test:lab3a` | Lab 3a (guided Zod basics) |
| `npm run test:lab3b` | Lab 3b (task schemas) |
| `npm run test:checkpoint` | the checkpoint file |
| `npm run test:homework` | week 4 tests where you add schema checks |
| `npm test` | everything |
| `npm run mock` | practice server on http://localhost:4010/ (token `mock-token`) |
| `npm run typecheck` | TypeScript check |

## Git

Read `GIT-CHEATSHEET.md`. Never commit `.env` (it is in `.gitignore`).
# pw-week5
