import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { usePathname } from 'next/navigation';
import {
  BackButton,
  HomeButton,
  goToPreviousPage,
} from '@/components/BackButton';

vi.mock('next/navigation', () => ({
  usePathname: vi.fn(),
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

const mockedUsePathname = vi.mocked(usePathname);

beforeEach(() => {
  mockedUsePathname.mockReturnValue('/menu');
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('BackButton and HomeButton', () => {
  it('BACK-001: hides BackButton on the homepage', () => {
    mockedUsePathname.mockReturnValue('/');

    render(<BackButton />);

    expect(
      screen.queryByRole('button', { name: 'Go to previous page' }),
    ).not.toBeInTheDocument();
  });

  it('BACK-003: displays BackButton on another page', () => {
    render(<BackButton />);

    expect(
      screen.getByRole('button', { name: 'Go to previous page' }),
    ).toBeInTheDocument();
  });

  it('BACK-004: applies a custom class to BackButton', () => {
    render(<BackButton className="custom-back" />);

    expect(
      screen.getByRole('button', { name: 'Go to previous page' }),
    ).toHaveClass('custom-back');
  });

  it('BACK-005: hides HomeButton on the homepage', () => {
    mockedUsePathname.mockReturnValue('/');

    render(<HomeButton />);

    expect(
      screen.queryByRole('link', { name: 'Go to home page' }),
    ).not.toBeInTheDocument();
  });

  it('BACK-006: displays HomeButton on another page', () => {
    render(<HomeButton />);

    expect(
      screen.getByRole('link', { name: 'Go to home page' }),
    ).toHaveAttribute('href', '/');
  });

  it('BACK-007: applies a custom class to HomeButton', () => {
    render(<HomeButton className="custom-home" />);

    expect(
      screen.getByRole('link', { name: 'Go to home page' }),
    ).toHaveClass('custom-home');
  });

  it('BACK-008: goes back when browser history has previous entries', () => {
    const backSpy = vi
      .spyOn(window.history, 'back')
      .mockImplementation(() => {});

    vi.spyOn(window.history, 'length', 'get').mockReturnValue(2);

    goToPreviousPage();

    expect(backSpy).toHaveBeenCalledOnce();
  });

    it('BACK-010: calls previous-page navigation when BackButton is clicked', () => {
    const backSpy = vi
      .spyOn(window.history, 'back')
      .mockImplementation(() => {});

    vi.spyOn(window.history, 'length', 'get').mockReturnValue(2);

    render(<BackButton />);

    fireEvent.click(
      screen.getByRole('button', { name: 'Go to previous page' }),
    );

    expect(backSpy).toHaveBeenCalledOnce();
  });
});
