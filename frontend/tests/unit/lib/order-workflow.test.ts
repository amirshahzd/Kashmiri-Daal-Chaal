import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest';

import {
  formatType,
  type OpsOrder,
  normalizeStaffRole,
  tabsAllowedForRole,
  defaultTabForRole,
  isAdminRole,
  canManagerProceed,
  managerProceedToKitchen,
  generateDeliveryBarcode,
  findOrderByBarcode,
  markDeliveredByBarcode,
  kitchenMarkReadyForDelivery,
  ORDERS_KEY,
  NOTIFY_KEY,
  ORDERS_EVENT,
  NOTIFY_EVENT,
} from '@/lib/order-workflow';

describe('formatType', () => {

  it('UT-BDD-001: returns Delivery for a delivery order', () => {
    // Given: An order has type delivery
    const order: OpsOrder = {
      id: 'ORD-001',
      status: 'received',
      total: 100,
      orderType: 'delivery',
    };

    // When: We format the order type
    const result = formatType(order);

    // Then: It should return Delivery
    expect(result).toBe('Delivery');
  });

  it('UT-BDD-002: returns Take away for a takeaway order', () => {
    // Given
    const order: OpsOrder = {
      id: 'ORD-002',
      status: 'received',
      total: 100,
      orderType: 'takeaway',
    };

    // When
    const result = formatType(order);

    // Then
    expect(result).toBe('Take away');
  });

  it('UT-BDD-003: uses type when orderType is missing', () => {
    // Given
    const order: OpsOrder = {
      id: 'ORD-003',
      status: 'received',
      total: 100,
      type: 'delivery',
    };

    // When
    const result = formatType(order);

    // Then
    expect(result).toBe('Delivery');
  });

  it('UT-BDD-004: defaults to Take away when both types are missing', () => {
    // Given
    const order: OpsOrder = {
      id: 'ORD-004',
      status: 'received',
      total: 100,
    };

    // When
    const result = formatType(order);

    // Then
    expect(result).toBe('Take away');
  });

});
it('UT-BDD-005: Replaces underscores with spaces', () => {
    //Given An oder has undeerscores in spaces
    const order: OpsOrder= {
        id: 'ORD-005',
        status: 'received',
        total: 100,
        orderType: 'collection_order',
    };
    // When we formate the order type
    const result = formatType(order);
    // Then underscore should be replace with space
    expect(result).toBe('collection order')
  });
 describe('canManagerProceed', () => {

  it('UT-BDD-006: blocks an order when its type is missing', () => {

    // Given: An order has no orderType or type
    const order: OpsOrder = {
      id: 'ORD-100',
      status: 'received',
      total: 150,
    };

    // When: We check whether the manager can proceed
    const result = canManagerProceed(order);

    // Then: The manager should not be allowed to proceed
    expect(result).toBe(false);
  });

});
it('UT-BDD-007: allows an admin override when order type is missing', () => {
  // Given: an order has no orderType or type
  // And: an administrator has unlocked the managerProceed stage
  const order: OpsOrder = {
    id: 'ORD-101',
    status: 'received',
    total: 150,
    stageLocks: {
      adminUnlocked: 'managerProceed',
    },
  };

  // When: the system checks whether the manager can proceed
  const result = canManagerProceed(order);

  // Then: the admin override should allow progression
  expect(result).toBe(true);
});
it('UT-BDD-008: blocks an order when its order type is empty', () => {
  // Given: an order has an empty orderType
  const order: OpsOrder = {
    id: 'ORD-102',
    status: 'received',
    total: 150,
    orderType: '',
  };

  // When: the system checks whether the manager can proceed
  const result = canManagerProceed(order);

  // Then: progression should be blocked
  expect(result).toBe(false);
});
it('UT-BDD-009: blocks an order when its order type contains only spaces', () => {
  // Given: an order has whitespace-only orderType
  const order: OpsOrder = {
    id: 'ORD-103',
    status: 'received',
    total: 150,
    orderType: '   ',
  };

  // When: the system checks whether the manager can proceed
  const result = canManagerProceed(order);

  // Then: progression should be blocked
  expect(result).toBe(false);
});
it('UT-BDD-010: uses fallback type when orderType contains only spaces', () => {
  // Given: orderType contains spaces but type contains valid information
  const order: OpsOrder = {
    id: 'ORD-104',
    status: 'received',
    total: 150,
    orderType: '   ',
    type: 'delivery',
  };

  // When: the system checks whether the manager can proceed
  const result = canManagerProceed(order);

  // Then: the manager should be allowed to proceed
  expect(result).toBe(true);
});

it('UT-BDD-011: uses fallback type when orderType contains only spaces', () => {
  // Given: orderType contains spaces but type contains valid information
  const order: OpsOrder = {
    id: 'ORD-105',
    status: 'received',
    total: 150,
    orderType: '   ',
    type: 'delivery',
  };

  // When: the system formats the order type
  const result = formatType(order);

  // Then: it should display Delivery
  expect(result).toBe('Delivery');
});

it('UT-BDD-012: uses fallback type when orderType is empty', () => {
  // Given: orderType is empty and type is delivery
  const order: OpsOrder = {
    id: 'ORD-106',
    status: 'received',
    total: 150,
    orderType: '',
    type: 'delivery',
  };

  // When
  const result = formatType(order);

  // Then
  expect(result).toBe('Delivery');
});

it('UT-BDD-013: uses type when orderType is missing', () => {
  // Given: only type is provided
  const order: OpsOrder = {
    id: 'ORD-107',
    status: 'received',
    total: 150,
    type: 'takeaway',
  };

  // When
  const result = formatType(order);

  // Then
  expect(result).toBe('Take away');
});

it('UT-BDD-014: defaults to takeaway when both types contain spaces', () => {
  // Given: both order type fields contain whitespace
  const order: OpsOrder = {
    id: 'ORD-108',
    status: 'received',
    total: 150,
    orderType: '   ',
    type: '   ',
  };

  // When
  const result = formatType(order);

  // Then
  expect(result).toBe('Take away');
});

it('UT-BDD-015: gives orderType priority over type', () => {
  // Given: orderType and type contain different valid values
  const order: OpsOrder = {
    id: 'ORD-109',
    status: 'received',
    total: 150,
    orderType: 'delivery',
    type: 'takeaway',
  };

  // When
  const result = formatType(order);

  // Then
  expect(result).toBe('Delivery');
});

it('UT-BDD-016: replaces all underscores in the order type', () => {
  // Given: an order type containing multiple underscores
  const order: OpsOrder = {
    id: 'ORD-110',
    status: 'received',
    total: 150,
    orderType: 'chicken_rice_kebab',
  };

  // When
  const result = formatType(order);

  // Then
  expect(result).toBe('chicken rice kebab');
});

it('UT-BDD-017: trims leading and trailing spaces before formatting', () => {
  // Given: a valid order type surrounded by spaces
  const order: OpsOrder = {
    id: 'ORD-111',
    status: 'received',
    total: 150,
    orderType: '  delivery  ',
  };

  // When
  const result = formatType(order);

  // Then
  expect(result).toBe('Delivery');
});

describe('normalizeStaffRole', () => {
  it('UT-BDD-018: converts owner to admin', () => {
    // Given: the staff member has the owner role
    const role = 'owner';

    // When: the role is normalized
    const result = normalizeStaffRole(role);

    // Then: the role should become admin
    expect(result).toBe('admin');
  });

  it('UT-BDD-019: keeps admin as admin', () => {
    // Given: the staff member is an admin
    const role = 'admin';

    // When
    const result = normalizeStaffRole(role);

    // Then
    expect(result).toBe('admin');
  });

  it.each(['manager', 'kitchen', 'cashier', 'delivery', 'employee'])(
    'UT-BDD-020–024: preserves the %s role',
    (role) => {
      // Given: a valid non-admin staff role
      // When: the role is normalized
      const result = normalizeStaffRole(role);

      // Then: the original role should be preserved
      expect(result).toBe(role);
    },
  );

  it('UT-BDD-025: does not change uppercase OWNER', () => {
    // Given: the role is uppercase
    const role = 'OWNER';

    // When
    const result = normalizeStaffRole(role);

    // Then: current implementation preserves the input
    expect(result).toBe('OWNER');
  });

  it('UT-BDD-026: does not change uppercase ADMIN', () => {
    // Given
    const role = 'ADMIN';

    // When
    const result = normalizeStaffRole(role);

    // Then
    expect(result).toBe('ADMIN');
  });

  it('UT-BDD-027: preserves an unknown role', () => {
    // Given: an unrecognised role
    const role = 'unknown-role';

    // When
    const result = normalizeStaffRole(role);

    // Then
    expect(result).toBe('unknown-role');
  });

  it('UT-BDD-028: preserves an empty string', () => {
    // Given: an empty role
    const role = '';

    // When
    const result = normalizeStaffRole(role);

    // Then
    expect(result).toBe('');
  });

  it('UT-BDD-029: preserves whitespace-only input', () => {
    // Given: a role containing only spaces
    const role = '   ';

    // When
    const result = normalizeStaffRole(role);

    // Then
    expect(result).toBe('   ');
  });
});

describe('isAdminRole', () => {
  it.each([
    ['UT-BDD-030', 'admin', true],
    ['UT-BDD-031', 'owner', true],
    ['UT-BDD-032', 'manager', false],
    ['UT-BDD-033', 'kitchen', false],
    ['UT-BDD-034', 'cashier', false],
    ['UT-BDD-035', 'delivery', false],
    ['UT-BDD-036', 'employee', false],
    ['UT-BDD-037', 'ADMIN', false],
    ['UT-BDD-038', 'unknown-role', false],
    ['UT-BDD-039', '', false],
  ])('%s: checks whether %s is an admin', (_id, role, expected) => {
    // Given: a staff role
    // When: the system checks whether the role is admin
    const result = isAdminRole(role);

    // Then: it should return the expected result
    expect(result).toBe(expected);
  });
});
describe('tabsAllowedForRole', () => {
  it.each([
    [
      'UT-BDD-040',
      'admin',
      'all',
    ],
    [
      'UT-BDD-041',
      'owner',
      'all',
    ],
    [
      'UT-BDD-042',
      'manager',
      ['manager-station', 'order-delivery', 'orders', 'overview'],
    ],
    [
      'UT-BDD-043',
      'kitchen',
      ['kitchen-station', 'kitchen-updates', 'kds'],
    ],
    [
      'UT-BDD-044',
      'cashier',
      ['orders', 'overview'],
    ],
    [
      'UT-BDD-045',
      'delivery',
      ['manager-station', 'order-delivery', 'orders'],
    ],
    [
      'UT-BDD-046',
      'employee',
      ['overview'],
    ],
    [
      'UT-BDD-047',
      'unknown-role',
      ['overview'],
    ],
    [
      'UT-BDD-048',
      'MANAGER',
      ['overview'],
    ],
    [
      'UT-BDD-049',
      '',
      ['overview'],
    ],
  ])(
    '%s: checks permitted navigation tabs for role %s',
    (_id, role, expected) => {
      // Given: a staff member with a particular role

      // When: the system retrieves the permitted navigation tabs
      const result = tabsAllowedForRole(role);

      // Then: it should return the expected tabs
      expect(result).toEqual(expected);
    },
  );
});

describe('defaultTabForRole', () => {
  it.each([
    ['UT-BDD-050', 'admin', 'overview'],
    ['UT-BDD-051', 'owner', 'overview'],
    ['UT-BDD-052', 'manager', 'manager-station'],
    ['UT-BDD-053', 'kitchen', 'kitchen-station'],
    ['UT-BDD-054', 'cashier', 'overview'],
    ['UT-BDD-055', 'delivery', 'manager-station'],
    ['UT-BDD-056', 'employee', 'overview'],
    ['UT-BDD-057', 'unknown-role', 'overview'],
    ['UT-BDD-058', 'MANAGER', 'overview'],
    ['UT-BDD-059', '', 'overview'],
  ])('%s: returns the default tab for role %s', (_id, role, expected) => {
    // Given: a staff member with a particular role

    // When: the system selects their default navigation tab
    const result = defaultTabForRole(role);

    // Then: the correct default tab should be returned
    expect(result).toBe(expected);
  });
});

describe('Delivery barcode and delivery workflow', () => {
  const createOrder = (
    overrides: Partial<OpsOrder> = {},
  ): OpsOrder => ({
    id: 'ORD-DEL-001',
    status: 'ready',
    total: 150,
    customerName: 'Test Customer',
    deliveryBarcode: 'KDCDEL001ABCD',
    stageLocks: {
      managerProceed: false,
      kitchenReady: false,
      dispatch: false,
      adminUnlocked: 'dispatch',
    },
    workflowHistory: [],
    ...overrides,
  });

  const saveOrders = (...orders: OpsOrder[]) => {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
  };

  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('generateDeliveryBarcode', () => {
    it('UT-BDD-060: generates a barcode with KDC prefix', () => {
      const barcode = generateDeliveryBarcode('ORD-123');

      expect(barcode.startsWith('KDC')).toBe(true);
    });

    it('UT-BDD-061: converts the order ID to uppercase', () => {
      const barcode = generateDeliveryBarcode('ord-123');

     expect(barcode).toMatch(/^KDCORD123/);
      });

    it('UT-BDD-062: removes special characters from the order ID', () => {
      const barcode = generateDeliveryBarcode('ORD-12@#3');

      expect(barcode).toMatch(/^KDCORD123/);
    });

    it('UT-BDD-063: uses only the last eight characters of a long order ID', () => {
      const barcode = generateDeliveryBarcode('ORDER-123456789');

      expect(barcode).toMatch(/^KDC23456789/);
    });

    it('UT-BDD-064: generates a predictable random suffix', () => {
      vi.spyOn(Math, 'random').mockReturnValue(0.123456789);

      const barcode = generateDeliveryBarcode('ORD-123');

      expect(barcode).toBe('KDCORD1234FZZ');
    });
  });

  describe('findOrderByBarcode', () => {
    it('UT-BDD-065: finds an order using its delivery barcode', () => {
      const order = createOrder();
      saveOrders(order);

      expect(findOrderByBarcode('KDCDEL001ABCD')).toEqual(order);
    });

    it('UT-BDD-066: matches a barcode without case sensitivity', () => {
      const order = createOrder();
      saveOrders(order);

      expect(findOrderByBarcode('kdcDel001abcd')).toEqual(order);
    });

    it('UT-BDD-067: ignores whitespace around the scanned barcode', () => {
      const order = createOrder();
      saveOrders(order);

      expect(findOrderByBarcode('  KDCDEL001ABCD  ')).toEqual(order);
    });

    it('UT-BDD-068: finds an order using its ID when no barcode matches', () => {
      const order = createOrder();
      saveOrders(order);

      expect(findOrderByBarcode('ORD-DEL-001')).toEqual(order);
    });

    it('UT-BDD-069: returns null when the barcode does not exist', () => {
      saveOrders(createOrder());

      expect(findOrderByBarcode('UNKNOWN123')).toBeNull();
    });

    it('UT-BDD-070: returns null for an empty barcode', () => {
      saveOrders(createOrder());

      expect(findOrderByBarcode('   ')).toBeNull();
    });

    it('UT-BDD-071: returns null when the order store contains invalid JSON', () => {
      localStorage.setItem(ORDERS_KEY, '{invalid json');

      expect(findOrderByBarcode('KDCDEL001ABCD')).toBeNull();
    });
  });

  describe('markDeliveredByBarcode', () => {
    it('UT-BDD-072: rejects a barcode that does not match an order', () => {
      saveOrders(createOrder());

      const result = markDeliveredByBarcode('UNKNOWN123');

      expect(result.ok).toBe(false);
      expect(result.message).toContain('No order found');
    });

    it('UT-BDD-073: returns success when an order is already delivered', () => {
      const order = createOrder({ status: 'delivered' });
      saveOrders(order);

      const result = markDeliveredByBarcode(order.deliveryBarcode!);

      expect(result.ok).toBe(true);
      expect(result.message).toContain('already marked delivered');
    });

    it('UT-BDD-074: does not create another notification for an already delivered order', () => {
      const order = createOrder({ status: 'delivered' });
      saveOrders(order);

      markDeliveredByBarcode(order.deliveryBarcode!);

      expect(localStorage.getItem(NOTIFY_KEY)).toBeNull();
    });

    it.each([
      ['UT-BDD-075', 'received'],
      ['UT-BDD-076', 'accepted'],
      ['UT-BDD-077', 'cancelled'],
      ['UT-BDD-078', 'pending'],
    ])('%s: rejects delivery when the order status is %s', (_id, status) => {
      const order = createOrder({ status });
      saveOrders(order);

      const result = markDeliveredByBarcode(order.deliveryBarcode!);

      expect(result.ok).toBe(false);
      expect(result.message).toContain('cannot be marked delivered');
      expect(result.order?.status).toBe(status);
    });

    it('UT-BDD-080: successfully marks an out-for-delivery order as delivered', () => {
      const order = createOrder({ status: 'out_for_delivery' });
      saveOrders(order);

      const result = markDeliveredByBarcode(order.deliveryBarcode!);

      expect(result.ok).toBe(true);
      expect(result.message).toContain('delivered successfully');
      expect(result.order?.status).toBe('delivered');
    });

    it.each([
      ['UT-BDD-079', 'ready'],
      ['UT-BDD-081', 'preparing'],
      ['UT-BDD-082', 'cooking'],
    ])('%s: rejects barcode delivery when the order is %s', (_id, status) => {
      const order = createOrder({ status });
      saveOrders(order);

      const result = markDeliveredByBarcode(order.deliveryBarcode!, 'driver-007');

      expect(result.ok).toBe(false);
      expect(result.message).toContain('cannot be marked delivered');
      expect(result.order?.status).toBe(status);
      expect(result.order?.deliveredAt).toBeUndefined();
      expect(result.order?.deliveredBy).toBeUndefined();
      expect(localStorage.getItem(NOTIFY_KEY)).toBeNull();

      const savedOrders = JSON.parse(
        localStorage.getItem(ORDERS_KEY)!,
      ) as OpsOrder[];

      expect(savedOrders[0].status).toBe(status);
      expect(savedOrders[0].deliveredAt).toBeUndefined();
      expect(savedOrders[0].deliveredBy).toBeUndefined();
    });

    it('UT-BDD-083: records the driver who confirmed delivery', () => {
      const order = createOrder({ status: 'out_for_delivery' });
      saveOrders(order);

      const result = markDeliveredByBarcode(
        order.deliveryBarcode!,
        'driver-007',
      );

      expect(result.order?.deliveredBy).toBe('driver-007');
    });

    it('UT-BDD-084: records a valid delivery timestamp', () => {
      const order = createOrder({ status: 'out_for_delivery' });
      saveOrders(order);

      const result = markDeliveredByBarcode(order.deliveryBarcode!);

      expect(result.order?.deliveredAt).toBeTruthy();
      expect(Number.isNaN(Date.parse(result.order!.deliveredAt!))).toBe(false);
    });

    it('UT-BDD-085: locks all workflow stages after delivery', () => {
      const order = createOrder({ status: 'out_for_delivery' });
      saveOrders(order);

      const result = markDeliveredByBarcode(order.deliveryBarcode!);

      expect(result.order?.stageLocks).toMatchObject({
        managerProceed: true,
        kitchenReady: true,
        dispatch: true,
      });
    });

    it('UT-BDD-086: clears the admin unlock after delivery', () => {
      const order = createOrder({ status: 'out_for_delivery' });
      saveOrders(order);

      const result = markDeliveredByBarcode(order.deliveryBarcode!);

      expect(result.order?.stageLocks?.adminUnlocked).toBeUndefined();
    });

    it('UT-BDD-087: records the delivery action in workflow history', () => {
      const order = createOrder({ status: 'out_for_delivery' });
      saveOrders(order);

      const result = markDeliveredByBarcode(
        order.deliveryBarcode!,
        'driver-007',
      );

      expect(result.order?.workflowHistory).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            by: 'driver-007',
            action: 'Driver confirmed: food delivered successfully',
            status: 'delivered',
          }),
        ]),
      );
    });

    it('UT-BDD-088: saves the updated order in localStorage', () => {
      const order = createOrder({ status: 'out_for_delivery' });
      saveOrders(order);

      markDeliveredByBarcode(order.deliveryBarcode!);

      const savedOrders = JSON.parse(
        localStorage.getItem(ORDERS_KEY)!,
      ) as OpsOrder[];

      expect(savedOrders[0].status).toBe('delivered');
    });

    it('UT-BDD-089: creates a notification for manager, admin and kitchen', () => {
      const order = createOrder({ status: 'out_for_delivery' });
      saveOrders(order);

      markDeliveredByBarcode(order.deliveryBarcode!);

      const notifications = JSON.parse(
        localStorage.getItem(NOTIFY_KEY)!,
      );

      expect(notifications).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            orderId: order.id,
            title: 'Delivered successfully',
            roles: ['manager', 'admin', 'kitchen'],
          }),
        ]),
      );
    });

    it('UT-BDD-090: includes the order and barcode information in the notification', () => {
      // Given: An order is out for delivery
      const order = createOrder({ status: 'out_for_delivery' });
      saveOrders(order);

      // When: The driver confirms delivery
      markDeliveredByBarcode(order.deliveryBarcode!, 'driver-007');

      // Then: The notification identifies the customer, order and barcode
      const notifications = JSON.parse(
        localStorage.getItem(NOTIFY_KEY)!,
      );

      expect(notifications[0].body).toContain(order.customerName);
      expect(notifications[0].body).toContain(order.id);
      expect(notifications[0].body).toContain(order.deliveryBarcode);
      expect(notifications[0].body).toContain('marked delivered by driver');
    });

    it('UT-BDD-091: updates the last-order record when it matches the delivered order', () => {
      const order = createOrder({ status: 'out_for_delivery' });

      saveOrders(order);
      localStorage.setItem('kdc-last-order', JSON.stringify(order));

      markDeliveredByBarcode(order.deliveryBarcode!);

      const lastOrder = JSON.parse(
        localStorage.getItem('kdc-last-order')!,
      ) as OpsOrder;

      expect(lastOrder.status).toBe('delivered');
    });
  });
});

describe('Manager proceeds order to kitchen', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const createManagerOrder = (
    overrides: Partial<OpsOrder> = {},
  ): OpsOrder => ({
    id: 'ORD-MGR-001',
    status: 'received',
    orderType: 'delivery',
    total: 150,
    customerName: 'Test Customer',
    stageLocks: {},
    workflowHistory: [],
    ...overrides,
  });

  const saveManagerOrders = (...orders: OpsOrder[]) => {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
  };

  beforeEach(() => {
    localStorage.clear();
  });

  it('MGR-001: progresses a received order to preparing', () => {
    const order = createManagerOrder();
    saveManagerOrders(order);

    const result = managerProceedToKitchen(order.id, 'Test Manager');

    expect(result).toEqual({
      ok: true,
      message:
        'Status updated: proceeded for preparation. Kitchen has been notified.',
    });

    const savedOrders = JSON.parse(
      localStorage.getItem(ORDERS_KEY)!,
    ) as OpsOrder[];

    expect(savedOrders[0].status).toBe('preparing');
  });

  it('MGR-002: progresses an accepted order to preparing', () => {
    const order = createManagerOrder({ status: 'accepted' });
    saveManagerOrders(order);

    const result = managerProceedToKitchen(order.id, 'Test Manager');

    expect(result.ok).toBe(true);

    const savedOrders = JSON.parse(
      localStorage.getItem(ORDERS_KEY)!,
    ) as OpsOrder[];

    expect(savedOrders[0].status).toBe('preparing');
  });

  it('MGR-003: locks manager progression and preserves other stage locks', () => {
    const order = createManagerOrder({
      stageLocks: {
        managerProceed: false,
        kitchenReady: true,
        dispatch: true,
      },
    });
    saveManagerOrders(order);

    const result = managerProceedToKitchen(order.id, 'Test Manager');

    expect(result.ok).toBe(true);

    const savedOrders = JSON.parse(
      localStorage.getItem(ORDERS_KEY)!,
    ) as OpsOrder[];

    expect(savedOrders[0].stageLocks).toEqual({
      managerProceed: true,
      kitchenReady: true,
      dispatch: true,
    });
    expect(savedOrders[0].stageLocks).not.toHaveProperty('adminUnlocked');
  });

  it('MGR-004: clears an existing admin unlock after successful progression', () => {
    const order = createManagerOrder({
      stageLocks: {
        managerProceed: true,
        adminUnlocked: 'managerProceed',
      },
    });
    saveManagerOrders(order);

    const result = managerProceedToKitchen(order.id, 'Test Manager');

    expect(result.ok).toBe(true);

    const savedOrders = JSON.parse(
      localStorage.getItem(ORDERS_KEY)!,
    ) as OpsOrder[];

    expect(savedOrders[0].stageLocks?.managerProceed).toBe(true);
    expect(savedOrders[0].stageLocks?.adminUnlocked).toBeUndefined();
  });

  it('MGR-005: preserves existing workflow history and appends a new entry', () => {
    const previousHistory = [
      {
        at: '2026-12-20T10:00:00.000Z',
        by: 'Test Employee',
        action: 'Order received',
        status: 'received',
      },
    ];

    const order = createManagerOrder({
      workflowHistory: previousHistory,
    });
    saveManagerOrders(order);

    managerProceedToKitchen(order.id, 'Test Manager');

    const savedOrders = JSON.parse(
      localStorage.getItem(ORDERS_KEY)!,
    ) as OpsOrder[];

    expect(savedOrders[0].workflowHistory).toHaveLength(2);
    expect(savedOrders[0].workflowHistory?.[0]).toEqual(
      previousHistory[0],
    );
    expect(savedOrders[0].workflowHistory?.[1]).toMatchObject({
      by: 'Test Manager',
      action: 'Proceeded for preparation — sent to kitchen',
      status: 'preparing',
    });
    expect(
      Number.isNaN(
        Date.parse(savedOrders[0].workflowHistory![1].at),
      ),
    ).toBe(false);
  });

  it('MGR-006: creates workflow history when it is missing', () => {
    const order = createManagerOrder({
      workflowHistory: undefined,
    });
    saveManagerOrders(order);

    managerProceedToKitchen(order.id, 'Test Manager');

    const savedOrders = JSON.parse(
      localStorage.getItem(ORDERS_KEY)!,
    ) as OpsOrder[];

    expect(savedOrders[0].workflowHistory).toHaveLength(1);
    expect(savedOrders[0].workflowHistory?.[0]).toMatchObject({
      by: 'Test Manager',
      action: 'Proceeded for preparation — sent to kitchen',
      status: 'preparing',
    });
  });

  it('MGR-007: retains only the latest 40 workflow history entries', () => {
    const previousHistory = Array.from({ length: 40 }, (_, index) => ({
      at: `2026-12-20T10:${String(index).padStart(2, '0')}:00.000Z`,
      by: `Employee ${index + 1}`,
      action: `Previous action ${index + 1}`,
      status: 'received',
    }));

    const order = createManagerOrder({
      workflowHistory: previousHistory,
    });
    saveManagerOrders(order);

    managerProceedToKitchen(order.id, 'Test Manager');

    const savedOrders = JSON.parse(
      localStorage.getItem(ORDERS_KEY)!,
    ) as OpsOrder[];

    const history = savedOrders[0].workflowHistory!;

    expect(history).toHaveLength(40);
    expect(history[0].action).toBe('Previous action 2');
    expect(history[39]).toMatchObject({
      by: 'Test Manager',
      action: 'Proceeded for preparation — sent to kitchen',
      status: 'preparing',
    });
  });

  it('MGR-008: preserves unrelated order information during progression', () => {
    const order = createManagerOrder({
      paymentStatus: 'paid',
      payment: 'Card',
      customerPhone: '07123456789',
      customerEmail: 'customer@example.com',
      deliveryAddress: '10 Test Street',
      specialInstructions: 'No onions',
      items: [
        {
          name: 'Daal Chawal',
          quantity: 2,
          unitPrice: 75,
          lineTotal: 150,
          specialInstructions: 'Extra spicy',
        },
      ],
    });
    saveManagerOrders(order);

    managerProceedToKitchen(order.id, 'Test Manager');

    const savedOrders = JSON.parse(
      localStorage.getItem(ORDERS_KEY)!,
    ) as OpsOrder[];

    expect(savedOrders[0]).toMatchObject({
      id: order.id,
      status: 'preparing',
      paymentStatus: 'paid',
      payment: 'Card',
      customerName: 'Test Customer',
      customerPhone: '07123456789',
      customerEmail: 'customer@example.com',
      deliveryAddress: '10 Test Street',
      specialInstructions: 'No onions',
      items: order.items,
    });
  });

  it('MGR-009: rejects an order that does not exist', () => {
    const result = managerProceedToKitchen(
      'ORD-MISSING-001',
      'Test Manager',
    );

    expect(result).toEqual({
      ok: false,
      message: 'Order not found.',
    });

    expect(localStorage.getItem(ORDERS_KEY)).toBeNull();
    expect(localStorage.getItem(NOTIFY_KEY)).toBeNull();
  });

  it('MGR-010: rejects an order with an unsupported status', () => {
    const order = createManagerOrder({ status: 'cancelled' });
    saveManagerOrders(order);

    const result = managerProceedToKitchen(order.id, 'Test Manager');

    expect(result).toEqual({
      ok: false,
      message: 'Order is not waiting for manager verification.',
    });

    const savedOrders = JSON.parse(
      localStorage.getItem(ORDERS_KEY)!,
    ) as OpsOrder[];

    expect(savedOrders[0]).toEqual(order);
    expect(localStorage.getItem(NOTIFY_KEY)).toBeNull();
  });

  it('MGR-011: rejects an order without a valid order type', () => {
    const order = createManagerOrder({
      orderType: ' ',
      type: undefined,
    });
    saveManagerOrders(order);

    const result = managerProceedToKitchen(order.id, 'Test Manager');

    expect(result).toEqual({
      ok: false,
      message: 'Order is not waiting for manager verification.',
    });

    const savedOrders = JSON.parse(
      localStorage.getItem(ORDERS_KEY)!,
    ) as OpsOrder[];

    expect(savedOrders[0]).toEqual(order);
  });

  it('MGR-012: rejects an order when manager progression is locked', () => {
    const order = createManagerOrder({
      stageLocks: {
        managerProceed: true,
      },
    });
    saveManagerOrders(order);

    const result = managerProceedToKitchen(order.id, 'Test Manager');

    expect(result).toEqual({
      ok: false,
      message:
        'This stage is locked. Only an admin can unlock it to update again.',
    });

    const savedOrders = JSON.parse(
      localStorage.getItem(ORDERS_KEY)!,
    ) as OpsOrder[];

    expect(savedOrders[0]).toEqual(order);
    expect(localStorage.getItem(NOTIFY_KEY)).toBeNull();
  });

  it('MGR-013: rejects manager progression when only another stage is unlocked', () => {
    const order = createManagerOrder({
      stageLocks: {
        managerProceed: true,
        adminUnlocked: 'dispatch',
      },
    });
    saveManagerOrders(order);

    const result = managerProceedToKitchen(order.id, 'Test Manager');

    expect(result).toEqual({
      ok: false,
      message:
        'This stage is locked. Only an admin can unlock it to update again.',
    });

    const savedOrders = JSON.parse(
      localStorage.getItem(ORDERS_KEY)!,
    ) as OpsOrder[];

    expect(savedOrders[0]).toEqual(order);
  });

  it('MGR-014: rejects an order that is already preparing', () => {
    const order = createManagerOrder({ status: 'preparing' });
    saveManagerOrders(order);

    const result = managerProceedToKitchen(order.id, 'Test Manager');

    expect(result).toEqual({
      ok: false,
      message: 'Order is not waiting for manager verification.',
    });

    const savedOrders = JSON.parse(
      localStorage.getItem(ORDERS_KEY)!,
    ) as OpsOrder[];

    expect(savedOrders[0]).toEqual(order);
    expect(localStorage.getItem(NOTIFY_KEY)).toBeNull();
  });

  it('MGR-015: persists the updated order in localStorage', () => {
    const order = createManagerOrder();
    saveManagerOrders(order);

    managerProceedToKitchen(order.id, 'Test Manager');

    const savedOrders = JSON.parse(
      localStorage.getItem(ORDERS_KEY)!,
    ) as OpsOrder[];

    expect(savedOrders).toHaveLength(1);
    expect(savedOrders[0].status).toBe('preparing');
  });

  it('MGR-016: updates only the target order when multiple orders exist', () => {
    const targetOrder = createManagerOrder();
    const otherOrder = createManagerOrder({
      id: 'ORD-MGR-002',
      status: 'accepted',
      customerName: 'Other Customer',
    });

    saveManagerOrders(targetOrder, otherOrder);

    managerProceedToKitchen(targetOrder.id, 'Test Manager');

    const savedOrders = JSON.parse(
      localStorage.getItem(ORDERS_KEY)!,
    ) as OpsOrder[];

    expect(savedOrders).toHaveLength(2);
    expect(savedOrders[0].status).toBe('preparing');
    expect(savedOrders[1]).toEqual(otherOrder);
  });

  it('MGR-017: updates the matching last-order record', () => {
    const order = createManagerOrder();

    saveManagerOrders(order);
    localStorage.setItem('kdc-last-order', JSON.stringify(order));

    managerProceedToKitchen(order.id, 'Test Manager');

    const lastOrder = JSON.parse(
      localStorage.getItem('kdc-last-order')!,
    ) as OpsOrder;

    expect(lastOrder.status).toBe('preparing');
    expect(lastOrder.stageLocks?.managerProceed).toBe(true);
  });

  it('MGR-018: recovers an order from last-order storage when absent from the main list', () => {
    const order = createManagerOrder();

    localStorage.setItem('kdc-last-order', JSON.stringify(order));

    const result = managerProceedToKitchen(order.id, 'Test Manager');

    expect(result.ok).toBe(true);

    const savedOrders = JSON.parse(
      localStorage.getItem(ORDERS_KEY)!,
    ) as OpsOrder[];

    expect(savedOrders).toHaveLength(1);
    expect(savedOrders[0].id).toBe(order.id);
    expect(savedOrders[0].status).toBe('preparing');

    const lastOrder = JSON.parse(
      localStorage.getItem('kdc-last-order')!,
    ) as OpsOrder;

    expect(lastOrder.status).toBe('preparing');
  });

  it('MGR-019: propagates a main order storage write failure', () => {
    const order = createManagerOrder();
    saveManagerOrders(order);

    const originalSetItem = Storage.prototype.setItem;

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(
      (key: string, value: string) => {
        if (key === ORDERS_KEY) {
          throw new Error('Storage write failed');
        }

        originalSetItem.call(localStorage, key, value);
      },
    );
    expect(() =>
      managerProceedToKitchen(order.id, 'Test Manager'),
    ).toThrow('Storage write failed');

    const savedOrders = JSON.parse(
      localStorage.getItem(ORDERS_KEY)!,
    ) as OpsOrder[];

    expect(savedOrders).toEqual([order]);

    expect(localStorage.getItem(NOTIFY_KEY)).toBeNull();
  });

  it('MGR-020: creates a notification after successful progression', () => {
    const order = createManagerOrder();
    saveManagerOrders(order);

    const result = managerProceedToKitchen(order.id, 'Test Manager');

    expect(result.ok).toBe(true);

    const notifications = JSON.parse(
      localStorage.getItem(NOTIFY_KEY)!,
    );

    expect(notifications).toHaveLength(1);
    expect(notifications[0].orderId).toBe(order.id);
  });

  it('MGR-021: sends the notification to kitchen and admin only', () => {
    const order = createManagerOrder();
    saveManagerOrders(order);

    managerProceedToKitchen(order.id, 'Test Manager');

    const notifications = JSON.parse(
      localStorage.getItem(NOTIFY_KEY)!,
    );

    expect(notifications[0].roles).toEqual(['kitchen', 'admin']);
  });

  it('MGR-022: includes the correct notification title and body', () => {
    const order = createManagerOrder();
    saveManagerOrders(order);

    managerProceedToKitchen(order.id, 'Test Manager');

    const notifications = JSON.parse(
      localStorage.getItem(NOTIFY_KEY)!,
    );

    expect(notifications[0]).toMatchObject({
      orderId: order.id,
      title: 'Order received in kitchen',
      body: `${order.customerName} · ${order.id} — manager pressed Proceed to kitchen. Status: proceeded for preparation.`,
      roles: ['kitchen', 'admin'],
    });
  });

  it('MGR-023: uses Customer when the customer name is missing', () => {
    const order = createManagerOrder({
      customerName: undefined,
    });
    saveManagerOrders(order);

    managerProceedToKitchen(order.id, 'Test Manager');

    const notifications = JSON.parse(
      localStorage.getItem(NOTIFY_KEY)!,
    );

    expect(notifications[0].body).toContain(
      `Customer · ${order.id}`,
    );
  });

  it('MGR-024: does not create a notification when progression is rejected', () => {
    const order = createManagerOrder({
      status: 'cancelled',
    });
    saveManagerOrders(order);

    const result = managerProceedToKitchen(order.id, 'Test Manager');

    expect(result.ok).toBe(false);
    expect(localStorage.getItem(NOTIFY_KEY)).toBeNull();
  });

  it('MGR-025: identifies the partial update when notification storage fails', () => {
    const order = createManagerOrder();
    saveManagerOrders(order);

    const originalSetItem = Storage.prototype.setItem;

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(
      (key: string, value: string) => {
        if (key === NOTIFY_KEY) {
          throw new Error('Notification storage failed');
        }

        originalSetItem.call(localStorage, key, value);
      },
    );

    expect(() =>
      managerProceedToKitchen(order.id, 'Test Manager'),
    ).toThrow('Notification storage failed');

    // The order update occurs before notification persistence.
    const savedOrders = JSON.parse(
      localStorage.getItem(ORDERS_KEY)!,
    ) as OpsOrder[];

    expect(savedOrders[0].status).toBe('preparing');
    expect(localStorage.getItem(NOTIFY_KEY)).toBeNull();
  });
  it('MGR-026: dispatches the orders-change event after successful progression', () => {
    const order = createManagerOrder();
    saveManagerOrders(order);

    const dispatchSpy = vi.spyOn(window, 'dispatchEvent');

    const result = managerProceedToKitchen(order.id, 'Test Manager');

    expect(result.ok).toBe(true);
    expect(
      dispatchSpy.mock.calls.filter(([event]) => event.type === ORDERS_EVENT),
    ).toHaveLength(1);
  });

  it('MGR-027: dispatches the storage event after successful progression', () => {
    const order = createManagerOrder();
    saveManagerOrders(order);

    const dispatchSpy = vi.spyOn(window, 'dispatchEvent');

    const result = managerProceedToKitchen(order.id, 'Test Manager');

    expect(result.ok).toBe(true);
    expect(
      dispatchSpy.mock.calls.filter(([event]) => event.type === 'storage'),
    ).toHaveLength(1);
  });

  it('MGR-028: dispatches the notification-change event after successful progression', () => {
    const order = createManagerOrder();
    saveManagerOrders(order);

    const dispatchSpy = vi.spyOn(window, 'dispatchEvent');

    const result = managerProceedToKitchen(order.id, 'Test Manager');

    expect(result.ok).toBe(true);
    expect(
      dispatchSpy.mock.calls.filter(([event]) => event.type === NOTIFY_EVENT),
    ).toHaveLength(1);
  });

  it('MGR-029: does not dispatch workflow events when progression is rejected', () => {
    const order = createManagerOrder({
      status: 'cancelled',
    });
    saveManagerOrders(order);

    const dispatchSpy = vi.spyOn(window, 'dispatchEvent');

    const result = managerProceedToKitchen(order.id, 'Test Manager');

    expect(result.ok).toBe(false);
    expect(dispatchSpy).not.toHaveBeenCalled();
    expect(localStorage.getItem(NOTIFY_KEY)).toBeNull();
  });
});

describe('Kitchen marks order ready for delivery', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const createKitchenOrder = (
    overrides: Partial<OpsOrder> = {},
  ): OpsOrder => ({
    id: 'ORD-KITCHEN-001',
    status: 'preparing',
    orderType: 'delivery',
    total: 150,
    customerName: 'Test Customer',
    stageLocks: {},
    workflowHistory: [],
    ...overrides,
  });

  const saveKitchenOrders = (...orders: OpsOrder[]) => {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
  };

  const readSavedKitchenOrders = (): OpsOrder[] =>
    JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]') as OpsOrder[];

  const readSavedKitchenNotifications = () =>
    JSON.parse(localStorage.getItem(NOTIFY_KEY) || '[]') as Array<{
      orderId: string;
      title: string;
      body: string;
      roles: string[];
    }>;

  beforeEach(() => {
    localStorage.clear();
  });

  // Eligibility and successful progression

  it('KITCHEN-001: allows a preparing order to progress', () => {
    const order = createKitchenOrder();
    saveKitchenOrders(order);

    expect(kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff').ok).toBe(true);
  });

  it('KITCHEN-002: allows a cooking order to progress', () => {
    const order = createKitchenOrder({ status: 'cooking' });
    saveKitchenOrders(order);

    expect(kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff').ok).toBe(true);
  });

  it('KITCHEN-003: allows an accepted order to progress', () => {
    const order = createKitchenOrder({ status: 'accepted' });
    saveKitchenOrders(order);

    expect(kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff').ok).toBe(true);
  });

  it('KITCHEN-004: rejects an order that does not exist', () => {
    saveKitchenOrders();

    const result = kitchenMarkReadyForDelivery('MISSING-ORDER', 'Kitchen Staff');

    expect(result).toEqual({
      ok: false,
      message: 'Order not found.',
    });
    expect(localStorage.getItem(NOTIFY_KEY)).toBeNull();
  });

  it('KITCHEN-005: rejects an order in received status', () => {
    const order = createKitchenOrder({ status: 'received' });
    saveKitchenOrders(order);

    expect(kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff').ok).toBe(false);
  });

  it('KITCHEN-006: rejects a cancelled order', () => {
    const order = createKitchenOrder({ status: 'cancelled' });
    saveKitchenOrders(order);

    expect(kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff').ok).toBe(false);
  });

  it('KITCHEN-007: rejects a delivered order', () => {
    const order = createKitchenOrder({ status: 'delivered' });
    saveKitchenOrders(order);

    expect(kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff').ok).toBe(false);
  });

  it('KITCHEN-008: rejects an order already out for delivery', () => {
    const order = createKitchenOrder({ status: 'out_for_delivery' });
    saveKitchenOrders(order);

    expect(kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff').ok).toBe(false);
  });

  it('KITCHEN-009: rejects an order when the kitchen-ready stage is locked', () => {
    const order = createKitchenOrder({
      stageLocks: { kitchenReady: true },
    });
    saveKitchenOrders(order);

    expect(kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff').ok).toBe(false);
  });

  it('KITCHEN-010: rejects an order when a different stage is unlocked', () => {
    const order = createKitchenOrder({
      stageLocks: {
        kitchenReady: true,
        adminUnlocked: 'managerProceed',
      },
    });
    saveKitchenOrders(order);

    expect(kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff').ok).toBe(false);
  });

  // Admin override behaviour

  it('KITCHEN-011: allows progression with a matching kitchen-ready admin unlock', () => {
    const order = createKitchenOrder({
      stageLocks: {
        kitchenReady: true,
        adminUnlocked: 'kitchenReady',
      },
    });
    saveKitchenOrders(order);

    expect(kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff').ok).toBe(true);
  });

  it('KITCHEN-012: allows progression with a general admin unlock', () => {
    const order = createKitchenOrder({
      stageLocks: {
        kitchenReady: true,
        adminUnlocked: true,
      },
    });
    saveKitchenOrders(order);

    expect(kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff').ok).toBe(true);
  });

  it('KITCHEN-013: allows a ready order to be processed again after admin unlock', () => {
    const order = createKitchenOrder({
      status: 'ready',
      stageLocks: {
        kitchenReady: true,
        adminUnlocked: 'kitchenReady',
      },
    });
    saveKitchenOrders(order);

    expect(kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff').ok).toBe(true);
  });

  it('KITCHEN-014: clears the admin unlock after successful progression', () => {
    const order = createKitchenOrder({
      stageLocks: { adminUnlocked: 'kitchenReady' },
    });
    saveKitchenOrders(order);

    kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff');

    expect(readSavedKitchenOrders()[0].stageLocks?.adminUnlocked).toBeUndefined();
  });

  it('KITCHEN-015: preserves unrelated stage locks', () => {
    const order = createKitchenOrder({
      stageLocks: {
        managerProceed: true,
        adminUnlocked: 'kitchenReady',
      },
    });
    saveKitchenOrders(order);

    kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff');

    expect(readSavedKitchenOrders()[0].stageLocks).toEqual({
      managerProceed: true,
      kitchenReady: true,
      adminUnlocked: undefined,
    });
  });

  // Order update and barcode

  it('KITCHEN-016: changes the order status to ready', () => {
    const order = createKitchenOrder();
    saveKitchenOrders(order);

    kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff');

    expect(readSavedKitchenOrders()[0].status).toBe('ready');
  });

  it('KITCHEN-017: generates a barcode when the order has none', () => {
    const order = createKitchenOrder();
    saveKitchenOrders(order);

    kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff');

    expect(readSavedKitchenOrders()[0].deliveryBarcode).toMatch(
      /^KDC[A-Z0-9]+$/,
    );
  });

  it('KITCHEN-018: preserves an existing delivery barcode', () => {
    const order = createKitchenOrder({
      deliveryBarcode: 'KDCEXISTING123',
    });
    saveKitchenOrders(order);

    kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff');

    expect(readSavedKitchenOrders()[0].deliveryBarcode).toBe('KDCEXISTING123');
  });

  it('KITCHEN-019: preserves unrelated order properties', () => {
    const order = createKitchenOrder({
      customerPhone: '07123456789',
      deliveryAddress: 'Test Address',
      specialInstructions: 'No onions',
      total: 275,
    });
    saveKitchenOrders(order);

    kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff');

    const saved = readSavedKitchenOrders()[0];

    expect(saved.customerPhone).toBe('07123456789');
    expect(saved.deliveryAddress).toBe('Test Address');
    expect(saved.specialInstructions).toBe('No onions');
    expect(saved.total).toBe(275);
  });

  it('KITCHEN-020: updates only the target order when multiple orders exist', () => {
    const target = createKitchenOrder();
    const other = createKitchenOrder({
      id: 'ORD-KITCHEN-002',
      status: 'preparing',
    });
    saveKitchenOrders(target, other);

    kitchenMarkReadyForDelivery(target.id, 'Kitchen Staff');

    const saved = readSavedKitchenOrders();

    expect(saved.find((order) => order.id === target.id)?.status).toBe('ready');
    expect(saved.find((order) => order.id === other.id)?.status).toBe('preparing');
  });

  it('KITCHEN-021: appends workflow history with the actor and ready status', () => {
    const order = createKitchenOrder();
    saveKitchenOrders(order);

    kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff');

    const history = readSavedKitchenOrders()[0].workflowHistory!;

    expect(history).toHaveLength(1);
    expect(history[0].by).toBe('Kitchen Staff');
    expect(history[0].status).toBe('ready');
    expect(history[0].action).toContain('Kitchen finished');
    expect(Number.isNaN(Date.parse(history[0].at))).toBe(false);
  });

  it('KITCHEN-022: preserves existing workflow history', () => {
    const previousHistory = [
      {
        at: '2026-01-01T10:00:00.000Z',
        by: 'Manager',
        action: 'Order accepted',
        status: 'preparing',
      },
    ];

    const order = createKitchenOrder({
      workflowHistory: previousHistory,
    });
    saveKitchenOrders(order);

    kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff');

    const history = readSavedKitchenOrders()[0].workflowHistory!;

    expect(history).toHaveLength(2);
    expect(history[0]).toEqual(previousHistory[0]);
    expect(history[1].by).toBe('Kitchen Staff');
  });

  it('KITCHEN-023: creates workflow history when no previous history exists', () => {
    const order = createKitchenOrder({
      workflowHistory: undefined,
    });
    saveKitchenOrders(order);

    kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff');

    expect(readSavedKitchenOrders()[0].workflowHistory).toHaveLength(1);
  });

  // Notifications

  it('KITCHEN-024: creates a notification for manager, admin and delivery', () => {
    const order = createKitchenOrder();
    saveKitchenOrders(order);

    kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff');

    const notification = readSavedKitchenNotifications()[0];

    expect(notification.title).toBe('Food is ready to deliver');
    expect(notification.roles).toEqual(['manager', 'admin', 'delivery']);
  });

  it('KITCHEN-025: includes the collection message for takeaway orders', () => {
    const order = createKitchenOrder({ orderType: 'takeaway' });
    saveKitchenOrders(order);

    kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff');

    expect(readSavedKitchenNotifications()[0].body).toContain(
      'Customer will collect as take away.',
    );
  });

  it('KITCHEN-026: uses Customer when the customer name is missing', () => {
    const order = createKitchenOrder({ customerName: undefined });
    saveKitchenOrders(order);

    kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff');

    expect(readSavedKitchenNotifications()[0].body).toContain('Customer ·');
  });

  it('KITCHEN-027: includes the order ID and barcode in the notification body', () => {
    const order = createKitchenOrder({
      deliveryBarcode: 'KDC-TEST-123',
    });
    saveKitchenOrders(order);

    kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff');

    const body = readSavedKitchenNotifications()[0].body;

    expect(body).toContain(order.id);
    expect(body).toContain('KDC-TEST-123');
  });

  it('KITCHEN-028: does not create a notification when progression is rejected', () => {
    const order = createKitchenOrder({ status: 'cancelled' });
    saveKitchenOrders(order);

    const result = kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff');

    expect(result.ok).toBe(false);
    expect(localStorage.getItem(NOTIFY_KEY)).toBeNull();
  });

  // Persistence, events and failures

  it('KITCHEN-029: persists the updated order in local storage', () => {
    const order = createKitchenOrder();
    saveKitchenOrders(order);

    kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff');

    expect(readSavedKitchenOrders()[0].status).toBe('ready');
  });

  it('KITCHEN-030: dispatches orders-change and storage events after success', () => {
    const order = createKitchenOrder();
    saveKitchenOrders(order);

    const dispatchSpy = vi.spyOn(window, 'dispatchEvent');

    const result = kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff');

    const eventTypes = dispatchSpy.mock.calls.map(([event]) => event.type);

    expect(result.ok).toBe(true);
    expect(eventTypes).toContain(ORDERS_EVENT);
    expect(eventTypes).toContain('storage');
  });

  it('KITCHEN-031: dispatches the notification-change event after success', () => {
    const order = createKitchenOrder();
    saveKitchenOrders(order);

    const dispatchSpy = vi.spyOn(window, 'dispatchEvent');

    kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff');

    expect(
      dispatchSpy.mock.calls.filter(([event]) => event.type === NOTIFY_EVENT),
    ).toHaveLength(1);
  });

  it('KITCHEN-032: does not dispatch workflow events when progression is rejected', () => {
    const order = createKitchenOrder({ status: 'cancelled' });
    saveKitchenOrders(order);

    const dispatchSpy = vi.spyOn(window, 'dispatchEvent');

    const result = kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff');

    expect(result.ok).toBe(false);
    expect(dispatchSpy).not.toHaveBeenCalled();
  });

  it('KITCHEN-033: throws and does not create a notification when order storage fails', () => {
    const order = createKitchenOrder();
    saveKitchenOrders(order);

    const originalSetItem = Storage.prototype.setItem;

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(
      (key: string, value: string) => {
        if (key === ORDERS_KEY) {
          throw new Error('Order storage failed');
        }

        originalSetItem.call(localStorage, key, value);
      },
    );

    expect(() =>
      kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff'),
    ).toThrow('Order storage failed');

    expect(localStorage.getItem(NOTIFY_KEY)).toBeNull();
  });

  it('KITCHEN-034: identifies the partial update when notification storage fails', () => {
    const order = createKitchenOrder();
    saveKitchenOrders(order);

    const originalSetItem = Storage.prototype.setItem;

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(
      (key: string, value: string) => {
        if (key === NOTIFY_KEY) {
          throw new Error('Notification storage failed');
        }

        originalSetItem.call(localStorage, key, value);
      },
    );

    expect(() =>
      kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff'),
    ).toThrow('Notification storage failed');

    expect(readSavedKitchenOrders()[0].status).toBe('ready');
    expect(localStorage.getItem(NOTIFY_KEY)).toBeNull();
  });

  it('KITCHEN-035: returns the correct success message', () => {
    const order = createKitchenOrder();
    saveKitchenOrders(order);

    const result = kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff');

    expect(result).toEqual({
      ok: true,
      message: 'Status updated: ready to deliver. Manager notified.',
    });
  });

  it('KITCHEN-036: returns the correct rejection message for an ineligible order', () => {
    const order = createKitchenOrder({ status: 'cancelled' });
    saveKitchenOrders(order);

    const result = kitchenMarkReadyForDelivery(order.id, 'Kitchen Staff');

    expect(result).toEqual({
      ok: false,
      message: 'Order is not in kitchen preparation.',
    });
  });
});
