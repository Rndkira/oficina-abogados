# Proposal: Base del Sistema — Auth, Layout y Dashboard

## Intent

El proyecto tiene los cimientos (schema, NextAuth, middleware) pero no existe ninguna pantalla funcional. Sin login ni dashboard, ningún abogado puede usar el sistema. Este cambio entrega el esqueleto navegable mínimo.

## Scope

### In Scope
- Página `/login` con formulario email/password + Server Action
- Route groups: `(auth)/` sin sidebar, `(app)/` con sidebar + header
- Layout autenticado: sidebar con navegación, header con usuario/rol/logout
- Dashboard `/dashboard`: métricas globales (contratos activos, pagos pendientes, casos abiertos, próximas audiencias)
- Augmentación de tipos de NextAuth (`session.user.rol`, `session.user.nombre`)
- Seed inicial: usuario SUPER_ADMIN con credenciales de prueba
- Variables de entorno documentadas en `.env.example`

### Out of Scope
- CRUD de propiedades, contratos, casos (fases posteriores)
- Protección por rol a nivel de ruta (solo autenticado/no-autenticado en esta fase)
- Upload de archivos, notificaciones por email
- Diseño final (se establece el sistema de diseño base, no el pulido)

## Capabilities

### New Capabilities
- `autenticacion`: Login con email/password, sesión JWT, logout, guard de rutas
- `layout-app`: Shell visual autenticado — sidebar, header, breadcrumbs, rol visible
- `dashboard`: Vista resumen con métricas clave del sistema por rol

### Modified Capabilities
None

## Approach

Route Groups de Next.js App Router:
- `(auth)/login` — página pública, layout mínimo
- `(app)/` — layout con sidebar + header, todas las rutas de la app van aquí

El middleware existente ya maneja el redirect. El layout `(app)/layout.tsx` lee la sesión con `auth()` de NextAuth v5 para mostrar nombre/rol en header.

Dashboard usa Server Components con queries Prisma directas (sin API Route) — patrón correcto para datos internos.

## Affected Areas

| Área | Impacto | Descripción |
|------|---------|-------------|
| `src/app/page.tsx` | Modificado | Redirect a `/dashboard` |
| `src/app/layout.tsx` | Modificado | Metadata en español, lang="es" |
| `src/app/(auth)/login/` | Nuevo | Página + Server Action de login |
| `src/app/(app)/layout.tsx` | Nuevo | Shell autenticado con sidebar/header |
| `src/app/(app)/dashboard/` | Nuevo | Dashboard con métricas |
| `src/types/next-auth.d.ts` | Nuevo | Augmentación de tipos de sesión |
| `prisma/seed.ts` | Nuevo | Usuario SUPER_ADMIN inicial |
| `.env.example` | Modificado | DATABASE_URL + NEXTAUTH_SECRET documentados |

## Risks

| Riesgo | Probabilidad | Mitigación |
|--------|-------------|------------|
| Next.js 16 breaking changes en layouts | Media | Leer `node_modules/next/dist/docs/` antes de escribir |
| NextAuth v5 `auth()` en Server Components | Media | Verificar docs oficiales v5 beta |
| Sin DATABASE_URL → seed falla | Alta | Documentar pasos de setup claramente |

## Rollback Plan

Todos los archivos son nuevos excepto `page.tsx` y `layout.tsx`. Revertir es eliminar los directorios `(auth)/` y `(app)/` y restaurar `page.tsx` y `layout.tsx` al estado original con git.

## Dependencies

- PostgreSQL corriendo localmente o en la nube
- `DATABASE_URL` y `NEXTAUTH_SECRET` configurados en `.env`

## Success Criteria

- [ ] `npm run dev` inicia sin errores TypeScript
- [ ] `/login` muestra formulario y autentica con credenciales del seed
- [ ] Usuario autenticado ve el dashboard con sidebar
- [ ] Usuario no autenticado es redirigido a `/login` desde cualquier ruta
- [ ] Dashboard muestra contadores (aunque sean 0) sin errores
- [ ] `npx tsc --noEmit` pasa sin errores
