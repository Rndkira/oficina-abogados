# Autenticación — Especificación

## Purpose

Gestión de acceso al sistema: login, sesión JWT, logout y protección de rutas para la oficina de abogados.

## Requirements

### Requirement: Login con Credenciales

El sistema MUST autenticar usuarios mediante email y contraseña.
El sistema MUST rechazar usuarios inactivos aunque las credenciales sean correctas.
El sistema MUST almacenar rol y nombre del usuario en el token JWT.

#### Scenario: Login exitoso

- GIVEN un usuario activo con email y contraseña válidos existe en la base de datos
- WHEN el usuario envía el formulario de login con credenciales correctas
- THEN el sistema crea una sesión JWT con id, email, nombre y rol del usuario
- AND redirige al usuario a `/dashboard`

#### Scenario: Credenciales incorrectas

- GIVEN un usuario intenta hacer login
- WHEN el email no existe o la contraseña no coincide
- THEN el sistema muestra un mensaje de error genérico
- AND no crea sesión

#### Scenario: Usuario inactivo

- GIVEN un usuario con `activo = false` en la base de datos
- WHEN intenta hacer login con credenciales correctas
- THEN el sistema rechaza el acceso
- AND muestra mensaje de error

#### Scenario: Campos vacíos

- GIVEN el formulario de login
- WHEN el usuario envía sin email o sin contraseña
- THEN el sistema muestra validación de campos requeridos
- AND no realiza llamada al servidor

---

### Requirement: Protección de Rutas

El sistema MUST redirigir usuarios no autenticados a `/login` desde cualquier ruta protegida.
El sistema MUST redirigir usuarios autenticados de `/login` a `/dashboard`.

#### Scenario: Acceso sin sesión

- GIVEN un usuario sin sesión activa
- WHEN intenta navegar a cualquier ruta que no sea `/login`
- THEN el sistema redirige a `/login`

#### Scenario: Login ya autenticado

- GIVEN un usuario con sesión activa
- WHEN navega a `/login`
- THEN el sistema redirige a `/dashboard`

---

### Requirement: Logout

El sistema MUST permitir al usuario cerrar sesión desde cualquier pantalla autenticada.
El sistema MUST destruir la sesión JWT y redirigir a `/login` al cerrar sesión.

#### Scenario: Logout exitoso

- GIVEN un usuario autenticado en cualquier pantalla
- WHEN ejecuta la acción de logout
- THEN el sistema invalida la sesión
- AND redirige a `/login`

---

### Requirement: Sesión con Rol

El sistema MUST exponer `session.user.rol` y `session.user.nombre` tipados en todos los Server Components y Client Components.

#### Scenario: Acceso a datos de sesión

- GIVEN un usuario autenticado con rol ABOGADO
- WHEN cualquier componente lee la sesión
- THEN `session.user.rol` retorna `"ABOGADO"`
- AND `session.user.nombre` retorna el nombre completo del usuario
