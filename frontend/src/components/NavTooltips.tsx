'use client';
import React, { useEffect, useState } from 'react';
const ACTION_SELECTOR =
  'a[href], button, [role="button"], input[type="submit"], input[type="button"]';
type TooltipState = {
  text: string;
  left: number;
  top: number;
  placement: 'top' | 'bottom';
};

function actionTipForButton(label: string): string {
  const t = label.replace(/\s+/g, ' ').trim();
  if (!t) return 'Action';

  if (/^add$/i.test(t)) return 'Add';
  if (/add to cart/i.test(t)) return 'Add to cart';
  if (/proceed order/i.test(t)) return 'Proceed order';
  if (/checkout/i.test(t)) return 'Checkout';
  if (/track your order/i.test(t)) return 'Track order';
  if (/track/i.test(t)) return 'Track';
  if (/logout|sign out/i.test(t)) return 'Logout';
  if (/sign in|sign up/i.test(t)) return 'Sign in';
  if (/print/i.test(t)) return 'Print';
  if (/^back$/i.test(t) || /^\u2190 back/i.test(t)) return 'Back';
  if (/^home$/i.test(t)) return 'Home';
  if (/order now/i.test(t)) return 'Order';
  if (/view menu|full menu|open full/i.test(t)) return 'Menu';
  if (/order again/i.test(t)) return 'Order again';
  if (/close/i.test(t)) return 'Close';
  if (/save/i.test(t)) return 'Save';
  if (/delete/i.test(t)) return 'Delete';
  if (/edit|amend/i.test(t)) return 'Edit';
  if (/submit|create account/i.test(t)) return 'Submit';
  if (/send reset/i.test(t)) return 'Reset password';
  if (/pay by card|pay now/i.test(t)) return 'Pay';
  if (/place order|confirm/i.test(t)) return 'Confirm';
  if (/go back/i.test(t)) return 'Back';
  if (/remove/i.test(t)) return 'Remove';

  const words = t.split(' ').filter(Boolean);
  if (words.length <= 3 && t.length <= 24) return t;
  return words.slice(0, 2).join(' ');
}

function actionTipForLink(href: string, label: string): string {
  const t = label.replace(/\s+/g, ' ').trim();

  if (href.startsWith('mailto:')) return 'Email';
  if (href.startsWith('tel:')) return 'Call';
  if (href.startsWith('http') || href.startsWith('//')) return 'Open';

  if (href === '/' || href === '') return 'Home';
  if (href.startsWith('/menu/') || /^\/menu\/.+/.test(href)) return 'View';
  if (href === '/menu' || href.startsWith('/menu?')) return 'Menu';
  if (href.startsWith('/order')) return 'Order';
  if (href.startsWith('/cart')) return 'Cart';
  if (href.startsWith('/checkout')) return 'Checkout';
  if (href.startsWith('/account')) return 'Account';
  if (href.startsWith('/admin')) return 'Admin';
  if (href.startsWith('/track')) return 'Track';
  if (href.startsWith('/receipt')) return 'Receipt';
  if (href.startsWith('/driver')) return 'Driver';

  if (t && t.length <= 18) return t;
  if (t) return actionTipForButton(t);
  return 'Open';
}

function inferTooltip(el: HTMLElement): string | null {
  if (el.closest('[data-no-tooltip]')) return null;

  // Explicit tooltips are handled by the existing CSS.
  if (el.hasAttribute('data-tooltip')) return null;

  const aria = el.getAttribute('aria-label')?.trim();

  if (aria) {
    if (/previous page|go back/i.test(aria)) return 'Back';
    if (/home page|go to home/i.test(aria)) return 'Home';
    if (/cart/i.test(aria)) return 'Cart';

    if (/dark mode|light mode/i.test(aria)) {
      return /light/i.test(aria) ? 'Light mode' : 'Dark mode';
    }

    if (/open menu|close menu|navigation menu/i.test(aria)) {
      return /close/i.test(aria) ? 'Close' : 'Menu';
    }

    if (aria.length <= 18) return aria;
    return actionTipForButton(aria);
  }

  if (el instanceof HTMLAnchorElement) {
    const href = el.getAttribute('href') || '';
    const label = (el.textContent || '').replace(/\s+/g, ' ').trim();
    return actionTipForLink(href, label);
  }

  if (
    el instanceof HTMLButtonElement ||
    el.getAttribute('role') === 'button' ||
    (el instanceof HTMLInputElement &&
      (el.type === 'submit' || el.type === 'button'))
  ) {
    const label =
      el instanceof HTMLInputElement
        ? (el.value || '').trim()
        : (el.textContent || '').replace(/\s+/g, ' ').trim();

    return actionTipForButton(label || 'Action');
  }

  return null;
}

export function NavTooltips() {
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  useEffect(() => {
    function showTooltip(target: EventTarget | null) {
      if (!(target instanceof Element)) return;

      const control = target.closest(ACTION_SELECTOR);
      if (!(control instanceof HTMLElement)) return;

      const text = inferTooltip(control);
      if (!text) {
        setTooltip(null);
        return;
      }

      const rect = control.getBoundingClientRect();
      const placement = control.closest('header') ? 'bottom' : 'top';

      setTooltip({
        text,
        left: Math.max(8, Math.min(rect.left + rect.width / 2, window.innerWidth - 8)),
        top: placement === 'bottom' ? rect.bottom + 10 : rect.top - 10,
        placement,
      });
    }

    function hideTooltip(event: Event) {
      const relatedTarget = (event as PointerEvent | FocusEvent).relatedTarget;

      if (relatedTarget instanceof Node) {
        const nextControl =
          relatedTarget instanceof Element
            ? relatedTarget.closest(ACTION_SELECTOR)
            : null;

        const currentControl =
          event.target instanceof Element
            ? event.target.closest(ACTION_SELECTOR)
            : null;

        if (currentControl && currentControl === nextControl) return;
      }

      setTooltip(null);
    }

    function handlePointerOver(event: PointerEvent) {
      showTooltip(event.target);
    }

    function handlePointerOut(event: PointerEvent) {
      hideTooltip(event);
    }

    function handleFocusIn(event: FocusEvent) {
      showTooltip(event.target);
    }

    function handleFocusOut(event: FocusEvent) {
      hideTooltip(event);
    }

    document.addEventListener('pointerover', handlePointerOver);
    document.addEventListener('pointerout', handlePointerOut);
    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);

    return () => {
      document.removeEventListener('pointerover', handlePointerOver);
      document.removeEventListener('pointerout', handlePointerOut);
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
    };
  }, []);

  if (!tooltip) return null;

  return (
    <div
      className={`nav-tooltip-overlay nav-tooltip-${tooltip.placement}`}
      role="tooltip"
      style={{
        left: tooltip.left,
        top: tooltip.top,
      }}
    >
      {tooltip.text}
    </div>
  );
}