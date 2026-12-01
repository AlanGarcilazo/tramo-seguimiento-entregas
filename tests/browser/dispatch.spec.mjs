import { test, expect } from '@playwright/test';

test('Despacho, incidencia, reintento y seguimiento desde otro navegador', async ({ page, browser }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Mapa de reparto' })).toBeVisible();
  await page.getByRole('button', { name: 'Nuevo envío' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Referencia del pedido').fill('WEB-948');
  await dialog.getByLabel('Destinatario', { exact: true }).fill('Destinataria Ficticia');
  await dialog.getByLabel('Dirección de entrega').fill('Calle Ficticia 284');
  await dialog.getByRole('combobox', { name: 'Barrio' }).selectOption('palermo');
  await dialog.getByRole('button', { name: 'Crear envío' }).click();
  await expect(dialog.getByRole('heading', { name: 'TR-1050' })).toBeVisible();
  const url = await dialog.getByRole('link', { name: 'Ver seguimiento' }).getAttribute('href');
  const guest = await browser.newContext({ baseURL: 'http://127.0.0.1:4320' });
  try {
    const customer = await guest.newPage();
    await customer.goto(url);
    await expect(
      customer.getByRole('heading', { name: 'El comercio preparó tu pedido para el despacho.' }),
    ).toBeVisible();
    await expect(customer.getByText('Calle Ficticia 284')).toHaveCount(0);
    await dialog.getByRole('combobox', { name: 'Repartidor' }).selectOption({ index: 1 });
    await dialog.getByRole('button', { name: 'Asignar', exact: true }).click();
    await dialog.getByRole('button', { name: 'Iniciar reparto' }).click();
    await dialog.getByRole('button', { name: 'Registrar incidencia' }).click();
    await dialog.getByRole('combobox', { name: 'Motivo' }).selectOption('Destinatario ausente');
    await dialog.getByRole('button', { name: 'Guardar incidencia' }).click();
    await expect(dialog.getByText('Con incidencia', { exact: true })).toBeVisible();
    await customer.getByRole('button', { name: 'Actualizar' }).click();
    await expect(customer.getByText('Destinatario ausente')).toBeVisible();
    await dialog.getByRole('combobox', { name: 'Repartidor' }).selectOption({ index: 1 });
    await dialog.getByRole('button', { name: 'Asignar', exact: true }).click();
    await dialog.getByRole('button', { name: 'Iniciar reparto' }).click();
    await dialog.getByRole('button', { name: 'Confirmar entrega' }).click();
    await expect(dialog.getByText('Entregado', { exact: true })).toBeVisible();
    await customer.reload();
    await expect(
      customer.getByRole('heading', { name: 'El repartidor confirmó la entrega.' }),
    ).toBeVisible();
    await expect(customer.getByRole('listitem')).toHaveCount(7);
    await customer.goto('/envios/');
    await customer.getByLabel('Buscar envíos').fill('WEB-948');
    await expect(customer.getByText('No hay envíos que coincidan')).toBeVisible();
  } finally {
    await guest.close();
  }
});

test('Celular, filtros del mapa y alta de un repartidor', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: /Palermo,.* activos/ }).click();
  await expect(page.getByRole('heading', { name: 'Envíos filtrados' })).toBeVisible();
  await page.getByRole('link', { name: 'Ver envíos', exact: true }).click();
  await expect(page.getByLabel('Filtrar por barrio')).toHaveValue('palermo');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.getByRole('link', { name: 'Equipo', exact: true }).click();
  await page.getByRole('button', { name: 'Nuevo repartidor' }).click();
  await page.getByLabel('Nombre del repartidor').fill('Mar Demo');
  await page.getByLabel('Vehículo').selectOption('van');
  await page.getByRole('button', { name: 'Agregar repartidor' }).click();
  const member = page
    .getByRole('article')
    .filter({ has: page.getByRole('heading', { name: 'Mar Demo' }) });
  await expect(member).toBeVisible();
  await member.getByRole('link', { name: 'Ver envíos' }).click();
  await expect(page.getByText('No hay envíos que coincidan')).toBeVisible();
  await page.goto('/seguimiento/?codigo=invalido');
  await expect(page.getByRole('main').getByRole('alert')).toContainText('inválido');
});
