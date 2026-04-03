# Tasks: Base del Sistema — Auth, Layout y Dashboard

## Phase 1: Tipos y Configuración Base

- [x] 1.1 Crear `src/types/next-auth.d.ts` — augmentar `Session` y `JWT` con `id`, `nombre`, `rol` tipados (elimina todos los `as any` en auth/config.ts)
- [x] 1.2 Modificar `src/app/layout.tsx` — cambiar `lang="en"` a `lang="es"`, actualizar metadata del sitio (título, descripción)
- [x] 1.3 Modificar `src/app/page.tsx` — reemplazar placeholder con `redirect("/dashboard")`

## Phase 2: Autenticación — Login

- [x] 2.1 Crear `src/app/(auth)/login/actions.ts` — Server Action `loginAction` con `useActionState`, llama `signIn("credentials")`, retorna `{ error?: string }`
- [x] 2.2 Crear `src/app/(auth)/login/page.tsx` — formulario Client Component con `useActionState`, campos email/password, manejo de errores, botón con estado pending
- [x] 2.3 Verificar `src/lib/auth/config.ts` — actualizar tipos con `next-auth.d.ts`, quitar casteos `as any`

## Phase 3: Layout Autenticado

- [x] 3.1 Crear `src/components/sidebar.tsx` — navegación con ítems: Dashboard, Propiedades, Propietarios, Inquilinos, Contratos, Pagos, Casos, Clientes, Reportes; ítem Usuarios solo para ADMIN/SUPER_ADMIN; resalta ruta activa con `usePathname`
- [x] 3.2 Crear `src/components/header.tsx` — muestra nombre, rol y avatar con iniciales del usuario; menú dropdown con botón logout que llama `signOut()`
- [x] 3.3 Crear `src/app/(app)/layout.tsx` — lee sesión con `auth()`, renderiza sidebar + header, pasa datos de usuario a componentes

## Phase 4: Dashboard

- [x] 4.1 Crear `src/app/(app)/dashboard/page.tsx` — Server Component; ejecuta `Promise.all` con 4 queries Prisma: `contrato.count(ACTIVO)`, `pago.count(PENDIENTE)`, `caso.count(ABIERTO|EN_PROCESO)`, `audiencia.findMany(próximas 7 días, limit 5)`; filtra por `abogadoId` si rol es ABOGADO
- [x] 4.2 Crear tarjetas de métricas dentro del dashboard — contratos activos, pagos pendientes (con monto total), casos abiertos, próximas audiencias
- [x] 4.3 Crear lista de próximas audiencias — muestra título del caso, fecha formateada, lugar y estado; mensaje vacío si no hay audiencias

## Phase 5: Verificación

- [x] 5.1 `npx tsc --noEmit` — debe pasar sin errores
- [x] 5.2 `npm run lint` — debe pasar sin errores
- [ ] 5.3 Verificar login exitoso con `admin@oficina.com` / `Admin123!` en `npm run dev`
- [ ] 5.4 Verificar redirect de `/` a `/dashboard`
- [ ] 5.5 Verificar redirect a `/login` al acceder sin sesión
- [ ] 5.6 Verificar que el sidebar resalta la ruta activa
- [ ] 5.7 Verificar que el dashboard carga métricas (valores 0 es válido con DB vacía)
- [ ] 5.8 Verificar logout desde el header redirige a `/login`
