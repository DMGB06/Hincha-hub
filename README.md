# HINCHA HUB

Web party de fútbol: Solo + mesas con código.  
**Stack:** Next.js + Supabase + PartyKit (mesas desde v0.2).

## Estado

| Versión | Estado |
|---------|--------|
| **v0.0** Scaffold | Hecho |
| **v0.1** Solo | Hecho |
| **v0.2** Mesas (MVP) | Hecho |

## Setup local

```bash
npm install
cp .env.example .env
# Completá Supabase + GUEST_COOKIE_SECRET + ROOM_TOKEN_SECRET en .env
```

### Solo (v0.1)

```bash
npm run dev
```

Abrí [http://localhost:3000](http://localhost:3000).

### Mesas (v0.2) — recomendado

```bash
npm run dev:mesa
```

Levanta **Next (:3000)** y **PartyKit (:1999)** juntos. Si el puerto está ocupado, **falla con mensaje claro** en vez de saltar a 3001/3002 (eso rompía las mesas con "Token inválido" / "Conectando…").

Alternativa en dos terminales:

```bash
npm run dev        # terminal 1 — exige puerto 3000 libre
npm run party:dev  # terminal 2 — exige puerto 1999 libre
```

## Scripts

| Comando | Qué hace |
|---------|----------|
| `npm run dev` | Next en `:3000` (falla si ocupado) |
| `npm run dev:mesa` | Next + PartyKit juntos |
| `npm run party:dev` | Solo PartyKit en `:1999` |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript app |
| `npm run typecheck:party` | TypeScript PartyKit |
| `npm run test` | Vitest |
| `npm run build` | Build producción (cerrá el dev server antes: comparten `.next`) |
| `npm run smoke:v01` | Smoke Solo (Next en `:3000`) |
| `npm run smoke:v02` | Smoke HTTP mesas |
| `npm run smoke:realtime:v02` | Smoke 2 clientes PartyKit |

## Docs útiles

- `docs/VERSIONES.md` — qué entra en cada release  
- `docs/HISTORIAL-VERSIONES.md` — qué se implementó  
- `docs/ESTRUCTURA-REPO.md` — carpetas  

## Legal

Hecho por fans. No afiliado a FIFA ni a clubes mencionados. Pensado para mayores de 14 años.
