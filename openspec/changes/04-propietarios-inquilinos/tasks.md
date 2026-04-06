# Tasks: 04-propietarios-inquilinos

## Phase 1: Permisos y Queries

- [x] 1.1 Crear `src/lib/propietarios/permissions.ts` con reglas por rol para read/create/update/delete.
- [x] 1.2 Crear `src/lib/inquilinos/permissions.ts` con reglas por rol equivalentes.
- [x] 1.3 Crear `src/lib/propietarios/queries.ts` con `getPropietarios`, `getPropietarioById` y checks de unicidad/dependencias.
- [x] 1.4 Crear `src/lib/inquilinos/queries.ts` con `getInquilinos`, `getInquilinoById` y checks de unicidad/contratos activos.
- [x] 1.5 Escribir pruebas de queries/permissions en `tests/propietarios/{queries,permissions}.test.ts` y `tests/inquilinos/{queries,permissions}.test.ts`.

## Phase 2: Formularios Zod y Types

- [x] 2.1 Definir schemas Zod para alta/edición de propietarios (campos requeridos, opcionales y normalización).
- [x] 2.2 Definir schemas Zod para alta/edición de inquilinos.
- [x] 2.3 Definir tipos de estado de acción (`ActionState`) para errores por campo y mensajes globales.
- [x] 2.4 Agregar pruebas unitarias de validación para casos válidos e inválidos (duplicados, campos opcionales vacíos, formatos).

## Phase 3: Server Actions

- [x] 3.1 Crear `src/lib/propietarios/actions.ts` con `createPropietario`, `updatePropietario`, `deletePropietario`.
- [x] 3.2 Crear `src/lib/inquilinos/actions.ts` con `createInquilino`, `updateInquilino`, `deleteInquilino`.
- [x] 3.3 Integrar permisos + validaciones + manejo de errores Prisma/negocio + `revalidatePath`/redirect.
- [x] 3.4 Escribir pruebas de acciones en `tests/propietarios/actions.test.ts` y `tests/inquilinos/actions.test.ts`.

## Phase 4: Páginas RSC (Propietarios)

- [x] 4.1 Crear `src/app/(app)/propietarios/page.tsx` (listado RSC con búsqueda/paginación básica).
- [x] 4.2 Crear `src/app/(app)/propietarios/nuevo/page.tsx` con formulario client y `useActionState`.
- [x] 4.3 Crear `src/app/(app)/propietarios/[id]/page.tsx` (detalle).
- [x] 4.4 Crear `src/app/(app)/propietarios/[id]/editar/page.tsx` con carga inicial y submit por action.
- [x] 4.5 Escribir pruebas de páginas en `tests/propietarios/pages.test.tsx` (render, permisos, estados vacíos/error).

## Phase 5: Páginas RSC (Inquilinos)

- [x] 5.1 Crear `src/app/(app)/inquilinos/page.tsx` (listado RSC con búsqueda/paginación básica).
- [x] 5.2 Crear `src/app/(app)/inquilinos/nuevo/page.tsx` con formulario client y `useActionState`.
- [x] 5.3 Crear `src/app/(app)/inquilinos/[id]/page.tsx` (detalle).
- [x] 5.4 Crear `src/app/(app)/inquilinos/[id]/editar/page.tsx` con carga inicial y submit por action.
- [x] 5.5 Escribir pruebas de páginas en `tests/inquilinos/pages.test.tsx` (render, permisos, estados vacíos/error).

## Phase 6: Actualización UI Global (Sidebar)

- [x] 6.1 Revisar `src/components/sidebar.tsx` para asegurar estado activo correcto en rutas `/propietarios` y `/inquilinos` (incluyendo subrutas).
- [x] 6.2 Ajustar etiquetas/orden visual si mejora claridad de navegación sin romper patrón existente.
- [x] 6.3 Agregar/actualizar prueba de navegación activa en tests de layout si aplica.
