import { test, expect } from '@playwright/test';

test.describe('Flujo Integrado: Sección de Legal - E2E QA Test', () => {

  test('Ciclo Completo: Registrar Cliente Legal, crear Caso Asociado y Editarlo', async ({ page }) => {
    // 1. Iniciar sesión como SUPER_ADMIN
    await page.goto('/login');
    await page.fill('input[type="email"]', 'admin@oficina.com');
    await page.fill('input[type="password"]', 'Admin123!');
    await page.click('button[type="submit"]');

    // 2. Verificar Dashboard
    await expect(page).toHaveURL(/.*\/dashboard/);

    // 3. Crear Cliente Legal
    await page.goto('/clientes/nuevo');
    await expect(page.locator('h1')).toHaveText('Nuevo cliente');

    const uniqueCedula = `${Math.floor(100 + Math.random() * 900)}${Math.floor(1000000 + Math.random() * 9000000)}${Math.floor(Math.random() * 10)}`;
    const uniqueEmail = `cliente.${Math.floor(1000 + Math.random() * 9000)}@e2e.com`;
    const clienteNombre = `Carlos Cliente ${Math.floor(100 + Math.random() * 900)} E2E`;

    await page.fill('input[name="nombre"]', clienteNombre);
    await page.selectOption('select[name="tipo"]', 'PERSONA_FISICA');
    await page.fill('input[name="cedula"]', uniqueCedula);
    await page.fill('input[name="telefono"]', '809-555-0377');
    await page.fill('input[name="email"]', uniqueEmail);
    await page.fill('input[name="direccion"]', 'Av. Tiradentes 40, Naco');
    await page.fill('textarea[name="notas"]', 'Cliente calificado E2E para litigios civiles.');
    await page.click('button[type="submit"]');

    // Esperar redirección y dar buffer de 1.5s para la consistencia del Neon connection pool
    await expect(page).toHaveURL(/.*\/clientes\/.+/);
    await expect(page.locator('.bg-red-50')).not.toBeVisible();
    await page.waitForTimeout(1500);

    // 4. Crear Caso Legal asociado a este nuevo cliente
    await page.goto('/casos/nuevo');
    await expect(page.locator('h1')).toHaveText('Nuevo caso');

    const casoNumero = `CAS-${Math.floor(10000 + Math.random() * 90000)}`;
    const casoTitulo = `Litigio Civil E2E ${Math.floor(100 + Math.random() * 900)}`;
    await page.fill('input[name="numero"]', casoNumero);
    await page.fill('input[name="titulo"]', casoTitulo);
    await page.selectOption('select[name="tipo"]', 'CIVIL');
    await page.selectOption('select[name="estado"]', 'ABIERTO');
    await page.fill('input[name="fechaApertura"]', '2026-01-01');
    
    // Seleccionar el cliente que acabamos de registrar
    await page.selectOption('select[name="clienteId"]', { label: clienteNombre });
    
    await page.fill('input[name="expediente"]', 'EXP-2026-E2E');
    await page.fill('input[name="tribunal"]', 'Cámara Civil y Comercial D.N.');
    await page.fill('textarea[name="descripcion"]', 'Disputa contractual de alto nivel simulada vía Playwright.');
    await page.fill('textarea[name="notas"]', 'Notas procesales del caso de prueba.');
    
    await page.click('button[type="submit"]');

    // Esperar redirección y dar buffer de 1.5s
    await expect(page).toHaveURL(/.*\/casos\/.+/);
    await expect(page.locator('.bg-red-50')).not.toBeVisible();
    await expect(page.locator('h1')).toContainText(`Caso ${casoNumero}`);
    await page.waitForTimeout(1500);

    // 5. Editar el Caso
    await page.click('a:has-text("Editar")');
    await expect(page.locator('h1')).toContainText('Editar caso');

    await page.selectOption('select[name="estado"]', 'EN_PROCESO');
    await page.click('button[type="submit"]');

    // Esperar redirección y confirmar actualización exitosa
    await expect(page).toHaveURL(/.*\/casos\/.+/);
    await expect(page.locator('.bg-red-50')).not.toBeVisible();
    await expect(page.locator('h1')).toContainText(`Caso ${casoNumero}`);
  });
});
