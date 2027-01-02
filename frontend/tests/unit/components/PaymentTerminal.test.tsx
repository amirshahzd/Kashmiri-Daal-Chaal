import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  act,
} from '@testing-library/react';
import { PaymentTerminal } from '@/components/PaymentTerminal';

// Mock currency formatting so tests do not depend on the data module.
vi.mock('@/lib/data', () => ({
  formatPKR: (amount: number) => `Rs ${amount.toLocaleString('en-US')}`,
}));

// Keep icon rendering out of these component behaviour tests.
vi.mock('lucide-react', () => ({
  Lock: () => <span aria-hidden="true">Lock</span>,
  CreditCard: () => <span aria-hidden="true">Card</span>,
  CheckCircle2: () => <span aria-hidden="true">Approved</span>,
}));

const onCancelMock = vi.fn();
const onPaidMock = vi.fn();

function renderPaymentTerminal() {
  return render(
    <PaymentTerminal
      amount={2500}
      orderRef="KDC-TEST-001"
      onCancel={onCancelMock}
      onPaid={onPaidMock}
    />,
  );
}
function enterCardNumber(value: string) {
  fireEvent.change(screen.getByLabelText(/card number/i), {
    target: { value },
  });
}
function futureExpiry() {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = String(date.getFullYear() + 1).slice(-2);

  return `${month}/${year}`;
}

function enterValidCardDetails(cvv = '123') {
  fireEvent.change(screen.getByLabelText(/name on card/i), {
    target: { value: 'Test Customer' },
  });

  enterCardNumber('4242424242424242');

  fireEvent.change(screen.getByLabelText(/expiry/i), {
    target: { value: futureExpiry() },
  });

  fireEvent.change(screen.getByLabelText(/cvv/i), {
    target: { value: cvv },
  });
}
beforeEach(() => {
  vi.useFakeTimers();
  onCancelMock.mockClear();
  onPaidMock.mockClear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('PaymentTerminal - Initial display', () => {
  it('PAY-001: displays the payment dialog', () => {
    renderPaymentTerminal();

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', {
      name: /bank card payment/i,
    })).toBeInTheDocument();
  });

  it('PAY-002: displays the correct order reference', () => {
    renderPaymentTerminal();

    expect(screen.getByText(/KDC-TEST-001/)).toBeInTheDocument();
  });

  it('PAY-003: displays the formatted payment amount', () => {
    renderPaymentTerminal();

    expect(screen.getByText('Rs 2,500')).toBeInTheDocument();
  });

  it('PAY-004: displays all required card fields and buttons', () => {
    renderPaymentTerminal();

    expect(screen.getByLabelText(/name on card/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/card number/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/expiry/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/cvv/i)).toBeInTheDocument();

    expect(screen.getByRole('button', {
      name: /cancel/i,
    })).toBeInTheDocument();

    expect(screen.getByRole('button', {
      name: /pay/i,
    })).toBeInTheDocument();
  });
});

describe('PaymentTerminal - Card details', () => {
  it('PAY-005: displays an error when cardholder name is empty', () => {
    renderPaymentTerminal();

    fireEvent.click(screen.getByRole('button', { name: /pay/i }));

    expect(screen.getByText('Enter the name on the card')).toBeInTheDocument();
  });

  it('PAY-006: rejects a cardholder name shorter than 3 characters', () => {
    renderPaymentTerminal();

    fireEvent.change(screen.getByLabelText(/name on card/i), {
      target: { value: 'AB' },
    });

    fireEvent.click(screen.getByRole('button', { name: /pay/i }));

    expect(screen.getByText('Enter the name on the card')).toBeInTheDocument();
  });

  it('PAY-007: displays the generic card brand initially', () => {
    renderPaymentTerminal();

    expect(screen.getByText('Card', { selector: 'p' })).toBeInTheDocument();
  });

  it('PAY-008: detects Visa cards', () => {
    renderPaymentTerminal();

    enterCardNumber('4242424242424242');

    expect(screen.getByText('Visa')).toBeInTheDocument();
  });

  it('PAY-009: detects Mastercard cards', () => {
    renderPaymentTerminal();

    enterCardNumber('5555555555554444');

    expect(screen.getByText('Mastercard')).toBeInTheDocument();
  });

  it('PAY-010: detects American Express cards', () => {
    renderPaymentTerminal();

    enterCardNumber('378282246310005');

    expect(screen.getByText('Amex')).toBeInTheDocument();
  });

  it('PAY-011: detects an unknown card brand', () => {
    renderPaymentTerminal();

    enterCardNumber('6011111111111117');

    expect(screen.getByText('Card', { selector: 'p' })).toBeInTheDocument();
  });

  it('PAY-012: formats card numbers into groups of four digits', () => {
    renderPaymentTerminal();

    enterCardNumber('4242424242424242');

    expect(screen.getByText('4242 4242 4242 4242', {selector: 'p.mt-3', }),
    ).toBeInTheDocument();
    });

  it('PAY-013: limits card numbers to 16 digits', () => {
    renderPaymentTerminal();

    enterCardNumber('42424242424242429999');

expect(
  screen.getByText('4242 4242 4242 4242', {
    selector: 'p.mt-3',
  }),
).toBeInTheDocument();  });

  it('PAY-014: formats expiry input as MM/YY', () => {
    renderPaymentTerminal();

    fireEvent.change(screen.getByLabelText(/expiry/i), {
      target: { value: '1229' },
    });

    expect(screen.getByLabelText(/expiry/i)).toHaveValue('12/29');
  });
});

describe('PaymentTerminal - Input validation and sanitisation', () => {
  it('PAY-015: rejects an invalid expiry format', () => {
    renderPaymentTerminal();
    enterValidCardDetails();

    fireEvent.change(screen.getByLabelText(/expiry/i), {
      target: { value: '122' },
    });

    fireEvent.click(screen.getByRole('button', { name: /pay/i }));

    expect(screen.getByText('Enter expiry as MM/YY')).toBeInTheDocument();
  });

  it('PAY-016: rejects expiry month 00', () => {
    renderPaymentTerminal();
    enterValidCardDetails();

    fireEvent.change(screen.getByLabelText(/expiry/i), {
      target: { value: '0029' },
    });

    fireEvent.click(screen.getByRole('button', { name: /pay/i }));

    expect(screen.getByText('Invalid expiry month')).toBeInTheDocument();
  });

  it('PAY-017: rejects expiry month 13', () => {
    renderPaymentTerminal();
    enterValidCardDetails();

    fireEvent.change(screen.getByLabelText(/expiry/i), {
      target: { value: '1329' },
    });

    fireEvent.click(screen.getByRole('button', { name: /pay/i }));

    expect(screen.getByText('Invalid expiry month')).toBeInTheDocument();
  });

  it('PAY-018: rejects an expired card', () => {
    renderPaymentTerminal();
    enterValidCardDetails();

    const date = new Date();
    const pastMonth = date.getMonth() === 0 ? 12 : date.getMonth();
    const pastYear = date.getMonth() === 0
      ? date.getFullYear() - 1
      : date.getFullYear();

    const expiry = `${String(pastMonth).padStart(2, '0')}/${String(pastYear).slice(-2)}`;

    fireEvent.change(screen.getByLabelText(/expiry/i), {
      target: { value: expiry },
    });

    fireEvent.click(screen.getByRole('button', { name: /pay/i }));

    expect(screen.getByText('Card has expired')).toBeInTheDocument();
  });

  it('PAY-019: rejects a CVV containing fewer than three digits', () => {
    renderPaymentTerminal();
    enterValidCardDetails('12');

    fireEvent.click(screen.getByRole('button', { name: /pay/i }));

    expect(screen.getByText('Enter a valid CVV')).toBeInTheDocument();
  });

  it('PAY-020: accepts a three-digit CVV', () => {
    renderPaymentTerminal();
    enterValidCardDetails('123');

    fireEvent.click(screen.getByRole('button', { name: /pay/i }));

    expect(screen.queryByText('Enter a valid CVV')).not.toBeInTheDocument();
    expect(screen.getByText('Contacting payment network…')).toBeInTheDocument();
  });

  it('PAY-021: accepts a four-digit CVV', () => {
    renderPaymentTerminal();
    enterValidCardDetails('1234');

    fireEvent.click(screen.getByRole('button', { name: /pay/i }));

    expect(screen.queryByText('Enter a valid CVV')).not.toBeInTheDocument();
    expect(screen.getByText('Contacting payment network…')).toBeInTheDocument();
  });

  it('PAY-022: removes letters from the card number', () => {
    renderPaymentTerminal();

    enterCardNumber('4242abcd4242efgh4242ijkl4242');

    expect(
      screen.getByText('4242 4242 4242 4242', {
        selector: 'p.mt-3',
      }),
    ).toBeInTheDocument();
  });

  it('PAY-023: removes letters from the CVV', () => {
    renderPaymentTerminal();

    fireEvent.change(screen.getByLabelText(/cvv/i), {
      target: { value: '12a3b' },
    });

    expect(screen.getByLabelText(/cvv/i)).toHaveValue('123');
  });

  it('PAY-024: limits CVV to four digits', () => {
    renderPaymentTerminal();

    fireEvent.change(screen.getByLabelText(/cvv/i), {
      target: { value: '123456' },
    });

    expect(screen.getByLabelText(/cvv/i)).toHaveValue('1234');
  });
});

describe('PaymentTerminal - Payment workflow', () => {
  it('PAY-025: displays the processing screen after valid submission', () => {
    renderPaymentTerminal();
    enterValidCardDetails();

    fireEvent.click(screen.getByRole('button', { name: /pay/i }));

    expect(
      screen.getByText('Contacting payment network…'),
    ).toBeInTheDocument();
  });


it('PAY-026: hides Pay and Cancel buttons during processing', () => {
  renderPaymentTerminal();
  enterValidCardDetails();

  fireEvent.click(screen.getByRole('button', { name: /pay/i }));

  expect(
    screen.getByText('Contacting payment network…'),
  ).toBeInTheDocument();

  expect(
    screen.queryByRole('button', { name: /cancel/i }),
  ).not.toBeInTheDocument();

  expect(
    screen.queryByRole('button', { name: /pay/i }),
  ).not.toBeInTheDocument();
});

  it('PAY-027: displays the approved screen after processing', async () => {
    renderPaymentTerminal();
    enterValidCardDetails();

    fireEvent.click(screen.getByRole('button', { name: /pay/i }));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1800);
    });

    expect(screen.getByText('Payment approved')).toBeInTheDocument();
  });

  it('PAY-028: calls onPaid with the correct card details', async () => {
    renderPaymentTerminal();
    enterValidCardDetails();

    fireEvent.click(screen.getByRole('button', { name: /pay/i }));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2700);
    });

    expect(onPaidMock).toHaveBeenCalledTimes(1);

    expect(onPaidMock).toHaveBeenCalledWith({
      brand: 'Visa',
      last4: '4242',
      holderName: 'Test Customer',
    });
  });

  it('PAY-029: calls onCancel when Cancel is clicked', () => {
    renderPaymentTerminal();

    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));

    expect(onCancelMock).toHaveBeenCalledTimes(1);
  });

  it('PAY-030: allows corrected card details to be submitted', () => {
    renderPaymentTerminal();

    fireEvent.click(screen.getByRole('button', { name: /pay/i }));

    expect(
      screen.getByText('Enter the name on the card'),
    ).toBeInTheDocument();

    enterValidCardDetails();

    fireEvent.click(screen.getByRole('button', { name: /pay/i }));

    expect(
      screen.getByText('Contacting payment network…'),
    ).toBeInTheDocument();

    expect(
      screen.queryByText('Enter the name on the card'),
    ).not.toBeInTheDocument();
  });
});

it('PAY-031: rejects a card number shorter than 13 digits', () => {
  renderPaymentTerminal();

  enterValidCardDetails();
  enterCardNumber('424242424242');

  fireEvent.click(screen.getByRole('button', { name: /pay/i }));

  expect(screen.getByText('Enter a valid card number')).toBeInTheDocument();
});

it('PAY-032: processes a valid Mastercard requiring Luhn subtraction', () => {
  renderPaymentTerminal();

  fireEvent.change(screen.getByLabelText(/name on card/i), {
    target: { value: 'Test Customer' },
  });
  enterCardNumber('5555555555554444');

  fireEvent.change(screen.getByLabelText(/expiry/i), {
    target: { value: futureExpiry() },
  });
  fireEvent.change(screen.getByLabelText(/cvv/i), {
    target: { value: '123' },
  });

  fireEvent.click(screen.getByRole('button', { name: /pay/i }));

  expect(screen.getByText(/contacting payment network/i)).toBeInTheDocument();
});

it('PAY-033: displays expiry without a slash when two digits are entered', () => {
  renderPaymentTerminal();

  const expiryInput = screen.getByLabelText(/expiry/i);

  fireEvent.change(expiryInput, {
    target: { value: '12' },
  });

  expect(expiryInput).toHaveValue('12');
});

it('PAY-034: rejects a card number with an invalid Luhn checksum', () => {
  renderPaymentTerminal();

  enterValidCardDetails();
  enterCardNumber('4242424242424241');

  fireEvent.click(screen.getByRole('button', { name: /pay/i }));

  expect(screen.getByText('Enter a valid card number')).toBeInTheDocument();
});
