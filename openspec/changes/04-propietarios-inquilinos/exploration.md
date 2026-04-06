## Exploration: 04-propietarios-inquilinos

### Current State
El esquema Prisma ya define `Propietario` y `Inquilino` como entidades separadas con datos de contacto y vínculos de negocio: `Propietario -> Propiedad[] -> Contrato[]` y `Inquilino -> Contrato[]`, además de relaciones 1:1 opcionales con `ClienteLegal` (`prisma/schema.prisma`).

En código ya existen dos referencias claras que sirven como base arquitectónica: el CRUD de `propiedades` (`src/app/(app)/propiedades/*`, `src/lib/propiedades/*`, `tests/propiedades/*`) y el CRUD de `clientes` (`src/app/(app)/clientes/*`, `src/lib/clientes/*`, `src/components/clientes/*`, `tests/clientes/*`). Ambos usan App Router con páginas RSC, Server Actions para mutación y formularios client con `useActionState`.

El RBAC actual NO es uniforme: `clientes/nuevo` y `clientes/[id]/editar` usan `forbidden()`, mientras `propiedades/[id]` oculta falta de acceso con `notFound()` y las actions devuelven errores de texto. La navegación ya expone `/propietarios` e `/inquilinos` bajo el grupo visual “Propiedades” en `src/components/sidebar.tsx`, así que no hace falta rediseñar el menú para cumplir el objetivo inicial.

### Affected Areas
- `prisma/schema.prisma` — confirma constraints y relaciones que condicionan create/update/delete.
- `src/components/sidebar.tsx` — ya contiene enlaces `/propietarios` e `/inquilinos`; puede requerir solo ajuste visual si se quiere submenú real.
- `src/app/(app)/propiedades/*` — patrón para listados/detalle/formulario RSC + Server Actions con catálogos.
- `src/lib/propiedades/{queries,permissions}.ts` — ejemplo de separación queries/permissions por módulo.
- `src/app/(app)/clientes/*` — patrón más cercano para CRUD completo con validaciones, páginas `nuevo/editar`, y tests de permisos.
- `src/lib/clientes/{queries,permissions}.ts` — ejemplo de catálogos, unicidad previa y autorización por rol.
- `src/components/clientes/{ClienteForm,ClienteCard}.tsx` — referencia presentational reusable desde páginas RSC.
- `tests/propiedades/*` y `tests/clientes/*` — base para Strict TDD con pruebas de pages, actions, queries y permissions.

### Approaches
1. **Dos módulos paralelos con utilidades compartidas** — crear `src/lib/propietarios/*`, `src/lib/inquilinos/*`, rutas `/propietarios` y `/inquilinos`, y componentes presentational separados, extrayendo helpers comunes para validación/contacto/RBAC.
   - Pros: mantiene lenguaje del dominio, encaja con URLs ya presentes en sidebar, reduce acoplamiento accidental entre propietario e inquilino.
   - Cons: hay duplicación controlada en formularios, queries y tests si no se factoriza bien.
   - Effort: Medium

2. **Un módulo genérico de “personas inmobiliarias”** — implementar una capa compartida fuerte y derivar vistas según tipo (`propietario` vs `inquilino`).
   - Pros: menos duplicación de UI y validaciones.
   - Cons: fuerza abstracción prematura; los modelos ya no son simétricos (`Propietario` se liga a `Propiedad`, `Inquilino` a `Contrato`, y solo `Propietario.email` es `@unique` hoy).
   - Effort: High

### Recommendation
Recomiendo **Dos módulos paralelos con utilidades compartidas**. AQUÍ HAY QUE RESPETAR EL DOMINIO antes que perseguir DRY a ciegas: `Propietario` e `Inquilino` comparten datos de contacto, pero sus restricciones de borrado, catálogos, listados y relaciones de negocio son distintas. Lo correcto es compartir helpers de validación/normalización y reglas RBAC, no colapsar ambos CRUD en una abstracción única.

Además, para `04` conviene tomar la forma de `03-clientes-crud` como referencia principal para páginas `nuevo/editar`, formularios client y tests, pero corrigiendo la semántica de autorización al estándar pedido: `forbidden()` para 403 y `notFound()` solo cuando el recurso realmente no existe.

### Risks
- **Unicidad inconsistente de email**: `Propietario.email` tiene `@unique`, pero `Inquilino.email` NO. Si el requerimiento es “email único opcional” para ambos, hoy el schema no lo garantiza para inquilinos.
- **Normalización insuficiente**: no hay evidencia de normalización de cédula/email antes de validar; espacios, mayúsculas y formatos con guiones pueden generar falsos “distintos”.
- **Delete con relaciones activas**: borrar un propietario con `Propiedad`/`ClienteLegal` o un inquilino con `Contrato`/`ClienteLegal` probablemente fallará por integridad referencial si no se valida antes con mensajes de negocio claros.
- **RBAC no uniforme entre módulos previos**: si se copia `02-propiedades-crud` tal cual, se heredará `notFound()` para accesos denegados en vez de `forbidden()`.
- **Strict TDD vs config histórica**: `openspec/config.yaml` dice que no había runner, pero `package.json` y `tests/` muestran Vitest/RTL activos; el cambio `04` debe seguir la realidad del repo, no la configuración desactualizada.

### Ready for Proposal
Yes — el cambio está suficientemente explorado. La propuesta debería pedir explícitamente: (1) CRUD RSC de `Propietario` e `Inquilino` con Server Actions, (2) RBAC uniforme por rol, (3) validación y normalización de cédula/email, (4) reglas de borrado seguro por relaciones activas, y (5) suite TDD paralela a `clientes`/`propiedades`.
