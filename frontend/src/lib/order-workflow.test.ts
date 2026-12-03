import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest';

import {
  formatType,
  type OpsOrder,
  normalizeStaffRole,
  tabsAllowedForRole,
  defaultTabForRole,
  isAdminRole,
  canManagerProceed,
  generateDeliveryBarcode,
  findOrderByBarcode,
  markDeliveredByBarcode,
  ORDERS_KEY,
  NOTIFY_KEY,
} from './order-workflow';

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

    it.each([
      ['UT-BDD-079', 'ready'],
      ['UT-BDD-080', 'out_for_delivery'],
      ['UT-BDD-081', 'preparing'],
      ['UT-BDD-082', 'cooking'],
    ])('%s: successfully marks a %s order as delivered', (_id, status) => {
      const order = createOrder({ status });
      saveOrders(order);

      const result = markDeliveredByBarcode(order.deliveryBarcode!);

      expect(result.ok).toBe(true);
      expect(result.message).toContain('delivered successfully');
      expect(result.order?.status).toBe('delivered');
    });

    it('UT-BDD-083: records the driver who confirmed delivery', () => {
      const order = createOrder();
      saveOrders(order);

      const result = markDeliveredByBarcode(
        order.deliveryBarcode!,
        'driver-007',
      );

      expect(result.order?.deliveredBy).toBe('driver-007');
    });

    it('UT-BDD-084: records a valid delivery timestamp', () => {
      const order = createOrder();
      saveOrders(order);

      const result = markDeliveredByBarcode(order.deliveryBarcode!);

      expect(result.order?.deliveredAt).toBeTruthy();
      expect(Number.isNaN(Date.parse(result.order!.deliveredAt!))).toBe(false);
    });

    it('UT-BDD-085: locks all workflow stages after delivery', () => {
      const order = createOrder();
      saveOrders(order);

      const result = markDeliveredByBarcode(order.deliveryBarcode!);

      expect(result.order?.stageLocks).toMatchObject({
        managerProceed: true,
        kitchenReady: true,
        dispatch: true,
      });
    });

    it('UT-BDD-086: clears the admin unlock after delivery', () => {
      const order = createOrder();
      saveOrders(order);

      const result = markDeliveredByBarcode(order.deliveryBarcode!);

      expect(result.order?.stageLocks?.adminUnlocked).toBeUndefined();
    });

    it('UT-BDD-087: records the delivery action in workflow history', () => {
      const order = createOrder();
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
      const order = createOrder();
      saveOrders(order);

      markDeliveredByBarcode(order.deliveryBarcode!);

      const savedOrders = JSON.parse(
        localStorage.getItem(ORDERS_KEY)!,
      ) as OpsOrder[];

      expect(savedOrders[0].status).toBe('delivered');
    });

    it('UT-BDD-089: creates a notification for manager, admin and kitchen', () => {
      const order = createOrder();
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
  // Given: An order is ready for delivery
  const order = createOrder();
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
      const order = createOrder();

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
