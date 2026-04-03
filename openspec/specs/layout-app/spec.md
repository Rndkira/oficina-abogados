# Layout de Aplicación — Especificación

## Purpose

Shell visual del sistema autenticado: sidebar de navegación, header con información del usuario y estructura de rutas con route groups.

## Requirements

### Requirement: Sidebar de Navegación

El sistema MUST mostrar un sidebar con todos los módulos disponibles para el rol del usuario.
El sistema MUST resaltar la ruta activa en el sidebar.
El sidebar MUST incluir: Dashboard, Propiedades, Propietarios, Inquilinos, Contratos, Pagos, Casos, Clientes, Reportes, Usuarios (solo ADMIN/SUPER_ADMIN).

#### Scenario: Navegación básica

- GIVEN un usuario autenticado en cualquier ruta de la app
- WHEN visualiza el sidebar
- THEN ve todos los módulos de navegación con íconos y etiquetas
- AND el módulo activo está visualmente resaltado

#### Scenario: Enlace de Usuarios oculto para ABOGADO

- GIVEN un usuario con rol ABOGADO
- WHEN visualiza el sidebar
- THEN NO ve el enlace a `/usuarios`

#### Scenario: Enlace de Usuarios visible para ADMIN

- GIVEN un usuario con rol ADMIN o SUPER_ADMIN
- WHEN visualiza el sidebar
- THEN ve el enlace a `/usuarios` en el sidebar

---

### Requirement: Header con Información de Usuario

El sistema MUST mostrar en el header el nombre, rol y avatar (iniciales) del usuario autenticado.
El sistema MUST incluir un botón/menú de logout en el header.

#### Scenario: Header con datos de sesión

- GIVEN un usuario autenticado con nombre "Randy Canela" y rol "ABOGADO"
- WHEN visualiza cualquier pantalla de la app
- THEN el header muestra "Randy Canela", "Abogado" y sus iniciales "RC"

#### Scenario: Logout desde header

- GIVEN un usuario autenticado
- WHEN hace clic en logout desde el menú del header
- THEN el sistema cierra sesión y redirige a `/login`

---

### Requirement: Route Groups

El sistema MUST usar route groups para separar layouts:
- `(auth)/` — rutas públicas sin sidebar (solo `/login`)
- `(app)/` — rutas protegidas con sidebar y header

#### Scenario: Ruta pública sin sidebar

- GIVEN un usuario no autenticado
- WHEN navega a `/login`
- THEN ve el formulario sin sidebar ni header de app

#### Scenario: Ruta protegida con layout completo

- GIVEN un usuario autenticado
- WHEN navega a `/dashboard` o cualquier ruta de app
- THEN ve el sidebar y el header correctamente renderizados
