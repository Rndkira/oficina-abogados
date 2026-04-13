# Design: 04-propietarios-inquilinos

## Technical Approach

Se implementarán dos módulos CRUD paralelos y explícitos por dominio: `propietarios` e `inquilinos`, siguiendo App Router de Next.js 16 con páginas RSC para lectura (listado/detalle/edición) y Server Actions para mutaciones.

La estrategia prioriza consistencia funcional con `clientes`/`propiedades`, pero corrige semántica de autorización para responder **403 real** usando `forbidden()` cuando aplique, manteniendo `notFound()` únicamente para recursos inexistentes.

## Routing (App Router)

### Propietarios

- `src/app/(app)/propietarios/page.tsx` — listado paginado/búsqueda.
- `src/app/(app)/propietarios/nuevo/page.tsx` — alta de propietario.
- `src/app/(app)/propietarios/[id]/page.tsx` — detalle del propietario.
- `src/app/(app)/propietarios/[id]/editar/page.tsx` — edición.

### Inquilinos

- `src/app/(app)/inquilinos/page.tsx` — listado paginado/búsqueda.
- `src/app/(app)/inquilinos/nuevo/page.tsx` — alta de inquilino.
- `src/app/(app)/inquilinos/[id]/page.tsx` — detalle del inquilino.
- `src/app/(app)/inquilinos/[id]/editar/page.tsx` — edición.

## Server Actions

### Propietarios

Archivo: `src/lib/propietarios/actions.ts`

- `createPropietario(formData)`
- `updatePropietario(id, formData)`
- `deletePropietario(id)`

Responsabilidades:
- Validar payload con Zod.
- Verificar permisos por rol (create/update para `SUPER_ADMIN|ADMIN|ABOGADO|ASISTENTE`; delete solo `SUPER_ADMIN|ADMIN`).
- Normalizar datos opcionales (`email`) previo a validación de unicidad. Validar que la `cedula` sea obligatoria.
- Revalidar rutas relevantes (`/propietarios`, `/propietarios/[id]`) y redirigir cuando corresponda.
- Traducir errores de Prisma/negocio a mensajes de dominio entendibles.

### Inquilinos

Archivo: `src/lib/inquilinos/actions.ts`

- `createInquilino(formData)`
- `updateInquilino(id, formData)`
- `deleteInquilino(id)`

Mismas responsabilidades de contrato que propietarios, ajustando reglas de negocio de inquilinos (p. ej. bloqueo por contratos activos al eliminar).

## Queries & Permissions

### Propietarios

- `src/lib/propietarios/queries.ts`
  - `getPropietarios(filters)`
  - `getPropietarioById(id)`
  - helpers para validación de unicidad (`cedula`/`email`) y chequeo de dependencias (`propiedades`).

- `src/lib/propietarios/permissions.ts`
  - funciones puras por rol para `canReadPropietarios`, `canCreatePropietario`, `canUpdatePropietario`, `canDeletePropietario`.
  - contrato uniforme para páginas RSC y actions (una sola fuente de verdad).

### Inquilinos

- `src/lib/inquilinos/queries.ts`
  - `getInquilinos(filters)`
  - `getInquilinoById(id)`
  - helpers de unicidad de `cedula` y chequeo de contratos activos.

- `src/lib/inquilinos/permissions.ts`
  - funciones por rol equivalentes al módulo de propietarios.

## Components & UI Strategy

- Se reutilizarán componentes existentes de Shadcn/UI (`Button`, `Input`, `Label`, `Card`, `Textarea`, `Select`, `Alert` según necesidad).
- Los formularios serán Client Components con `useActionState` para:
  - estado pending,
  - errores de validación por campo,
  - mensajes de error de negocio y confirmación.
- Las páginas (`page.tsx`) se mantienen RSC para resolver datos/permiso en servidor y pasar props serializables al formulario.

## Data & Validation Decisions

1. La `cedula` es obligatoria. El `email` (donde aplique) se tratará como opcional normalizado (`trim`, empty → `null`) para evitar falsos duplicados.
2. Unicidad se valida en dos capas:
   - capa de dominio (query previa con mensajes de negocio),
   - capa DB (manejo de `PrismaClientKnownRequestError` por robustez).
3. Restricciones de borrado:
   - Propietario: bloquear si tiene `propiedades` asociadas.
   - Inquilino: bloquear si tiene contratos activos.

## Authorization Model

- Lectura / creación / edición: `SUPER_ADMIN`, `ADMIN`, `ABOGADO`, `ASISTENTE`.
- Eliminación: solo `SUPER_ADMIN`, `ADMIN`.
- En páginas y acciones sin permiso: `forbidden()` como respuesta estándar.

## TDD Flow

Se seguirá flujo TDD por módulo, en paralelo:

- `tests/propietarios/pages.test.tsx`
- `tests/propietarios/actions.test.ts`
- `tests/propietarios/queries.test.ts`
- `tests/propietarios/permissions.test.ts`

- `tests/inquilinos/pages.test.tsx`
- `tests/inquilinos/actions.test.ts`
- `tests/inquilinos/queries.test.ts`
- `tests/inquilinos/permissions.test.ts`

Orden recomendado de implementación guiado por tests:
1. permissions,
2. queries,
3. schemas/types,
4. actions,
5. pages RSC + forms,
6. ajuste de navegación global.

## File Plan

### Nuevos archivos

- `src/lib/propietarios/actions.ts`
- `src/lib/propietarios/queries.ts`
- `src/lib/propietarios/permissions.ts`
- `src/lib/inquilinos/actions.ts`
- `src/lib/inquilinos/queries.ts`
- `src/lib/inquilinos/permissions.ts`
- `src/app/(app)/propietarios/page.tsx`
- `src/app/(app)/propietarios/nuevo/page.tsx`
- `src/app/(app)/propietarios/[id]/page.tsx`
- `src/app/(app)/propietarios/[id]/editar/page.tsx`
- `src/app/(app)/inquilinos/page.tsx`
- `src/app/(app)/inquilinos/nuevo/page.tsx`
- `src/app/(app)/inquilinos/[id]/page.tsx`
- `src/app/(app)/inquilinos/[id]/editar/page.tsx`
- `tests/propietarios/*`
- `tests/inquilinos/*`

### Archivos a modificar

- `src/components/sidebar.tsx` (solo si se requiere ajuste visual/orden activo del menú para mejorar UX de los nuevos CRUD).

## Risks and Mitigations

1. **Riesgo**: divergencia de reglas RBAC entre pages/actions.
   - **Mitigación**: centralizar en `permissions.ts` y testear funciones puras.
2. **Riesgo**: errores de unicidad por formatos inconsistentes.
   - **Mitigación**: normalización previa y tests de casos borde.
3. **Riesgo**: borrados inválidos por relaciones activas.
   - **Mitigación**: pre-check por queries de dependencia + mensaje funcional claro.
