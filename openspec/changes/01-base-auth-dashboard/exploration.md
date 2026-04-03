# Exploration: Base del sistema — Auth, Layout y Dashboard

## Estado Actual

El proyecto tiene scaffolding inicial de Next.js 16 con:
- **Schema Prisma completo** — Todos los modelos definidos (Usuario, Propietario, Propiedad, Inquilino, Contrato, Pago, Caso, ClienteLegal, etc.)
- **NextAuth v5 configurado** — JWT strategy, CredentialsProvider, callbacks jwt/session, guard `authorized` en middleware
- **Middleware activo** — Protege todas las rutas, redirige a `/login` si no autenticado
- **Prisma singleton** — `src/lib/prisma.ts` con patrón global correcto
- **page.tsx** — Todavía es el placeholder de Next.js (no hay nada de la app)
- **layout.tsx** — Geist font, sin SessionProvider ni estructura de app

Lo que **falta** para tener un sistema funcional mínimo:
1. Página `/login` (UI + Server Action)
2. Layout autenticado con sidebar + header
3. Dashboard con métricas
4. Seed del primer usuario SUPER_ADMIN
5. Variables de entorno configuradas (DATABASE_URL, NEXTAUTH_SECRET)

## Áreas Afectadas

- `src/app/page.tsx` — Reemplazar con redirect a /dashboard
- `src/app/layout.tsx` — Agregar metadata correcta, lang="es"
- `src/app/login/page.tsx` — Crear página de login
- `src/app/dashboard/page.tsx` — Crear dashboard principal
- `src/app/(authenticated)/layout.tsx` — Layout con sidebar (route group)
- `src/lib/auth/config.ts` — Tipado mejorado (eliminar `as any`)
- `src/types/next-auth.d.ts` — Augmentar tipos de Session/JWT
- `prisma/seed.ts` — Seed SUPER_ADMIN inicial
- `.env` — DATABASE_URL + NEXTAUTH_SECRET

## Enfoques

### Opción A — Route Groups con layout autenticado
```
src/app/
├── (auth)/
│   └── login/page.tsx
├── (app)/
│   ├── layout.tsx        ← sidebar + header
│   ├── dashboard/page.tsx
│   ├── propiedades/
│   ├── casos/
│   └── ...
└── page.tsx              ← redirect a /dashboard
```
- **Pros**: Separación limpia auth vs app, layout compartido solo para rutas autenticadas, patrón estándar Next.js App Router
- **Contras**: Ninguno relevante
- **Esfuerzo**: Medio

### Opción B — Layout único en src/app/layout.tsx
- **Pros**: Más simple
- **Contras**: No puede tener layout diferente para /login vs /dashboard, código condicional feo
- **Esfuerzo**: Bajo (pero técnicamente peor)

## Recomendación

**Opción A — Route Groups**. Es el patrón correcto para Next.js App Router. El middleware ya maneja la protección de rutas, los route groups solo organizan los layouts. Limpio, escalable, sin condicionales en layout.

## Riesgos

- **Next.js 16 breaking changes** — AGENTS.md advierte que esta versión tiene cambios. Verificar docs antes de escribir código de layout/metadata
- **NextAuth v5 beta** — API ligeramente diferente a v4. `auth()` en Server Components funciona diferente. Verificar que `session.user` tenga los tipos correctos
- **Prisma v7** — Cambios en el cliente generado. Verificar compatibilidad con `prisma-client-js`
- **Sin DATABASE_URL** — Nada funciona sin la base de datos. El seed es bloqueante

## Listo para Propuesta

**Sí.** El primer cambio debe ser: `01-base-auth-dashboard` — Login funcional + layout app + dashboard básico + seed SUPER_ADMIN.
