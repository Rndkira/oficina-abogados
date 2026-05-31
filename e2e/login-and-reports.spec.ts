import { test, expect } from '@playwright/test';

test.describe('Portal de la Oficina de Abogados - Auditoria de E2E & UX', () => {
  
  test('UX Audit - La pagina de Login debe cargar con membrete y campos accesibles', async ({ page }) => {
    // 1. Navegar a la página de login
    await page.goto('/login');

    // 2. Verificar cabecera y consistencia visual
    const loginHeader = page.locator('h1');
    await expect(loginHeader).toBeVisible();
    await expect(loginHeader).toHaveText('Oficina de Abogados');

    // 3. Verificar accesibilidad de los campos de entrada de credenciales
    const emailInput = page.locator('input[type="email"]');
    const passwordInput = page.locator('input[type="password"]');
    
    await expect(emailInput).toBeVisible();
    await expect(emailInput).toBeEditable();
    await expect(emailInput).toHaveAttribute('placeholder', /.*/);

    await expect(passwordInput).toBeVisible();
    await expect(passwordInput).toBeEditable();

    // 4. Verificar presencia del botón principal de acción
    const submitButton = page.locator('button[type="submit"]');
    await expect(submitButton).toBeVisible();
    await expect(submitButton).toBeEnabled();
    await expect(submitButton).toHaveText('Iniciar sesión');
  });

  test('Seguridad & Routing - Acceso anonimo a Reporte de Propietario debe redirigir a Login', async ({ page }) => {
    // 1. Intentar acceder a un reporte seguro sin autenticación
    await page.goto('/propietarios/1/reporte');

    // 2. Confirmar que el Middleware y Auth.js redirigen al login de forma segura
    await expect(page).toHaveURL(/.*\/login/);
  });

  test('Seguridad & Routing - Acceso anonimo a Reporte de Caso debe redirigir a Login', async ({ page }) => {
    // 1. Intentar acceder a un reporte de caso seguro
    await page.goto('/casos/1/reporte');

    // 2. Confirmar la redirección automática al flujo de autenticación
    await expect(page).toHaveURL(/.*\/login/);
  });
});
