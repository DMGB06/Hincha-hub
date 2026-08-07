# HINCHA HUB

Web party de fútbol: Solo + mesas con código + modo Impostor.  
**Stack:** Next.js + Supabase + PartyKit.

## Estado

| Versión | Estado |
|---------|--------|
| **v0.0** Scaffold | Hecho |
| **v0.1** Solo | Hecho |
| **v0.2** Mesas (MVP) | Hecho |
| **v0.3** Social local | Hecho |
| **v0.4** Impostor | Hecho |
| **v0.5** Harden | Hecho |

## Setup local

```bash
npm install
cp .env.example .env
# Completá Supabase + GUEST_COOKIE_SECRET + ROOM_TOKEN_SECRET + INTERNAL_API_SECRET
```

### Dev (sistema completo)

```bash
npm run dev
```

Levanta **Next (:3000)** + **PartyKit (:1999)** — Solo, mesas, Impostor y el resto. Abrí [http://localhost:3000](http://localhost:3000).

Si el puerto está ocupado, falla con mensaje claro (no salta a 3001/3002).

```bash
npm run kill:dev   # cerrar Next/PartyKit
```

## Scripts

| Comando | Qué hace |
|---------|----------|
| `npm run dev` | Next + PartyKit (sistema completo) |
| `npm run dev:next` | Solo Next `:3000` |
| `npm run party:dev` | Solo PartyKit `:1999` |
| `npm run party:deploy` | Deploy PartyKit (prod) |
| `npm run lint` / `typecheck` / `typecheck:party` / `test` | Calidad |
| `npm run build` | Build prod (cerrá dev antes: `kill:dev`) |
| `npm run smoke:v01` | Smoke Solo |
| `npm run smoke:v02` | Smoke HTTP mesas |
| `npm run smoke:realtime:v02` | Smoke 2 clientes PartyKit |
| `npm run smoke:v03` | Smoke perfil / LB |
| `npm run smoke:realtime:v04` | Smoke Impostor anti-leak |
| `npm run smoke:security:v05` | Smoke headers / rate limit / internal auth |
| `npm run smoke:solo:wave2` | Smoke juegos Solo wave 2 |
| `npm run smoke:stress:defensive:v05` | Smoke stress/defensivo Harden |
| `npm run verify:mesa-party` | Harness de bots: juegos party de mesa (Duelo, etc.) |
| `npm run verify:solo-games` | Verifica scoring de los 20 juegos Solo contra la DB |
| `npm run purge:guests` | Purge guests idle (`--dry-run` soportado) |

## Deploy (resumen)

Ver **`docs/RUNBOOK.md`**: Vercel + `party:deploy` + migraciones Supabase + rotación de secrets + rollback.

Checklist QA mobile/legal: **`docs/QA-V05.md`**.

## Docs útiles

> La carpeta `docs/` está en `.gitignore` (solo local; no se sube al remoto).

- `docs/HANDOFF-SISTEMA.md` — **contexto completo para nuevo chat / otra IA**
- `docs/VERSIONES.md` — alcance por release  
- `docs/HISTORIAL-VERSIONES.md` — qué se implementó  
- `docs/SEGURIDAD.md` — threat model + checklists  
- `docs/RUNBOOK.md` — ops producción  
- `docs/QA-V05.md` — QA Harden  
- `docs/avatars/` — plan avatar hincha (AV0→AV5)  
- `docs/PLAN_DESARROLLO_*.md` — planes de sprint históricos (v0.3 / v0.5)  


## Legal

Hecho por fans. No afiliado a FIFA ni a clubes mencionados. Pensado para mayores de 14 años.

Documentos: `/legal` · `/legal/privacidad` · `/legal/terminos` · `/legal/cookies`.
