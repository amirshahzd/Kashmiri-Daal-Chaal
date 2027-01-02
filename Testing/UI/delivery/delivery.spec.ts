import { test, expect } from '@playwright/test';

const ORDERS_KEY = 'kdc-orders';
const NOTIFY_KEY = 'kdc-order-notifications';

type DeliveryStatus = 'out_for_delivery' | 'ready' | 'preparing' | 'cooking';

async function seedDeliveryOrder(
  page: import('@playwright/test').Page,
  status: DeliveryStatus
) {
  const orderId = `E2E-DEL-${status.toUpperCase()}-${Date.now()}`;
  const barcode = `KDC${Date.now().toString().slice(-8)}ABCD`;

  await page.addInitScript(
    ({ ordersKey, notifyKey, order, notifications }) => {
      localStorage.setItem(ordersKey, JSON.stringify([order]));
      localStorage.setItem(notifyKey, JSON.stringify(notifications));
    },
    {
      ordersKey: ORDERS_KEY,
      notifyKey: NOTIFY_KEY,
      order: {
        id: orderId,
        status,
        orderType: 'delivery',
        total: 1500,
        payment: 'Cash on delivery',
        paymentStatus: 'cod',
        customerName: 'E2E Delivery Customer',
        customerPhone: '07123456789',
        deliveryAddress: 'Test Street, Lahore',
        deliveryBarcode: barcode,
      },
      notifications: [],
    }
  );

  return { orderId, barcode };
}

test('DEL-E2E-001: driver can confirm an order that is out for delivery', async ({ page }) => {
  const { orderId, barcode } = await seedDeliveryOrder(page, 'out_for_delivery');

  await page.goto(`/driver?c=${barcode}`);
  await page.getByRole('button', { name: 'Look up order' }).click();

  await expect(page.getByText(orderId)).toBeVisible();
  await page.getByRole('button', { name: /Delivered.*food handed over/i }).click();

  await expect(
    page.getByText('Food has been delivered successfully. Status updated online.')
  ).toBeVisible();

  const storedOrder = await page.evaluate(
    ({ ordersKey, orderId }) => {
      const orders = JSON.parse(localStorage.getItem(ordersKey) || '[]');
      return orders.find((order: { id: string }) => order.id === orderId);
    },
    { ordersKey: ORDERS_KEY, orderId }
  );

  expect(storedOrder.status).toBe('delivered');
  expect(storedOrder.deliveredAt).toBeTruthy();
  expect(Number.isNaN(Date.parse(storedOrder.deliveredAt))).toBe(false);
  expect(storedOrder.deliveredBy).toBe('delivery-driver');
  expect(storedOrder.workflowHistory).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        by: 'delivery-driver',
        action: 'Driver confirmed: food delivered successfully',
        status: 'delivered',
      }),
    ])
  );

  const notifications = await page.evaluate(
    (notifyKey) => JSON.parse(localStorage.getItem(notifyKey) || '[]'),
    NOTIFY_KEY
  );

  expect(notifications).toHaveLength(1);
  expect(notifications[0]).toEqual(
    expect.objectContaining({
      orderId,
      title: 'Delivered successfully',
      roles: ['manager', 'admin', 'kitchen'],
    })
  );
});

const rejectedDeliveryCases = [
  { id: 'DEL-E2E-002', status: 'ready' },
  { id: 'DEL-E2E-003', status: 'preparing' },
  { id: 'DEL-E2E-004', status: 'cooking' },
] as const;

for (const { id, status } of rejectedDeliveryCases) {
  test(`${id}: driver cannot confirm delivery while order is ${status}`, async ({ page }) => {
    const { orderId, barcode } = await seedDeliveryOrder(page, status);

    await page.goto(`/driver?c=${barcode}`);
    await page.getByRole('button', { name: 'Look up order' }).click();

    await expect(page.getByText(orderId)).toBeVisible();
    await page.getByRole('button', { name: /Delivered.*food handed over/i }).click();

    await expect(page.locator('p[role="alert"]')).toContainText('cannot be marked delivered yet');

    const storedOrder = await page.evaluate(
      ({ ordersKey, orderId }) => {
        const orders = JSON.parse(localStorage.getItem(ordersKey) || '[]');
        return orders.find((order: { id: string }) => order.id === orderId);
      },
      { ordersKey: ORDERS_KEY, orderId }
    );

    expect(storedOrder.status).toBe(status);
    expect(storedOrder.deliveredAt).toBeUndefined();
    expect(storedOrder.deliveredBy).toBeUndefined();

    const notifications = await page.evaluate(
      (notifyKey) => JSON.parse(localStorage.getItem(notifyKey) || '[]'),
      NOTIFY_KEY
    );

    expect(notifications).toHaveLength(0);
  });
}
