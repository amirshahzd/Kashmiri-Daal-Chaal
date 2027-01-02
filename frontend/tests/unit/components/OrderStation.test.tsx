
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent,render, screen } from '@testing-library/react';
import {
  ManagerStation,
  StaffNotificationBadge,
  getOrderForSlip,
} from '@/components/OrderStation';

const {
  mockAdminUnlockStage,
  mockArrangeDispatch,
  mockCanDispatch,
  mockCanKitchenReady,
  mockCanManagerMarkDelivered,
  mockCanManagerProceed,
  mockFormatType,
  mockGetDeliveryStatusInfo,
  mockGetOpsOrder,
  mockKitchenMarkReadyForDelivery,
  mockLabelStatus,
  mockManagerConfirmDelivered,
  mockManagerProceedToKitchen,
  mockMarkAllNotificationsRead,
  mockMarkNotificationRead,
  mockNotificationsForRole,
  mockNormalizeStaffRole,
  mockPaymentLabel,
  mockReadOpsOrders,
  mockUnreadNotificationsForRole,
} = vi.hoisted(() => ({
  mockAdminUnlockStage: vi.fn(),
  mockArrangeDispatch: vi.fn(),
  mockCanDispatch: vi.fn(),
  mockCanKitchenReady: vi.fn(),
  mockCanManagerMarkDelivered: vi.fn(),
  mockCanManagerProceed: vi.fn(),
  mockFormatType: vi.fn(),
  mockGetDeliveryStatusInfo: vi.fn(),
  mockGetOpsOrder: vi.fn(),
  mockKitchenMarkReadyForDelivery: vi.fn(),
  mockLabelStatus: vi.fn(),
  mockManagerConfirmDelivered: vi.fn(),
  mockManagerProceedToKitchen: vi.fn(),
  mockMarkAllNotificationsRead: vi.fn(),
  mockMarkNotificationRead: vi.fn(),
  mockNotificationsForRole: vi.fn(),
  mockNormalizeStaffRole: vi.fn(),
  mockPaymentLabel: vi.fn(),
  mockReadOpsOrders: vi.fn(),
  mockUnreadNotificationsForRole: vi.fn(),
}));

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('@/lib/data', () => ({
  formatPKR: (amount: number) => `PKR ${amount}`,
}));

vi.mock('@/lib/order-workflow', () => ({
  adminUnlockStage: mockAdminUnlockStage,
  arrangeDispatch: mockArrangeDispatch,
  canDispatch: mockCanDispatch,
  canKitchenReady: mockCanKitchenReady,
  canManagerMarkDelivered: mockCanManagerMarkDelivered,
  canManagerProceed: mockCanManagerProceed,
  formatType: mockFormatType,
  getDeliveryStatusInfo: mockGetDeliveryStatusInfo,
  getOpsOrder: mockGetOpsOrder,
  kitchenMarkReadyForDelivery: mockKitchenMarkReadyForDelivery,
  labelStatus: mockLabelStatus,
  managerConfirmDelivered: mockManagerConfirmDelivered,
  managerProceedToKitchen: mockManagerProceedToKitchen,
  markAllNotificationsRead: mockMarkAllNotificationsRead,
  markNotificationRead: mockMarkNotificationRead,
  notificationsForRole: mockNotificationsForRole,
  normalizeStaffRole: mockNormalizeStaffRole,
  paymentLabel: mockPaymentLabel,
  readOpsOrders: mockReadOpsOrders,
  unreadNotificationsForRole: mockUnreadNotificationsForRole,
  NOTIFY_EVENT: 'test-notifications-change',
  ORDERS_EVENT: 'test-orders-change',
}));

beforeEach(() => {
  vi.clearAllMocks();

  mockReadOpsOrders.mockReturnValue([]);
  mockNotificationsForRole.mockReturnValue([]);
  mockUnreadNotificationsForRole.mockReturnValue([]);
  mockGetOpsOrder.mockReturnValue(null);

  mockNormalizeStaffRole.mockReturnValue('manager');
  mockCanManagerProceed.mockReturnValue(false);
  mockCanDispatch.mockReturnValue(false);
  mockCanKitchenReady.mockReturnValue(false);
  mockCanManagerMarkDelivered.mockReturnValue(false);
  mockFormatType.mockReturnValue('Delivery');
  mockLabelStatus.mockReturnValue('Received');
  mockPaymentLabel.mockReturnValue('Cash on delivery');
});

  describe('StaffNotificationBadge', () => {
    it('OS-001: hides the badge when there are no unread notifications', () => {
      mockUnreadNotificationsForRole.mockReturnValue([]);

      const { container } = render(
        <StaffNotificationBadge role="kitchen" />,
      );

      expect(container.firstChild).toBeNull();
    });


it('OS-002: displays the unread count when it is between 1 and 9', async () => {
  mockUnreadNotificationsForRole.mockReturnValue(
    Array(5).fill({ id: 'NOTE-1' }),
  );

  render(<StaffNotificationBadge role="kitchen" />);

  expect(await screen.findByText('5')).toBeInTheDocument();
});

it('OS-003: displays 9+ when unread notifications exceed 9', async () => {
  mockUnreadNotificationsForRole.mockReturnValue(
    Array(12).fill({ id: 'NOTE-1' }),
  );

  render(<StaffNotificationBadge role="kitchen" />);

  expect(await screen.findByText('9+')).toBeInTheDocument();
});
  });

  describe('getOrderForSlip', () => {
    it('OS-004: returns the matching order when the ID exists', () => {
      const sampleOrder = {
        id: 'ORD-1001',
        status: 'preparing',
        total: 1500,
      };

      mockGetOpsOrder.mockReturnValue(sampleOrder);

      const result = getOrderForSlip('ORD-1001');

      expect(mockGetOpsOrder).toHaveBeenCalledWith('ORD-1001');
      expect(result).toBe(sampleOrder);
    });

    it('OS-005: returns null when the order ID does not exist', () => {
      mockGetOpsOrder.mockReturnValue(null);

      const result = getOrderForSlip('ORD-UNKNOWN');

      expect(mockGetOpsOrder).toHaveBeenCalledWith('ORD-UNKNOWN');
      expect(result).toBeNull();
    });
  });

  describe('ManagerStation', () => {
    const managerOrder = {
      id: 'ORD-2001',
      status: 'received',
      orderType: 'delivery',
      total: 1500,
      payment: 'Cash on delivery',
      customerName: 'Test Customer',
      customerPhone: '07123456789',
      deliveryAddress: '10 Test Street',
      items: [
        {
          name: 'Chicken Biryani',
          quantity: 2,
          unitPrice: 750,
          lineTotal: 1500,
        },
      ],
    };

    it('OS-006: displays the manager station heading', async () => {
      render(<ManagerStation role="manager" actor="Test Manager" />);

      expect(
        await screen.findByRole('heading', {
          name: 'Online orders monitor',
        }),
      ).toBeInTheDocument();
    });

    it('OS-007: displays empty messages when there are no orders', async () => {
      mockReadOpsOrders.mockReturnValue([]);

      render(<ManagerStation role="manager" actor="Test Manager" />);

      expect(
        await screen.findByText('No new orders waiting.'),
      ).toBeInTheDocument();

      expect(
        screen.getByText('Nothing preparing right now.'),
      ).toBeInTheDocument();

      expect(
        screen.getByText('Waiting for kitchen to mark ready…'),
      ).toBeInTheDocument();
    });

    it('OS-008: displays a new order in the Order column', async () => {
      mockReadOpsOrders.mockReturnValue([managerOrder]);
      mockCanManagerProceed.mockReturnValue(true);
      mockFormatType.mockReturnValue('Delivery');
      mockLabelStatus.mockReturnValue('Received');
      mockPaymentLabel.mockReturnValue('Cash on delivery');

      render(<ManagerStation role="manager" actor="Test Manager" />);

      expect(
        await screen.findByText('ORD-2001'),
      ).toBeInTheDocument();

      expect(
        screen.getByRole('button', { name: 'Proceed to kitchen' }),
      ).toBeInTheDocument();
    });

    it('OS-009: sends an order to the kitchen when the manager proceeds', async () => {
      mockReadOpsOrders.mockReturnValue([managerOrder]);
      mockCanManagerProceed.mockReturnValue(true);
      mockManagerProceedToKitchen.mockReturnValue({
        message: 'Order sent to kitchen successfully.',
      });
      mockFormatType.mockReturnValue('Delivery');
      mockLabelStatus.mockReturnValue('Received');
      mockPaymentLabel.mockReturnValue('Cash on delivery');

      render(<ManagerStation role="manager" actor="Test Manager" />);

      fireEvent.click(
        await screen.findByRole('button', {
          name: 'Proceed to kitchen',
        }),
      );

      expect(mockManagerProceedToKitchen).toHaveBeenCalledWith(
        'ORD-2001',
        'Test Manager',
      );

      expect(
        await screen.findByText('Order sent to kitchen successfully.'),
      ).toBeInTheDocument();
    });

    it('OS-010: displays preparing orders in the Preparing order column', async () => {
      mockReadOpsOrders.mockReturnValue([
        {
          ...managerOrder,
          status: 'preparing',
        },
      ]);
      mockCanManagerProceed.mockReturnValue(false);
      mockFormatType.mockReturnValue('Delivery');
      mockLabelStatus.mockReturnValue('Preparing');
      mockPaymentLabel.mockReturnValue('Cash on delivery');

      render(<ManagerStation role="manager" actor="Test Manager" />);

      expect(
        await screen.findByText('In kitchen preparation'),
      ).toBeInTheDocument();

      expect(screen.getByText('ORD-2001')).toBeInTheDocument();
    });
  });
