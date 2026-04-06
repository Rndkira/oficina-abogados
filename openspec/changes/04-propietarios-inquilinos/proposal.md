## Proposal: 04-propietarios-inquilinos

**Change**: 04-propietarios-inquilinos
**Status**: proposed

---

## Intent
Crear dos CRUDs separados pero consistentes para Propietarios e Inquilinos en el sistema de `oficina-abogados`.

## Scope
- Listado, creación, edición y eliminación de Propietarios.
- Listado, creación, edición y eliminación de Inquilinos.
- Control de acceso basado en roles (SUPER_ADMIN, ADMIN, ABOGADO, ASISTENTE).
- Manejo seguro de relaciones:
  - No se puede eliminar un Propietario si tiene Propiedades vinculadas.
  - No se puede eliminar un Inquilino si tiene Contratos activos.
- Validación de datos (Zod) y manejo de unicidad de emails/cédulas.

## Approach
Replicar el patrón probado en `03-clientes-crud`:
- **Architecture**: Next.js 16 con React Server Components (RSC) para páginas de listado y detalle, y Server Actions para mutaciones (create, update, delete).
- **Forms**: Componentes Client (`'use client'`) manejando estado con `useActionState` y validación con `Zod`.
- **Authorization**: Uso estricto de `forbidden()` de `next/navigation` en server actions y RSC pages cuando un usuario no tenga permisos, asegurando semántica 403 real.
- **Modularity**: Crear utilidades compartidas para validación de formato (ej. Cédula) pero mantener los módulos separados (`src/app/(app)/propietarios` y `src/app/(app)/inquilinos`) para respetar el dominio de negocio donde un propietario tiene restricciones distintas a un inquilino.
- **Testing**: Strict TDD, creando pruebas de integración y unitarias para queries, permissions y actions ANTES de implementar las páginas RSC.