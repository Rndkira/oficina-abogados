import { test, expect } from '@playwright/test';

test.describe('Flujo Completo de Propiedades - E2E QA Test', () => {

  test('Crear Propietario y luego crear y editar Propiedad', async ({ page }) => {
    // 1. Iniciar sesión como SUPER_ADMIN
    await page.goto('/login');
    await page.fill('input[type="email"]', 'admin@oficina.com');
    await page.fill('input[type="password"]', 'Admin123!');
    await page.click('button[type="submit"]');

    // 2. Verificar llegada al Dashboard
    await expect(page).toHaveURL(/.*\/dashboard/);

    // 3. Crear Propietario de prueba para poder asociarlo a la propiedad
    await page.goto('/propietarios/nuevo');
    await expect(page.locator('h1')).toHaveText('Nuevo propietario');

    const uniqueCedula = `${Math.floor(100 + Math.random() * 900)}${Math.floor(1000000 + Math.random() * 9000000)}${Math.floor(Math.random() * 10)}`;
    const uniqueEmail = `carlos.${Math.floor(1000 + Math.random() * 9000)}@e2e.com`;
    const propietarioNombre = 'Carlos Propietario E2E';

    await page.fill('input[name="nombre"]', propietarioNombre);
    await page.fill('input[name="cedula"]', uniqueCedula);
    await page.fill('input[name="email"]', uniqueEmail);
    await page.fill('input[name="telefono"]', '809-555-0199');
    await page.fill('input[name="direccion"]', 'Av. Sarasota 45, Bella Vista');
    await page.fill('textarea[name="notas"]', 'Creado automáticamente por Playwright');
    
    // Guardar propietario y esperar redirección
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/propietarios\/.+/);
    await expect(page.locator('.bg-red-50')).not.toBeVisible();

    // 4. Crear una Propiedad asociada a ese propietario
    await page.goto('/propiedades/nueva');
    await expect(page.locator('h1')).toHaveText('Nueva propiedad');

    const propiedadNombre = `Apartamento E2E ${Math.floor(100 + Math.random() * 900)}`;
    await page.fill('input[name="nombre"]', propiedadNombre);
    await page.selectOption('select[name="tipo"]', 'APARTAMENTO');
    await page.selectOption('select[name="estado"]', 'DISPONIBLE');
    await page.fill('input[name="ciudad"]', 'Santo Domingo');
    await page.fill('input[name="direccion"]', 'Av. Anacaona 88, Bella Vista');
    await page.fill('input[name="sector"]', 'Anacaona');
    await page.selectOption('select[name="propietarioId"]', { label: propietarioNombre });
    
    await page.fill('input[name="metrosCuadrados"]', '180');
    await page.fill('input[name="comisionPct"]', '10');
    await page.fill('input[name="habitaciones"]', '3');
    await page.fill('input[name="banos"]', '2');
    await page.fill('textarea[name="descripcion"]', 'Excelente apartamento con vista al parque.');

    // Guardar propiedad y esperar redirección a detalles
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/propiedades\/.+/);
    await expect(page.locator('.bg-red-50')).not.toBeVisible();

    // Verificar datos en el detalle (el título de la página tiene el nombre de la propiedad)
    await expect(page.locator('h1')).toContainText(propiedadNombre);

    // 5. Editar la Propiedad directamente (ya que estamos en la vista de edición/detalle)
    const propiedadNombreEditado = `${propiedadNombre} - Editado`;
    await page.fill('input[name="nombre"]', propiedadNombreEditado);
    await page.click('button[type="submit"]');

    // Esperar redirección y verificar actualización exitosa
    await expect(page).toHaveURL(/.*\/propiedades\/.+/);
    await expect(page.locator('.bg-red-50')).not.toBeVisible();
    await expect(page.locator('h1')).toContainText(propiedadNombreEditado);
  });
});
