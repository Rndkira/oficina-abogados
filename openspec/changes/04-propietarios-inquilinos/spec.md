# 04-propietarios-inquilinos — Especificación

## Purpose

Definir el comportamiento funcional y de autorización para la gestión de **propietarios** e **inquilinos** en el sistema, incluyendo reglas de validación de unicidad y restricciones de borrado por integridad de negocio.

## Requirements

### Requirement: CRUD de Propietarios con Control por Rol

El sistema MUST permitir crear, listar, ver detalle y editar propietarios a los roles `SUPER_ADMIN`, `ADMIN`, `ABOGADO` y `ASISTENTE`.
El sistema MUST permitir eliminar propietarios **solo** a los roles `SUPER_ADMIN` y `ADMIN`.
El sistema MUST denegar operaciones no autorizadas con respuesta de acceso prohibido.

#### Scenario: Crear propietario con rol autorizado

- GIVEN un usuario autenticado con rol `ABOGADO`
- WHEN envía una solicitud válida para crear un propietario
- THEN el sistema crea el propietario
- AND retorna confirmación de operación exitosa

#### Scenario: Eliminar propietario con rol autorizado

- GIVEN un usuario autenticado con rol `ADMIN`
- AND existe un propietario elegible para borrado
- WHEN solicita eliminar dicho propietario
- THEN el sistema ejecuta la eliminación
- AND retorna confirmación de operación exitosa

#### Scenario: Eliminar propietario con rol no autorizado

- GIVEN un usuario autenticado con rol `ASISTENTE`
- AND existe un propietario
- WHEN intenta eliminar el propietario
- THEN el sistema rechaza la operación por autorización
- AND retorna un error de permisos insuficientes

---

### Requirement: Unicidad Opcional de Cédula y Email en Propietarios

El sistema MUST validar que `cedula` sea única cuando el valor sea provisto.
El sistema MUST validar que `email` sea único cuando el valor sea provisto.
El sistema SHOULD permitir múltiples propietarios sin `cedula` y/o sin `email` cuando esos campos sean opcionales y se omitan.

#### Scenario: Crear propietario con cédula duplicada

- GIVEN existe un propietario con `cedula = "001-1234567-8"`
- WHEN un usuario crea otro propietario con la misma cédula
- THEN el sistema rechaza la operación por violación de unicidad
- AND retorna un error de validación para `cedula`

#### Scenario: Crear propietario con email duplicado

- GIVEN existe un propietario con `email = "propietario@ejemplo.com"`
- WHEN un usuario crea otro propietario con el mismo email
- THEN el sistema rechaza la operación por violación de unicidad
- AND retorna un error de validación para `email`

#### Scenario: Crear propietario sin cédula ni email

- GIVEN un usuario autenticado con rol autorizado
- WHEN crea un propietario omitiendo `cedula` y `email`
- THEN el sistema acepta la operación
- AND crea el propietario si el resto de campos requeridos es válido

---

### Requirement: Restricción de Borrado de Propietarios con Propiedades Asociadas

El sistema MUST impedir eliminar un propietario cuando `propietario.propiedades.length > 0`.
El sistema MUST manejar la restricción de integridad a nivel de query/relación y retornar un error de negocio entendible para el usuario.

#### Scenario: Intento de borrado con propiedades asociadas

- GIVEN existe un propietario con al menos una propiedad asociada
- WHEN un usuario con rol `SUPER_ADMIN` solicita eliminar ese propietario
- THEN el sistema rechaza la operación
- AND retorna un error indicando que no se puede eliminar porque tiene propiedades asociadas

#### Scenario: Borrado de propietario sin propiedades asociadas

- GIVEN existe un propietario sin propiedades asociadas
- WHEN un usuario con rol `ADMIN` solicita eliminarlo
- THEN el sistema elimina el registro
- AND retorna confirmación de eliminación

---

### Requirement: CRUD de Inquilinos con Control por Rol

El sistema MUST permitir crear, listar, ver detalle y editar inquilinos a los roles `SUPER_ADMIN`, `ADMIN`, `ABOGADO` y `ASISTENTE`.
El sistema MUST permitir eliminar inquilinos **solo** a los roles `SUPER_ADMIN` y `ADMIN`.
El sistema MUST denegar operaciones no autorizadas con respuesta de acceso prohibido.

#### Scenario: Editar inquilino con rol autorizado

- GIVEN un usuario autenticado con rol `ASISTENTE`
- AND existe un inquilino
- WHEN envía una edición válida del inquilino
- THEN el sistema guarda los cambios
- AND retorna confirmación de operación exitosa

#### Scenario: Eliminar inquilino con rol no autorizado

- GIVEN un usuario autenticado con rol `ABOGADO`
- AND existe un inquilino
- WHEN intenta eliminar el inquilino
- THEN el sistema rechaza la operación por autorización
- AND retorna un error de permisos insuficientes

---

### Requirement: Unicidad Opcional de Cédula en Inquilinos

El sistema MUST validar que `cedula` sea única cuando el valor sea provisto.
El sistema SHOULD permitir múltiples inquilinos sin `cedula` cuando el campo sea opcional y se omita.

#### Scenario: Crear inquilino con cédula duplicada

- GIVEN existe un inquilino con `cedula = "402-1234567-1"`
- WHEN un usuario crea otro inquilino con la misma cédula
- THEN el sistema rechaza la operación por violación de unicidad
- AND retorna un error de validación para `cedula`

#### Scenario: Crear inquilino sin cédula

- GIVEN un usuario autenticado con rol autorizado
- WHEN crea un inquilino omitiendo `cedula`
- THEN el sistema acepta la operación
- AND crea el inquilino si el resto de campos requeridos es válido

---

### Requirement: Restricción de Borrado de Inquilinos con Contratos Activos

El sistema MUST impedir eliminar un inquilino cuando tenga contratos activos.
El sistema MUST retornar un error de negocio claro cuando la eliminación sea rechazada por esta regla.

#### Scenario: Intento de borrado con contratos activos

- GIVEN existe un inquilino con uno o más contratos activos
- WHEN un usuario con rol `ADMIN` solicita eliminar ese inquilino
- THEN el sistema rechaza la operación
- AND retorna un error indicando que no se puede eliminar por contratos activos

#### Scenario: Borrado de inquilino sin contratos activos

- GIVEN existe un inquilino sin contratos activos
- WHEN un usuario con rol `SUPER_ADMIN` solicita eliminarlo
- THEN el sistema elimina el registro
- AND retorna confirmación de eliminación
