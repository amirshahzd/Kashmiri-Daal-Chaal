
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { OrderPlacedNotice } from '@/components/OrderPlacedNotice';

const { mockReplace, mockGet } = vi.hoisted(() => ({
  mockReplace: vi.fn(),
  mockGet: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: mockReplace,
  }),
  useSearchParams: () => ({
    get: mockGet,
  }),
}));

describe('OrderPlacedNotice', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGet.mockReturnValue(null);
  });

  it('OPN-001: renders without crashing', () => {
    render(<OrderPlacedNotice />);

    expect(document.body).toBeInTheDocument();
  });

  it('OPN-002: displays success message when placed=1', async () => {
    mockGet.mockReturnValue('1');

    render(<OrderPlacedNotice />);

    expect(
      await screen.findByText('Your order has been placed successfully.'),
    ).toBeInTheDocument();
  });

  it('OPN-003: redirects to homepage after successful order', async () => {
    mockGet.mockReturnValue('1');

    render(<OrderPlacedNotice />);

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/', { scroll: false });
    });
  });

  it('OPN-004: does not display success message when placed=0', () => {
    mockGet.mockReturnValue('0');

    render(<OrderPlacedNotice />);

    expect(
      screen.queryByText('Your order has been placed successfully.'),
    ).not.toBeInTheDocument();
  });

  it('OPN-005: does not display success message when placed parameter is missing', () => {
    mockGet.mockReturnValue(null);

    render(<OrderPlacedNotice />);

    expect(
      screen.queryByText('Your order has been placed successfully.'),
    ).not.toBeInTheDocument();
  });

  it('OPN-006: displays the notification with status role', async () => {
    mockGet.mockReturnValue('1');

    render(<OrderPlacedNotice />);

    expect(await screen.findByRole('status')).toBeInTheDocument();
  });

  it('OPN-007: uses polite live announcements', async () => {
    mockGet.mockReturnValue('1');

    render(<OrderPlacedNotice />);

    expect(await screen.findByRole('status')).toHaveAttribute(
      'aria-live',
      'polite',
    );
  });

  it('OPN-008: does not redirect when placed parameter is not 1', () => {
    mockGet.mockReturnValue('0');

    render(<OrderPlacedNotice />);

    expect(mockReplace).not.toHaveBeenCalled();
  });
});