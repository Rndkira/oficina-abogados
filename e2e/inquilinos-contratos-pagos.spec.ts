import { test, expect } from '@playwright/test';

test.describe('Flujo Integrado: Inquilinos, Contratos y Pagos - E2E QA Test', () => {

  test('Ciclo Completo: Registrar Inquilino, crear Contrato y asentar Pago', async ({ page }) => {
    // 1. Iniciar sesión como SUPER_ADMIN
    await page.goto('/login');
    await page.fill('input[type="email"]', 'admin@oficina.com');
    await page.fill('input[type="password"]', 'Admin123!');
    await page.click('button[type="submit"]');

    // 2. Verificar Dashboard
    await expect(page).toHaveURL(/.*\/dashboard/);

    // 3. Crear Propietario y Propiedad (Prerrequisitos obligatorios de Contrato)
    await page.goto('/propietarios/nuevo');
    const propietarioCedula = `${Math.floor(100 + Math.random() * 900)}${Math.floor(1000000 + Math.random() * 9000000)}${Math.floor(Math.random() * 10)}`;
    const propietarioEmail = `pedro.${Math.floor(1000 + Math.random() * 9000)}@e2e.com`;
    const propietarioNombre = `Pedro Propietario ${Math.floor(100 + Math.random() * 900)} E2E`;

    await page.fill('input[name="nombre"]', propietarioNombre);
    await page.fill('input[name="cedula"]', propietarioCedula);
    await page.fill('input[name="email"]', propietarioEmail);
    await page.fill('input[name="telefono"]', '809-555-0211');
    await page.fill('input[name="direccion"]', 'Av. Sarasota 100');
    await page.click('button[type="submit"]');
    
    // Esperar redirección y dar buffer de 1.5s para consistencia del connection pool de Neon
    await expect(page).toHaveURL(/.*\/propietarios\/.+/);
    await page.waitForTimeout(1500);

    await page.goto('/propiedades/nueva');
    const propiedadNombre = `Local Contrato E2E ${Math.floor(100 + Math.random() * 900)}`;
    await page.fill('input[name="nombre"]', propiedadNombre);
    await page.selectOption('select[name="tipo"]', 'LOCAL_COMERCIAL');
    await page.fill('input[name="direccion"]', 'Av. Winston Churchill 500');
    await page.selectOption('select[name="propietarioId"]', { label: propietarioNombre });
    await page.click('button[type="submit"]');
    
    // Esperar redirección y dar buffer de 1.5s
    await expect(page).toHaveURL(/.*\/propiedades\/.+/);
    await page.waitForTimeout(1500);

    // 4. Crear Inquilino de prueba
    await page.goto('/inquilinos/nuevo');
    await expect(page.locator('h1')).toHaveText('Nuevo inquilino');

    const inquilinoCedula = `${Math.floor(100 + Math.random() * 900)}${Math.floor(1000000 + Math.random() * 9000000)}${Math.floor(Math.random() * 10)}`;
    const inquilinoEmail = `irene.${Math.floor(1000 + Math.random() * 9000)}@e2e.com`;
    const inquilinoNombre = `Irene Inquilina ${Math.floor(100 + Math.random() * 900)} E2E`;

    await page.fill('input[name="nombre"]', inquilinoNombre);
    await page.fill('input[name="cedula"]', inquilinoCedula);
    await page.fill('input[name="email"]', inquilinoEmail);
    await page.fill('input[name="telefono"]', '809-555-0818');
    await page.fill('input[name="direccion"]', 'Av. Abraham Lincoln 99');
    await page.fill('input[name="trabajo"]', 'Ingeniera de Software');
    await page.fill('textarea[name="notas"]', 'Inquilina confiable calificada vía E2E');
    await page.click('button[type="submit"]');

    // Esperar redirección y dar buffer de 1.5s
    await expect(page).toHaveURL(/.*\/inquilinos\/.+/);
    await expect(page.locator('.bg-red-50')).not.toBeVisible();
    await expect(page.locator('h1')).toContainText(inquilinoNombre);
    await page.waitForTimeout(1500);

    // 5. Crear Contrato vinculando la propiedad y el inquilino
    await page.goto('/contratos/nuevo');
    await expect(page.locator('h1')).toHaveText('Nuevo contrato');

    const contratoNumero = `CTR-${Math.floor(10000 + Math.random() * 90000)}`;
    await page.fill('input[name="numero"]', contratoNumero);
    await page.selectOption('select[name="estado"]', 'ACTIVO');
    await page.fill('input[name="fechaInicio"]', '2026-01-01');
    await page.fill('input[name="fechaFin"]', '2026-12-31');
    await page.fill('input[name="montoArriendo"]', '1500');
    await page.fill('input[name="comisionPct"]', '10');
    await page.fill('input[name="deposito"]', '3000');
    
    await page.selectOption('select[name="propiedadId"]', { label: propiedadNombre });
    await page.selectOption('select[name="inquilinoId"]', { label: inquilinoNombre });
    await page.fill('textarea[name="clausulas"]', 'Cláusulas de penalización por retrasos adaptadas por Playwright.');
    
    await page.click('button[type="submit"]');

    // Esperar redirección y dar buffer de 1.5s
    await expect(page).toHaveURL(/.*\/contratos\/.+/);
    await expect(page.locator('.bg-red-50')).not.toBeVisible();
    await expect(page.locator('h1')).toContainText(`Contrato ${contratoNumero}`);
    await page.waitForTimeout(1500);

    // 6. Registrar un Pago para este Contrato activo
    await page.goto('/pagos/nuevo');
    await expect(page.locator('h1')).toHaveText('Nuevo pago');

    // Obtener dinámicamente el value del contrato por coincidencia parcial de texto en las opciones
    const contratoOptionValue = await page.locator(`select[name="contratoId"] option:has-text("${contratoNumero}")`).getAttribute('value');
    await page.selectOption('select[name="contratoId"]', contratoOptionValue!);

    await page.selectOption('select[name="mes"]', '1'); // Enero
    await page.fill('input[name="anio"]', '2026');
    await page.fill('input[name="fechaVencimiento"]', '2026-01-10');
    await page.selectOption('select[name="estado"]', 'PAGADO');
    await page.fill('input[name="fechaPago"]', '2026-01-05');
    await page.fill('input[name="recibo"]', 'REC-2026-E2E');
    await page.fill('textarea[name="notas"]', 'Pago liquidado con éxito mediante automatización.');

    await page.click('button[type="submit"]');

    // Esperar redirección a listado de pagos y confirmar sin alertas rojas
    await expect(page).toHaveURL(/.*\/pagos/);
    await expect(page.locator('.bg-red-50')).not.toBeVisible();

    // Confirmar que el pago figure en la grilla
    await expect(page.locator('table')).toContainText(contratoNumero);
  });
});
