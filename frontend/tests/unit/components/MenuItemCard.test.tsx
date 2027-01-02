import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { MenuItem } from '@/lib/data';
import { MenuItemCard } from '@/components/MenuItemCard';

const { addItemMock } = vi.hoisted(() => ({
  addItemMock: vi.fn(),
}));

vi.mock('@/lib/cart', () => ({
  useCart: (selector: (state: { addItem: typeof addItemMock }) => unknown) =>
    selector({ addItem: addItemMock }),
}));

vi.mock('next/link', () => ({
  default: ({
    children,
    href,
    ...props
  }: React.PropsWithChildren<{ href: string }>) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('next/image', () => ({
  default: (props: React.ComponentProps<'img'> & {
    fill?: boolean;
    sizes?: string;
  }) => {
    const { fill, sizes, ...imgProps } = props;
    void fill;
    void sizes;

    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img {...imgProps} alt={imgProps.alt ?? ''} />
    );
  },
}));
vi.mock('lucide-react', () => ({
  Plus: () => <span aria-hidden="true">+</span>,
}));

vi.mock('@/components/MenuImageFx', () => ({
  MenuImageFx: ({ children }: React.PropsWithChildren) => (
    <div data-testid="menu-image-fx">{children}</div>
  ),
}));

function createMenuItem(overrides: Partial<MenuItem> = {}): MenuItem {
  return {
    id: 'dish-001',
    name: 'Chicken Biryani',
    slug: 'chicken-biryani',
    description: 'Aromatic rice cooked with chicken and spices.',
    ingredients: ['Rice', 'Chicken', 'Spices'],
    allergens: [],
    price: 1000,
    prepTimeMinutes: 20,
    imageUrl: '/images/chicken-biryani.jpg',
    categorySlug: 'rice-dishes',
    categoryName: 'Rice Dishes',
    ...overrides,
  };
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('MenuItemCard', () => {
  it('CARD-001: displays the dish name, description and image', () => {
    const item = createMenuItem();

    render(<MenuItemCard item={item} />);
    expect(
      screen.getByRole('heading', { name: 'Chicken Biryani' }),
    ).toBeInTheDocument();

    expect(
      screen.getByText('Aromatic rice cooked with chicken and spices.'),
    ).toBeInTheDocument();

    expect(
      screen.getByRole('img', { name: 'Chicken Biryani' }),
    ).toHaveAttribute('src', '/images/chicken-biryani.jpg');
  });

  it('CARD-002: links the dish image to its menu detail page', () => {
    const item = createMenuItem();

    render(<MenuItemCard item={item} />);
    expect(
      screen.getByRole('link', { name: 'Chicken Biryani' }),
    ).toHaveAttribute('href', '/menu/chicken-biryani');
  });

  it('CARD-003: displays the normal price when no discount exists', () => {
    const item = createMenuItem();
    render(<MenuItemCard item={item} />);
    expect(screen.getByText(/Rs\s*1,000/)).toBeInTheDocument();
    expect(screen.queryByText('Best Seller')).not.toBeInTheDocument();
    expect(screen.queryByText('New')).not.toBeInTheDocument();
    expect(screen.queryByText(/^\-\d+%$/)).not.toBeInTheDocument();
  });

  it('CARD-004: displays the Best Seller badge when the item is a bestseller', () => {
    const item = createMenuItem({
      isBestSeller: true,
    });

    render(<MenuItemCard item={item} />);
    expect(screen.getByText('Best Seller')).toBeInTheDocument();
  });

  it('CARD-005: displays the New badge when the item is new', () => {
    const item = createMenuItem({
      isNew: true,
    });

    render(<MenuItemCard item={item} />);
    expect(screen.getByText('New')).toBeInTheDocument();
  });

  it('CARD-006: displays both badges when an item is a bestseller and new', () => {
    const item = createMenuItem({
      isBestSeller: true,
      isNew: true,
    });

    render(<MenuItemCard item={item} />);
    expect(screen.getByText('Best Seller')).toBeInTheDocument();
    expect(screen.getByText('New')).toBeInTheDocument();
  });

  it('CARD-007: displays the discounted price, original price and discount badge', () => {
    const item = createMenuItem({
      price: 1000,
      discountPercent: 20,
    });

    render(<MenuItemCard item={item} />);
    expect(screen.getByText(/Rs\s*800/)).toBeInTheDocument();
    expect(screen.getByText(/Rs\s*1,000/)).toHaveClass('line-through');
    expect(screen.getByText('-20%')).toBeInTheDocument();
  });

  it('CARD-008: uses effectivePrice instead of calculating the percentage discount', () => {
    const item = createMenuItem({
      price: 1000,
      effectivePrice: 750,
      discountPercent: 20,
    });

    render(<MenuItemCard item={item} />);
    expect(screen.getByText(/Rs\s*750/)).toBeInTheDocument();
    expect(screen.getByText(/Rs\s*1,000/)).toHaveClass('line-through');
    expect(screen.getByText('-20%')).toBeInTheDocument();
  });

  it('CARD-009: does not display a discount badge or original price when discount is zero', () => {
    const item = createMenuItem({
      price: 1000,
      discountPercent: 0,
    });

    render(<MenuItemCard item={item} />);
    expect(screen.getByText(/Rs\s*1,000/)).toBeInTheDocument();
    expect(screen.queryByText(/^\-\d+%$/)).not.toBeInTheDocument();
  });

  it('CARD-010: calls addItem with the complete menu item when Add is clicked', () => {
    const item = createMenuItem();

    render(<MenuItemCard item={item} />);
    fireEvent.click(screen.getByRole('button', { name: /add/i }));
    expect(addItemMock).toHaveBeenCalledTimes(1);
    expect(addItemMock).toHaveBeenCalledWith(item);
  });

  it('CARD-011: does not display the discount badge for a negative discount percentage', () => {
    const item = createMenuItem({
      price: 1000,
      discountPercent: -10,
    });

    render(<MenuItemCard item={item} />);
    expect(screen.queryByText('-10%')).not.toBeInTheDocument();
  });
});