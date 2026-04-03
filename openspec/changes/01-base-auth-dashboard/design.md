# Design: Base del Sistema — Auth, Layout y Dashboard

## Technical Approach

Route Groups de Next.js App Router para separar layouts. Login via Server Action con `signIn()` de NextAuth v5. Dashboard con Server Components y queries Prisma en paralelo. El middleware existente ya gestiona el guard — el diseño no lo toca.

## Architecture Decisions

### Decision: Formulario de Login

| Opción | Tradeoff | Decisión |
|--------|----------|----------|
| `useActionState` + Server Action | Patrón oficial Next.js 16, manejo de errores reactivo sin JS extra | ✅ Elegido |
| `useState` + `signIn()` client-side | Más JS en cliente, antipatrón Next.js 16 | ❌ Rechazado |
| API Route `/api/auth` custom | Innecesario — NextAuth ya provee handlers | ❌ Rechazado |

### Decision: Layout Autenticado

| Opción | Tradeoff | Decisión |
|--------|----------|----------|
| Route Group `(app)/layout.tsx` | Un layout compartido para todas las rutas protegidas, sin condicionales | ✅ Elegido |
| Layout raíz con condicional de sesión | Código feo, sidebar visible un instante antes del redirect | ❌ Rechazado |

### Decision: Dashboard Data Fetching

| Opción | Tradeoff | Decisión |
|--------|----------|----------|
| Server Component + `Promise.all` directo a Prisma | Cero waterfalls, sin API intermedia, tipado perfecto | ✅ Elegido |
| API Routes + `fetch` desde cliente | Innecesario para datos internos, latencia extra | ❌ Rechazado |

### Decision: Tipos de Sesión

| Opción | Tradeoff | Decisión |
|--------|----------|----------|
| Augmentación con `next-auth.d.ts` | TypeScript correcto, sin `as any` | ✅ Elegido |
| Casteos `as any` en cada componente | Frágil, no escala | ❌ Rechazado |

## Data Flow

```
Usuario → /login (POST)
  → LoginAction (Server Action)
    → signIn("credentials", { email, password })
      → NextAuth authorize() → bcrypt.compare → Usuario DB
        ✓ → JWT { id, email, nombre, rol }
        ✗ → { error: "Credenciales inválidas" }
  → redirect("/dashboard")

Usuario → /dashboard (GET)
  → (app)/layout.tsx → auth() → session.user.nombre + rol
  → dashboard/page.tsx
    → Promise.all([
        prisma.contrato.count({ where: { estado: "ACTIVO" } }),
        prisma.pago.count({ where: { estado: "PENDIENTE" } }),
        prisma.caso.count({ where: { estado: { in: ["ABIERTO","EN_PROCESO"] } } }),
        prisma.audiencia.findMany({ próximas 7 días, limit 5 })
      ])
  → Render métricas con datos del servidor
```

## File Changes

| Archivo | Acción | Descripción |
|---------|--------|-------------|
| `src/app/page.tsx` | Modificar | `redirect("/dashboard")` |
| `src/app/layout.tsx` | Modificar | `lang="es"`, metadata en español |
| `src/app/(auth)/login/page.tsx` | Crear | Formulario login con `useActionState` |
| `src/app/(auth)/login/actions.ts` | Crear | Server Action que llama `signIn()` |
| `src/app/(app)/layout.tsx` | Crear | Sidebar + Header, lee `auth()` |
| `src/app/(app)/dashboard/page.tsx` | Crear | Métricas con `Promise.all` + Prisma |
| `src/components/sidebar.tsx` | Crear | Navegación con íconos Lucide, filtro por rol |
| `src/components/header.tsx` | Crear | Avatar, nombre, rol, botón logout |
| `src/types/next-auth.d.ts` | Crear | Augmentación `Session` y `JWT` con `rol` y `nombre` |
| `prisma/seed.ts` | Crear | SUPER_ADMIN con bcrypt hash |

## Interfaces / Contracts

```typescript
// src/types/next-auth.d.ts
declare module "next-auth" {
  interface Session {
    user: {
      id: string
      email: string
      nombre: string
      rol: "SUPER_ADMIN" | "ADMIN" | "ABOGADO" | "ASISTENTE"
    }
  }
  interface JWT {
    id: string
    nombre: string
    rol: "SUPER_ADMIN" | "ADMIN" | "ABOGADO" | "ASISTENTE"
  }
}

// Login Action return type
type LoginState = { error?: string } | undefined
```

## Testing Strategy

| Capa | Qué probar | Enfoque |
|------|-----------|---------|
| Manual | Login exitoso, fallido, usuario inactivo | Dev server + seed |
| Manual | Redirect sin sesión | Abrir ruta protegida sin cookie |
| Manual | Métricas dashboard | Seed con datos de prueba |
| Type-check | Tipos de sesión | `npx tsc --noEmit` |

## Migration / Rollout

Requiere setup previo:
1. Configurar `DATABASE_URL` en `.env` (PostgreSQL local o Neon)
2. Generar `NEXTAUTH_SECRET` (`openssl rand -base64 32`)
3. `npx prisma migrate dev --name init`
4. `npx prisma db seed`

## Open Questions

- [ ] ¿Usar Neon (serverless Postgres) para Vercel, o PostgreSQL local para desarrollo?
