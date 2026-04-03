# Dashboard — Especificación

## Purpose

Vista resumen del sistema que muestra métricas clave según el rol del usuario autenticado.

## Requirements

### Requirement: Métricas Globales

El sistema MUST mostrar en el dashboard las siguientes métricas:
- Total de contratos activos
- Total de pagos pendientes (y monto total)
- Total de casos abiertos
- Próximas audiencias (dentro de los próximos 7 días)

#### Scenario: Dashboard con datos

- GIVEN un usuario autenticado con contratos, pagos y casos en el sistema
- WHEN navega a `/dashboard`
- THEN ve tarjetas con los contadores correctos para cada métrica
- AND las métricas reflejan el estado actual de la base de datos

#### Scenario: Dashboard vacío

- GIVEN un usuario autenticado sin datos en el sistema
- WHEN navega a `/dashboard`
- THEN ve las tarjetas de métricas con valor 0
- AND no se muestran errores

---

### Requirement: Métricas Filtradas por Rol

El sistema SHOULD filtrar las métricas según el rol del usuario:
- ABOGADO: ve solo sus propios contratos, casos y audiencias
- ADMIN / SUPER_ADMIN: ve métricas globales de todos los abogados

#### Scenario: ABOGADO ve sus propias métricas

- GIVEN un usuario con rol ABOGADO
- WHEN navega al dashboard
- THEN las métricas muestran solo registros donde `abogadoId = session.user.id`

#### Scenario: ADMIN ve métricas globales

- GIVEN un usuario con rol ADMIN o SUPER_ADMIN
- WHEN navega al dashboard
- THEN las métricas muestran totales de todos los abogados del sistema

---

### Requirement: Rendimiento del Dashboard

El dashboard MUST cargar las métricas en el servidor (Server Component).
El sistema SHOULD ejecutar las queries de métricas en paralelo.

#### Scenario: Carga sin bloqueo

- GIVEN un usuario navega al dashboard
- WHEN el servidor renderiza la página
- THEN las 4 queries de métricas se ejecutan en paralelo con `Promise.all`
- AND la página renderiza con todos los datos en un solo render

---

### Requirement: Lista de Próximas Audiencias

El sistema MUST mostrar una lista de las próximas 5 audiencias programadas dentro de los 7 días siguientes.

#### Scenario: Audiencias próximas visibles

- GIVEN existen audiencias con estado PROGRAMADA en los próximos 7 días
- WHEN el usuario visualiza el dashboard
- THEN ve una lista con: título del caso, fecha, lugar y estado de cada audiencia

#### Scenario: Sin audiencias próximas

- GIVEN no existen audiencias programadas en los próximos 7 días
- WHEN el usuario visualiza el dashboard
- THEN ve un mensaje indicando que no hay audiencias próximas
