import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import Link from 'next/link';
import { NavTooltips } from '@/components/NavTooltips';

afterEach(() => {
  cleanup();
});

function expectTooltip(
  control: React.ReactElement,
  role: 'link' | 'button',
  accessibleName: string,
  expectedText: string,
) {
  render(
    <>
      <NavTooltips />
      {control}
    </>,
  );

  fireEvent.pointerOver(
    screen.getByRole(role, { name: accessibleName }),
  );

  expect(screen.getByRole('tooltip')).toHaveTextContent(expectedText);
}

describe('NavTooltips', () => {
  it('NAV-001: renders without visible tooltip content', () => {
    const { container } = render(<NavTooltips />);

    expect(container).toBeEmptyDOMElement();
  });

  it('NAV-002: preserves an explicitly configured tooltip', () => {
    render(
      <>
        <NavTooltips />
        <button data-tooltip="Custom tooltip">Custom action</button>
      </>,
    );

    const button = screen.getByRole('button', {
      name: 'Custom action',
    });

    fireEvent.pointerOver(button);

    expect(button).toHaveAttribute('data-tooltip', 'Custom tooltip');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('NAV-003: displays Menu for the menu link', () => {
    render(
      <>
        <NavTooltips />
        <Link href="/menu">View menu</Link>
      </>,
    );

    const link = screen.getByRole('link', { name: 'View menu' });

    fireEvent.pointerOver(link);

    expect(screen.getByRole('tooltip')).toHaveTextContent('Menu');
    expect(link).not.toHaveAttribute('data-tooltip');
    expect(link).not.toHaveAttribute('title');
  });

  it('NAV-004: ignores controls inside data-no-tooltip', () => {
    render(
      <>
        <NavTooltips />
        <div data-no-tooltip>
          <button>Delete</button>
        </div>
      </>,
    );

    fireEvent.pointerOver(screen.getByRole('button', { name: 'Delete' }));

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('NAV-005: preserves an explicitly configured button tooltip', () => {
    render(
      <>
        <NavTooltips />
        <button data-tooltip="Save your changes">Save</button>
      </>,
    );

    const button = screen.getByRole('button', { name: 'Save' });

    fireEvent.pointerOver(button);

    expect(button).toHaveAttribute('data-tooltip', 'Save your changes');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('NAV-006: displays Cart for a cart link', () => {
    expectTooltip(
      <Link href="/cart">Basket</Link>,
      'link',
      'Basket',
      'Cart',
    );
  });

  it('NAV-007: displays Add to cart for an add-to-cart button', () => {
    expectTooltip(
      <button>Add to cart</button>,
      'button',
      'Add to cart',
      'Add to cart',
    );
  });

  it('NAV-008: recognises the Home aria-label', () => {
    expectTooltip(
      <button aria-label="Home page">Home</button>,
      'button',
      'Home page',
      'Home',
    );
  });

  it('NAV-009: recognises the Back aria-label', () => {
    expectTooltip(
      <button aria-label="Go back">Back</button>,
      'button',
      'Go back',
      'Back',
    );
  });

  it('NAV-010: recognises the Cart aria-label', () => {
    expectTooltip(
      <button aria-label="Shopping cart">Cart</button>,
      'button',
      'Shopping cart',
      'Cart',
    );
  });

  it('NAV-011: recognises the Dark mode aria-label', () => {
    expectTooltip(
      <button aria-label="Toggle dark mode">Theme</button>,
      'button',
      'Toggle dark mode',
      'Dark mode',
    );
  });

  it('NAV-012: recognises the Light mode aria-label', () => {
    expectTooltip(
      <button aria-label="Toggle light mode">Theme</button>,
      'button',
      'Toggle light mode',
      'Light mode',
    );
  });

  it('NAV-013: recognises the Open menu aria-label', () => {
    expectTooltip(
      <button aria-label="Open menu">Menu</button>,
      'button',
      'Open menu',
      'Menu',
    );
  });

  it('NAV-014: recognises the Close menu aria-label', () => {
    expectTooltip(
      <button aria-label="Close menu">Close</button>,
      'button',
      'Close menu',
      'Close',
    );
  });

  it('NAV-015: preserves a short Favourite aria-label', () => {
    expectTooltip(
      <button aria-label="Favourite">Heart</button>,
      'button',
      'Favourite',
      'Favourite',
    );
  });

  it('NAV-016: shortens a long checkout aria-label', () => {
    expectTooltip(
      <button aria-label="Proceed to checkout securely">Continue</button>,
      'button',
      'Proceed to checkout securely',
      'Checkout',
    );
  });

  it('NAV-017: displays Email for a mailto link', () => {
    expectTooltip(
      <a href="mailto:hello@example.com">Contact us</a>,
      'link',
      'Contact us',
      'Email',
    );
  });

  it('NAV-018: displays Call for a telephone link', () => {
    expectTooltip(
      <a href="tel:+441234567890">Phone us</a>,
      'link',
      'Phone us',
      'Call',
    );
  });

  it('NAV-019: displays Open for an external link', () => {
    expectTooltip(
      <a href="https://example.com">External website</a>,
      'link',
      'External website',
      'Open',
    );
  });

  it('NAV-020: displays Open for a protocol-relative link', () => {
    expectTooltip(
      <a href="//example.com">External resource</a>,
      'link',
      'External resource',
      'Open',
    );
  });

  it('NAV-021: displays Home for the root link', () => {
    expectTooltip(
      <Link href="/">Brand</Link>,
      'link',
      'Brand',
      'Home',
    );
  });

  it('NAV-022: displays View for a menu detail link', () => {
    expectTooltip(
      <Link href="/menu/chicken-biryani">Chicken Biryani</Link>,
      'link',
      'Chicken Biryani',
      'View',
    );
  });

  it('NAV-023: displays Order for an order link', () => {
    expectTooltip(
      <Link href="/order/123">Order details</Link>,
      'link',
      'Order details',
      'Order',
    );
  });

  it('NAV-024: displays Checkout for a checkout link', () => {
    expectTooltip(
      <Link href="/checkout">Checkout</Link>,
      'link',
      'Checkout',
      'Checkout',
    );
  });

  it('NAV-025: displays Account for an account link', () => {
    expectTooltip(
      <Link href="/account?mode=register">Create account</Link>,
      'link',
      'Create account',
      'Account',
    );
  });

  it('NAV-026: displays Admin for an admin link', () => {
    expectTooltip(
      <Link href="/admin">Dashboard</Link>,
      'link',
      'Dashboard',
      'Admin',
    );
  });

  it('NAV-027: displays Track for a tracking link', () => {
    expectTooltip(
      <Link href="/track/123">Track your order</Link>,
      'link',
      'Track your order',
      'Track',
    );
  });

  it('NAV-028: displays Receipt for a receipt link', () => {
    expectTooltip(
      <Link href="/receipt/123">View receipt</Link>,
      'link',
      'View receipt',
      'Receipt',
    );
  });

  it('NAV-029: displays Driver for a driver link', () => {
    expectTooltip(
      <Link href="/driver">Driver portal</Link>,
      'link',
      'Driver portal',
      'Driver',
    );
  });

  it('NAV-030: preserves a short link label', () => {
    expectTooltip(
      <Link href="/help">Help</Link>,
      'link',
      'Help',
      'Help',
    );
  });
    it('NAV-031: hides the tooltip when the pointer leaves a button', () => {
    render(
      <>
        <NavTooltips />
        <button>Save</button>
      </>,
    );

    const button = screen.getByRole('button', { name: 'Save' });

    // First, verify that hovering displays the tooltip.
    fireEvent.pointerOver(button);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Save');

    // Then, verify that leaving the button hides the tooltip.
    fireEvent.pointerOut(button, { relatedTarget: document.body });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('NAV-032: keeps the tooltip visible when moving between children of the same button', () => {
    render(
      <>
        <NavTooltips />
        <button>
          <span>Save</span>
          <span>Changes</span>
        </button>
      </>,
    );

    const save = screen.getByText('Save');
    const changes = screen.getByText('Changes');

    fireEvent.pointerOver(save);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Save');

    fireEvent.pointerOut(save, { relatedTarget: changes });

    expect(screen.getByRole('tooltip')).toHaveTextContent('Save');
  });

  it('NAV-033: displays a tooltip when a button receives keyboard focus', () => {
    render(
      <>
        <NavTooltips />
        <button>Save</button>
      </>,
    );

    fireEvent.focusIn(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByRole('tooltip')).toHaveTextContent('Save');
  });

  it('NAV-034: hides the tooltip when keyboard focus leaves a button', () => {
    render(
      <>
        <NavTooltips />
        <button>Save</button>
      </>,
    );

    const button = screen.getByRole('button', { name: 'Save' });

    fireEvent.focusIn(button);
    expect(screen.getByRole('tooltip')).toBeInTheDocument();

    fireEvent.focusOut(button, { relatedTarget: document.body });

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('NAV-035: keeps the tooltip visible when focus moves between children of the same button', () => {
    render(
      <>
        <NavTooltips />
        <button>
          <span>Save</span>
          <span>Changes</span>
        </button>
      </>,
    );

    const save = screen.getByText('Save');
    const changes = screen.getByText('Changes');

    fireEvent.focusIn(save);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Save');

    fireEvent.focusOut(save, { relatedTarget: changes });

    expect(screen.getByRole('tooltip')).toHaveTextContent('Save');
  });

  it('NAV-036: recognises an element with role button', () => {
    render(
      <>
        <NavTooltips />
        <div role="button">Save changes</div>
      </>,
    );

    const control = screen.getByRole('button', { name: 'Save changes' });

    fireEvent.pointerOver(control);

  expect(screen.getByRole('tooltip')).toHaveTextContent('Save');  });

  it('NAV-037: recognises submit and button input values', () => {
    render(
      <>
        <NavTooltips />
        <input type="submit" value="Pay now" />
        <input type="button" value="Delete record" />
      </>,
    );

    const submit = screen.getByDisplayValue('Pay now');
    const deleteButton = screen.getByDisplayValue('Delete record');

    fireEvent.pointerOver(submit);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Pay');

    fireEvent.pointerOver(deleteButton);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Delete');
  });

  it('NAV-038: preserves a short button label', () => {
    render(
      <>
        <NavTooltips />
        <button>Help me</button>
      </>,
    );

    fireEvent.pointerOver(screen.getByRole('button', { name: 'Help me' }));

    expect(screen.getByRole('tooltip')).toHaveTextContent('Help me');
  });

  it('NAV-039: shortens a long button label to its first two words', () => {
    render(
      <>
        <NavTooltips />
        <button>Manage customer account settings</button>
      </>,
    );

    fireEvent.pointerOver(
      screen.getByRole('button', {
        name: 'Manage customer account settings',
      }),
    );

    expect(screen.getByRole('tooltip')).toHaveTextContent('Manage customer');
  });

  it('NAV-040: handles fallback labels for links', () => {
    render(
      <>
        <NavTooltips />
        <a href="/help-centre">Help centre</a>
        <a href="/help-centre/settings">Manage customer account settings</a>
        <a href="/empty" />
      </>,
    );

    fireEvent.pointerOver(screen.getByRole('link', { name: 'Help centre' }));
    expect(screen.getByRole('tooltip')).toHaveTextContent('Help centre');

    fireEvent.pointerOver(
      screen.getByRole('link', {
        name: 'Manage customer account settings',
      }),
    );
    expect(screen.getByRole('tooltip')).toHaveTextContent('Manage customer');

    const emptyLink = document.querySelector('a[href="/empty"]');
    expect(emptyLink).not.toBeNull();

    fireEvent.pointerOver(emptyLink!);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Open');
  });


  it('NAV-041: does not display a tooltip for an ordinary non-action element', () => {
    render(
      <>
        <NavTooltips />
        <div>Ordinary text</div>
      </>,
    );

    fireEvent.pointerOver(screen.getByText('Ordinary text'));

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('NAV-042: hides the tooltip when the pointer moves to a text node', () => {
    render(
      <>
        <NavTooltips />
        <button>Save</button>
      </>,
    );

    const button = screen.getByRole('button', { name: 'Save' });
    const textNode = document.createTextNode('outside');

    fireEvent.pointerOver(button);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Save');

    fireEvent.pointerOut(button, { relatedTarget: textNode });

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('NAV-043: safely handles a pointer-out event targeting the document', () => {
    render(
      <>
        <NavTooltips />
        <button>Save</button>
      </>,
    );

    const button = screen.getByRole('button', { name: 'Save' });

    fireEvent.pointerOver(button);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Save');

    fireEvent.pointerOut(document, { relatedTarget: document.body });

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it.each([
    ['NAV-044', 'Add', 'Add'],
    ['NAV-045', 'Proceed order', 'Proceed order'],
    ['NAV-046', 'Checkout', 'Checkout'],
    ['NAV-047', 'Track shipment', 'Track'],
    ['NAV-048', 'Logout', 'Logout'],
    ['NAV-049', 'Sign in', 'Sign in'],
    ['NAV-050', 'Print receipt', 'Print'],
    ['NAV-051', 'Back', 'Back'],
    ['NAV-052', 'Home', 'Home'],
    ['NAV-053', 'Order now', 'Order'],
    ['NAV-054', 'View menu', 'Menu'],
    ['NAV-055', 'Order again', 'Order again'],
    ['NAV-056', 'Close panel', 'Close'],
    ['NAV-057', 'Edit order', 'Edit'],
    ['NAV-058', 'Create account', 'Submit'],
    ['NAV-059', 'Send reset link', 'Reset password'],
    ['NAV-060', 'Place order', 'Confirm'],
    ['NAV-061', 'Go back to menu', 'Back'],
    ['NAV-062', 'Remove item', 'Remove'],
    ['NAV-063', 'Sign up', 'Sign in'],
  ])('%s: maps button label "%s" to "%s"', (_id, label, expected) => {
    expectTooltip(
      <button>{label}</button>,
      'button',
      label,
      expected,
    );
  });

  it('NAV-064: displays Action for a button without a label', () => {
    const { container } = render(
      <>
        <NavTooltips />
        <button />
      </>,
    );

    fireEvent.pointerOver(container.querySelector('button')!);

    expect(screen.getByRole('tooltip')).toHaveTextContent('Action');
  });

  it('NAV-065: displays Home for a link with an empty href', () => {
    const { container } = render(
      <>
        <NavTooltips />
        <a href="" />
      </>,
    );

    fireEvent.pointerOver(container.querySelector('a')!);

    expect(screen.getByRole('tooltip')).toHaveTextContent('Home');
  });

  it('NAV-066: displays Open for an unknown link without text', () => {
    const { container } = render(
      <>
        <NavTooltips />
        <a href="/help-centre" />
      </>,
    );

    fireEvent.pointerOver(container.querySelector('a')!);

    expect(screen.getByRole('tooltip')).toHaveTextContent('Open');
  });

  it('NAV-067: positions the tooltip below controls inside a header', () => {
    render(
      <>
        <NavTooltips />
        <header>
          <button>Save</button>
        </header>
      </>,
    );

    fireEvent.pointerOver(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByRole('tooltip')).toHaveClass('nav-tooltip-bottom');
  });

  it('NAV-068: positions the tooltip above controls outside a header', () => {
    render(
      <>
        <NavTooltips />
        <button>Save</button>
      </>,
    );

    fireEvent.pointerOver(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByRole('tooltip')).toHaveClass('nav-tooltip-top');
  });

it('NAV-069: handles a whitespace-only button label', () => {
  const { container } = render(
    <>
      <NavTooltips />
      <button>{'   '}</button>
    </>,
  );

  fireEvent.pointerOver(container.querySelector('button')!);

  expect(screen.getByRole('tooltip')).toHaveTextContent('Action');
});

it('NAV-070: recognises Proceed Order regardless of case', () => {
  expectTooltip(
    <button>PROCEED ORDER</button>,
    'button',
    'PROCEED ORDER',
    'Proceed order',
  );
});

it('NAV-071: handles an input button with an empty value', () => {
  const { container } = render(
    <>
      <NavTooltips />
      <input type="button" value="" />
    </>,
  );

  fireEvent.pointerOver(container.querySelector('input')!);

  expect(screen.getByRole('tooltip')).toHaveTextContent('Action');
});

it('NAV-072: handles a role button without text', () => {
  const { container } = render(
    <>
      <NavTooltips />
      <div role="button" />
    </>,
  );

  fireEvent.pointerOver(container.querySelector('[role="button"]')!);

  expect(screen.getByRole('tooltip')).toHaveTextContent('Action');
});it('NAV-073: maps Track your order to Track order', () => {
  expectTooltip(
    <button>Track your order</button>,
    'button',
    'Track your order',
    'Track order',
  );
});

it('NAV-074: safely ignores pointerover events targeting document', () => {
  render(<NavTooltips />);

  fireEvent.pointerOver(document);

  expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
});

});
