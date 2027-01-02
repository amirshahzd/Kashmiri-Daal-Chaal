import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen,} from '@testing-library/react';
import type { MenuItem } from '@/lib/data';
import { useLiveMenuItems } from '@/lib/use-live-menu';
import { FeaturedPlates } from '@/components/FeaturedPlates';

vi.mock('@/lib/use-live-menu', () => ({
  useLiveMenuItems: vi.fn(),
}));

vi.mock('@/components/MenuItemCard', () => ({
  MenuItemCard: ({ item }: { item: MenuItem }) => (
    <article data-testid="menu-item-card" data-slug={item.slug}>
      {item.name}
    </article>
  ),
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

const mockedUseLiveMenuItems = vi.mocked(useLiveMenuItems);

function createMenuItem(
  slug: string,
  name: string,
  isAvailable?: boolean,
): MenuItem {
  return {
    id: slug,
    name,
    slug,
    description: `${name} description`,
    ingredients: ['Rice'],
    allergens: [],
    price: 10,
    prepTimeMinutes: 15,
    imageUrl: '/images/food.jpg',
    categorySlug: 'main-course',
    categoryName: 'Main Course',
    isAvailable,
  };
}

const boiledRice = createMenuItem('boiled-rice', 'Boiled Rice');
const chickenPulao = createMenuItem('chicken-pulao', 'Chicken Pulao');
const chickenBiryani = createMenuItem('chicken-biryani', 'Chicken Biryani');
const shamiKebab = createMenuItem('shami-kebab', 'Shami Kebab');

beforeEach(() => {
  mockedUseLiveMenuItems.mockReturnValue({
    items: [],
    ready: true,
    refresh: vi.fn().mockResolvedValue(undefined),
  });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('FeaturedPlates', () => {
  it('FEAT-001: displays the featured section heading', () => {
    render(<FeaturedPlates />);

    expect(
      screen.getByRole('heading', { name: 'Plates we are known for' }),
    ).toBeInTheDocument();

    expect(screen.getByText('Featured')).toBeInTheDocument();
  });

  it('FEAT-002: displays the full menu link', () => {
    render(<FeaturedPlates />);

    expect(
      screen.getByRole('link', { name: /full menu/i }),
    ).toHaveAttribute('href', '/menu');
  });

  it('FEAT-003: displays the four featured dishes in priority order', () => {
    mockedUseLiveMenuItems.mockReturnValue({
      items: [
        shamiKebab,
        chickenBiryani,
        boiledRice,
        chickenPulao,
      ],
      ready: true,
      refresh: vi.fn().mockResolvedValue(undefined),
    });

    render(<FeaturedPlates />);

    const cards = screen.getAllByTestId('menu-item-card');

    expect(cards).toHaveLength(4);

    expect(cards.map((card) => card.getAttribute('data-slug'))).toEqual([
      'boiled-rice',
      'chicken-pulao',
      'chicken-biryani',
      'shami-kebab',
    ]);
  });

  it('FEAT-004: fills missing featured slots with other available dishes', () => {
    const extraOne = createMenuItem('lamb-curry', 'Lamb Curry');
    const extraTwo = createMenuItem('vegetable-rice', 'Vegetable Rice');

    mockedUseLiveMenuItems.mockReturnValue({
      items: [
        chickenPulao,
        extraOne,
        extraTwo,
      ],
      ready: true,
      refresh: vi.fn().mockResolvedValue(undefined),
    });

    render(<FeaturedPlates />);

    const cards = screen.getAllByTestId('menu-item-card');

    expect(cards.map((card) => card.getAttribute('data-slug'))).toEqual([
      'chicken-pulao',
      'lamb-curry',
      'vegetable-rice',
    ]);
  });

  it('FEAT-005: excludes unavailable non-featured dishes from fallback items', () => {
    const availableDish = createMenuItem('lamb-curry', 'Lamb Curry', true);
    const unavailableDish = createMenuItem('fish-curry', 'Fish Curry', false);

    mockedUseLiveMenuItems.mockReturnValue({
      items: [
        boiledRice,
        availableDish,
        unavailableDish,
      ],
      ready: true,
      refresh: vi.fn().mockResolvedValue(undefined),
    });

    render(<FeaturedPlates />);

    expect(screen.getByText('Boiled Rice')).toBeInTheDocument();
    expect(screen.getByText('Lamb Curry')).toBeInTheDocument();
    expect(screen.queryByText('Fish Curry')).not.toBeInTheDocument();
  });

  it('FEAT-006: retains a featured dish even when it is unavailable', () => {
    const unavailableFeatured = createMenuItem(
      'boiled-rice',
      'Boiled Rice',
      false,
    );

    mockedUseLiveMenuItems.mockReturnValue({
      items: [unavailableFeatured],
      ready: true,
      refresh: vi.fn().mockResolvedValue(undefined),
    });

    render(<FeaturedPlates />);

    expect(screen.getByText('Boiled Rice')).toBeInTheDocument();
  });

  it('FEAT-007: never displays more than four dishes', () => {
    const extraOne = createMenuItem('lamb-curry', 'Lamb Curry');
    const extraTwo = createMenuItem('fish-curry', 'Fish Curry');

    mockedUseLiveMenuItems.mockReturnValue({
      items: [
        boiledRice,
        chickenPulao,
        chickenBiryani,
        shamiKebab,
        extraOne,
        extraTwo,
      ],
      ready: true,
      refresh: vi.fn().mockResolvedValue(undefined),
    });

    render(<FeaturedPlates />);

    expect(screen.getAllByTestId('menu-item-card')).toHaveLength(4);
    expect(screen.queryByText('Lamb Curry')).not.toBeInTheDocument();
    expect(screen.queryByText('Fish Curry')).not.toBeInTheDocument();
  });

  it('FEAT-008: displays no dish cards when the live menu is empty', () => {
    mockedUseLiveMenuItems.mockReturnValue({
      items: [],
      ready: true,
      refresh: vi.fn().mockResolvedValue(undefined),
    });

    render(<FeaturedPlates />);

    expect(screen.queryAllByTestId('menu-item-card')).toHaveLength(0);
    expect(
      screen.getByRole('heading', { name: 'Plates we are known for' }),
    ).toBeInTheDocument();
  });

  it('FEAT-009: updates displayed dishes when the live menu changes', () => {
    const firstDish = createMenuItem('lamb-curry', 'Lamb Curry');
    const secondDish = createMenuItem('fish-curry', 'Fish Curry');

    mockedUseLiveMenuItems.mockReturnValue({
      items: [firstDish],
      ready: true,
      refresh: vi.fn().mockResolvedValue(undefined),
    });

    const { rerender } = render(<FeaturedPlates />);

    expect(screen.getByText('Lamb Curry')).toBeInTheDocument();

    mockedUseLiveMenuItems.mockReturnValue({
      items: [secondDish],
      ready: true,
      refresh: vi.fn().mockResolvedValue(undefined),
    });

    rerender(<FeaturedPlates />);

    expect(screen.getByText('Fish Curry')).toBeInTheDocument();
    expect(screen.queryByText('Lamb Curry')).not.toBeInTheDocument();
  });
});
