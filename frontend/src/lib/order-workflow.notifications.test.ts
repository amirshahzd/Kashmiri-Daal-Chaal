
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  NOTIFY_KEY,
  notificationsForRole,
  unreadNotificationsForRole,
  pushOrderNotification,
  readNotifications,
} from './order-workflow';

const validNote = {
  id: 'n-1734000000000-abc12',
  orderId: 'ORD-1001',
  title: 'Order ready',
  body: 'Order is ready for delivery',
  roles: ['manager', 'admin'],
  createdAt: '2026-12-07T10:30:00.000Z',
  readBy: [],
};

function makeNote(overrides: Record<string, unknown> = {}) {
  return { ...validNote, ...overrides };
}
function storeNotifications(notes: unknown[]) {
  store(notes);
}

function store(value: unknown) {
  localStorage.setItem(NOTIFY_KEY, JSON.stringify(value));
}

function readStoredRaw() {
  return localStorage.getItem(NOTIFY_KEY);
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('readNotifications — Group A', () => {
  describe('A1 — Storage and JSON handling', () => {
    it('NOT-UT-001: returns an empty array when the storage key is missing', () => {
      expect(readNotifications()).toEqual([]);
    });

    it('NOT-UT-002: returns an empty array when storage contains an empty array', () => {
      store([]);
      expect(readNotifications()).toEqual([]);
    });

    it('NOT-UT-003: returns an empty array for malformed JSON without crashing', () => {
      localStorage.setItem(NOTIFY_KEY, '{invalid json');
      expect(readNotifications()).toEqual([]);
    });

    it('NOT-UT-004: returns an empty array when JSON contains an object instead of an array', () => {
      store({ notification: validNote });
      expect(readNotifications()).toEqual([]);
    });

    it('NOT-UT-005: returns an empty array when JSON contains a string', () => {
      store('not an array');
      expect(readNotifications()).toEqual([]);
    });

    it('NOT-UT-006: reports a storage read error instead of swallowing it', () => {
      const error = new Error('Storage read failed');
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw error;
      });

      expect(() => readNotifications()).toThrow(error);
    });

    it('NOT-UT-007: returns an empty array during SSR without accessing storage', () => {
      const getItem = vi.spyOn(Storage.prototype, 'getItem');
      vi.stubGlobal('window', undefined);

      expect(readNotifications()).toEqual([]);
      expect(getItem).not.toHaveBeenCalled();
    });

    it('NOT-UT-008: reads valid stored notifications without mutating storage', () => {
      store([validNote]);
      const original = readStoredRaw();
      const setItem = vi.spyOn(Storage.prototype, 'setItem');

      expect(readNotifications()).toEqual([validNote]);
      expect(readStoredRaw()).toBe(original);
      expect(setItem).not.toHaveBeenCalled();
    });
  });

  describe('A2 — Required record structure', () => {
    it('NOT-UT-009: accepts a record containing all seven required fields', () => {
      expect(readAfterStore([validNote])).toEqual([validNote]);
    });

    it.each([
      ['id', 'NOT-UT-010'],
      ['orderId', 'NOT-UT-011'],
      ['title', 'NOT-UT-012'],
      ['body', 'NOT-UT-013'],
      ['roles', 'NOT-UT-014'],
      ['createdAt', 'NOT-UT-015'],
      ['readBy', 'NOT-UT-016'],
    ])('%s missing is rejected (%s)', (field) => {
      const note = makeNote();
      delete (note as Record<string, unknown>)[field];
      expect(readAfterStore([note])).toEqual([]);
    });

    it('NOT-UT-017: rejects a record containing a field with the wrong data type', () => {
      expect(readAfterStore([makeNote({ roles: 'manager' })])).toEqual([]);
    });

    it('NOT-UT-018: filters an invalid record while retaining a valid record', () => {
      const invalid = makeNote({ title: 123 });
      expect(readAfterStore([invalid, validNote])).toEqual([validNote]);
    });
  });

  describe('A3 — Text validation and normalisation', () => {
    it('NOT-UT-019: trims surrounding whitespace from the ID', () => {
      expect(readAfterStore([makeNote({ id: '  n-1734000000000-abc12  ' })])[0]?.id)
        .toBe(validNote.id);
    });

    it('NOT-UT-020: trims surrounding whitespace from orderId', () => {
      expect(readAfterStore([makeNote({ orderId: '  ORD-1001  ' })])[0]?.orderId)
        .toBe('ORD-1001');
    });

    it('NOT-UT-021: trims surrounding whitespace from title', () => {
      expect(readAfterStore([makeNote({ title: '  Order ready  ' })])[0]?.title)
        .toBe('Order ready');
    });

    it('NOT-UT-022: trims surrounding whitespace from body', () => {
      expect(readAfterStore([makeNote({ body: '  Ready for delivery  ' })])[0]?.body)
        .toBe('Ready for delivery');
    });

    it('NOT-UT-023: rejects an ID that is blank after trimming', () => {
      expect(readAfterStore([makeNote({ id: '   ' })])).toEqual([]);
    });

    it('NOT-UT-024: rejects an orderId that is blank after trimming', () => {
      expect(readAfterStore([makeNote({ orderId: '   ' })])).toEqual([]);
    });

    it('NOT-UT-025: rejects a title that is blank after trimming', () => {
      expect(readAfterStore([makeNote({ title: '   ' })])).toEqual([]);
    });

    it('NOT-UT-026: rejects a body that is blank after trimming', () => {
      expect(readAfterStore([makeNote({ body: '   ' })])).toEqual([]);
    });

    it('NOT-UT-027: preserves internal whitespace in text fields', () => {
      const note = makeNote({
        orderId: ' ORD  1001 ',
        title: ' Order   ready ',
        body: ' Ready   for delivery ',
      });

      expect(readAfterStore([note])[0]).toMatchObject({
        orderId: 'ORD  1001',
        title: 'Order   ready',
        body: 'Ready   for delivery',
      });
    });
  });

  describe('A4 — Recipient and readBy role validation', () => {
    it('NOT-UT-028: accepts all supported staff roles', () => {
      const roles = ['admin', 'manager', 'kitchen', 'cashier', 'delivery', 'employee'];
      expect(readAfterStore([makeNote({ roles })])[0]?.roles).toEqual(roles);
    });

    it('NOT-UT-029: normalises uppercase role names to lowercase', () => {
      expect(readAfterStore([makeNote({ roles: ['MANAGER', 'KITCHEN'] })])[0]?.roles)
        .toEqual(['manager', 'kitchen']);
    });

    it('NOT-UT-030: trims surrounding whitespace from role names', () => {
      expect(readAfterStore([makeNote({ roles: [' manager ', ' kitchen '] })])[0]?.roles)
        .toEqual(['manager', 'kitchen']);
    });

    it('NOT-UT-031: normalises owner to admin in recipient roles', () => {
      expect(readAfterStore([makeNote({ roles: ['owner'] })])[0]?.roles)
        .toEqual(['admin']);
    });

    it('NOT-UT-032: removes duplicate roles after normalisation', () => {
      expect(readAfterStore([makeNote({ roles: ['manager', ' MANAGER ', 'owner', 'admin'] })])[0]?.roles)
        .toEqual(['manager', 'admin']);
    });

    it('NOT-UT-033: rejects a record containing an unsupported recipient role', () => {
      expect(readAfterStore([makeNote({ roles: ['manager', 'supervisor'] })])).toEqual([]);
    });

    it('NOT-UT-034: rejects a record with an empty recipient roles array', () => {
      expect(readAfterStore([makeNote({ roles: [] })])).toEqual([]);
    });

    it('NOT-UT-035: rejects a record containing a non-string recipient role', () => {
      expect(readAfterStore([makeNote({ roles: ['manager', 123] })])).toEqual([]);
    });

    it('NOT-UT-036: accepts an empty readBy array', () => {
      expect(readAfterStore([makeNote({ readBy: [] })])).toHaveLength(1);
    });

    it('NOT-UT-037: accepts supported readBy roles that are recipients', () => {
      expect(readAfterStore([makeNote({ roles: ['manager'], readBy: ['manager'] })])[0]?.readBy)
        .toEqual(['manager']);
    });

    it('NOT-UT-038: normalises owner to admin in readBy', () => {
      expect(readAfterStore([makeNote({ roles: ['admin'], readBy: ['owner'] })])[0]?.readBy)
        .toEqual(['admin']);
    });

    it('NOT-UT-039: rejects readBy roles that are not recipients', () => {
      expect(readAfterStore([makeNote({ roles: ['manager'], readBy: ['kitchen'] })])).toEqual([]);
    });

    it('NOT-UT-040: rejects an unsupported readBy role', () => {
      expect(readAfterStore([makeNote({ roles: ['manager'], readBy: ['supervisor'] })])).toEqual([]);
    });

    it('NOT-UT-041: removes duplicate readBy roles after normalisation', () => {
      expect(readAfterStore([makeNote({
        roles: ['admin'],
        readBy: ['owner', 'admin'],
      })])[0]?.readBy).toEqual(['admin']);
    });

    it('NOT-UT-042: normalises mixed-case and whitespace-padded roles in roles and readBy', () => {
      expect(readAfterStore([makeNote({
        roles: [' MANAGER ', 'OWNER'],
        readBy: [' manager ', 'ADMIN'],
      })])[0]).toMatchObject({
        roles: ['manager', 'admin'],
        readBy: ['manager', 'admin'],
      });
    });
  });

  describe('A5 — ID format and duplicate handling', () => {
    it('NOT-UT-043: accepts an ID matching the notification ID generator format', () => {
      expect(readAfterStore([validNote])).toHaveLength(1);
    });

    it('NOT-UT-044: rejects an ID with an incorrect prefix', () => {
      expect(readAfterStore([makeNote({ id: 'x-1734000000000-abc12' })])).toEqual([]);
    });

    it('NOT-UT-045: rejects an ID with an invalid timestamp component', () => {
      expect(readAfterStore([makeNote({ id: 'n-not-a-timestamp-abc12' })])).toEqual([]);
    });

    it('NOT-UT-046: rejects an ID with characters outside the generated base36 suffix format', () => {
      expect(readAfterStore([makeNote({ id: 'n-1734000000000-ABC!?' })])).toEqual([]);
    });

    it('NOT-UT-047: retains the first stored record when IDs are duplicated', () => {
      const first = makeNote({ title: 'First record' });
      const second = makeNote({ title: 'Second record' });

      expect(readAfterStore([first, second])).toEqual([first]);
    });

    it('NOT-UT-048: filters duplicate IDs before chronological sorting', () => {
      const first = makeNote({
        title: 'First original',
        createdAt: '2026-12-06T10:00:00.000Z',
      });
      const duplicate = makeNote({
        title: 'Later duplicate',
        createdAt: '2026-12-07T10:00:00.000Z',
      });

      expect(readAfterStore([first, duplicate])[0]?.title).toBe('First original');
    });
  });

  describe('A6 — Timestamp validation and ordering', () => {
    it('NOT-UT-049: accepts a UTC timestamp ending in Z', () => {
      expect(readAfterStore([makeNote({ createdAt: '2026-12-07T10:30:00.000Z' })]))
        .toHaveLength(1);
    });

    it('NOT-UT-050: accepts a timestamp with a positive timezone offset', () => {
      expect(readAfterStore([makeNote({ createdAt: '2026-12-07T11:30:00+01:00' })]))
        .toHaveLength(1);
    });

    it('NOT-UT-051: accepts a timestamp with a negative timezone offset', () => {
      expect(readAfterStore([makeNote({ createdAt: '2026-12-07T05:30:00-05:00' })]))
        .toHaveLength(1);
    });

    it('NOT-UT-052: rejects a date-only value', () => {
      expect(readAfterStore([makeNote({ createdAt: '2026-12-07' })])).toEqual([]);
    });

    it('NOT-UT-053: rejects a date-time without an explicit timezone', () => {
      expect(readAfterStore([makeNote({ createdAt: '2026-12-07T10:30:00' })])).toEqual([]);
    });

    it('NOT-UT-054: rejects an invalid calendar date', () => {
      expect(readAfterStore([makeNote({ createdAt: '2026-02-30T10:30:00.000Z' })]))
        .toEqual([]);
    });

    it('NOT-UT-055: rejects an invalid timezone offset', () => {
      expect(readAfterStore([makeNote({ createdAt: '2026-12-07T10:30:00+25:00' })]))
        .toEqual([]);
    });

    it('NOT-UT-056: accepts a future timestamp', () => {
      expect(readAfterStore([makeNote({ createdAt: '2099-12-07T10:30:00.000Z' })]))
        .toHaveLength(1);
    });

    it('NOT-UT-057: returns notifications newest first', () => {
      const older = makeNote({
        id: 'n-1734000000001-old01',
        title: 'Older',
        createdAt: '2026-12-06T10:00:00.000Z',
      });
      const newer = makeNote({
        id: 'n-1734000000002-new01',
        title: 'Newer',
        createdAt: '2026-12-07T10:00:00.000Z',
      });

      expect(readAfterStore([older, newer]).map((note) => note.title))
        .toEqual(['Newer', 'Older']);
    });

    it('NOT-UT-058: sorts timezone offsets by their actual instant', () => {
      const laterInstant = makeNote({
        id: 'n-1734000000001-later',
        title: 'Later instant',
        createdAt: '2026-12-07T11:00:00+01:00',
      });
      const earlierInstant = makeNote({
        id: 'n-1734000000002-earlier',
        title: 'Earlier instant',
        createdAt: '2026-12-07T10:30:00Z',
      });

      expect(readAfterStore([laterInstant, earlierInstant]).map((note) => note.title))
        .toEqual(['Earlier instant', 'Later instant']);
    });

    it('NOT-UT-059: preserves original relative order for equal timestamps', () => {
      const first = makeNote({
        id: 'n-1734000000001-first',
        title: 'First',
      });
      const second = makeNote({
        id: 'n-1734000000002-second',
        title: 'Second',
      });

      expect(readAfterStore([first, second]).map((note) => note.title))
        .toEqual(['First', 'Second']);
    });

    it('NOT-UT-060: removes duplicate IDs before applying chronological sorting', () => {
      const firstOriginal = makeNote({
        title: 'Original duplicate',
        createdAt: '2026-12-06T10:00:00.000Z',
      });
      const duplicate = makeNote({
        title: 'Newer duplicate',
        createdAt: '2026-12-09T10:00:00.000Z',
      });
      const other = makeNote({
        id: 'n-1734000000001-other',
        title: 'Other notification',
        createdAt: '2026-12-07T10:00:00.000Z',
      });

      expect(readAfterStore([firstOriginal, duplicate, other]).map((note) => note.title))
        .toEqual(['Other notification', 'Original duplicate']);
    });
  });

  describe('A7 — Read-only behaviour', () => {
    it('NOT-UT-061: returns cleaned records without changing the stored JSON', () => {
      store([makeNote({ title: '  Trim me  ' }), makeNote({ id: 'bad-id' })]);
      const original = readStoredRaw();

      expect(readNotifications()[0]?.title).toBe('Trim me');
      expect(readStoredRaw()).toBe(original);
    });

    it('NOT-UT-062: returns normalised roles without changing stored role values', () => {
      store([makeNote({ roles: [' OWNER ', 'MANAGER'] })]);
      const original = readStoredRaw();

      expect(readNotifications()[0]?.roles).toEqual(['admin', 'manager']);
      expect(readStoredRaw()).toBe(original);
    });

    it('NOT-UT-063: returns sorted records without changing stored order', () => {
      const older = makeNote({
        id: 'n-1734000000001-older',
        createdAt: '2026-12-06T10:00:00.000Z',
      });
      const newer = makeNote({
        id: 'n-1734000000002-newer',
        createdAt: '2026-12-07T10:00:00.000Z',
      });
      store([older, newer]);
      const original = readStoredRaw();

      expect(readNotifications()[0]?.id).toBe(newer.id);
      expect(readStoredRaw()).toBe(original);
    });

    it('NOT-UT-064: returns deduplicated records without changing stored duplicates', () => {
      store([validNote, makeNote({ title: 'Duplicate record' })]);
      const original = readStoredRaw();

      expect(readNotifications()).toHaveLength(1);
      expect(readStoredRaw()).toBe(original);
    });

    it('NOT-UT-065: repeated reads return the same cleaned result without persistent modification', () => {
      store([makeNote({ title: '  Repeated read  ' })]);
      const original = readStoredRaw();

      const firstRead = readNotifications();
      const secondRead = readNotifications();

      expect(secondRead).toEqual(firstRead);
      expect(readStoredRaw()).toBe(original);
    });
  });
});

function readAfterStore(records: unknown[]) {
  store(records);
  return readNotifications();
}
const validPushInput = {
  orderId: 'ORD-1002',
  title: 'Order ready',
  body: 'Your order is ready',
  roles: ['manager'],
};

function expectRejectedPush(input: Record<string, unknown>) {
  store([validNote]);
  const originalStorage = readStoredRaw();
  const eventSpy = vi.spyOn(window, 'dispatchEvent');

  expect(() =>
    pushOrderNotification(
      input as Parameters<typeof pushOrderNotification>[0],
    ),
  ).toThrow();

  expect(readStoredRaw()).toBe(originalStorage);
  expect(eventSpy).not.toHaveBeenCalled();
}

describe('pushOrderNotification - Group B2: required input validation', () => {
  it.each([
    ['NOT-UT-077', 'missing orderId', {
      title: validPushInput.title,
      body: validPushInput.body,
      roles: validPushInput.roles,
    }],
    ['NOT-UT-078', 'empty orderId', { ...validPushInput, orderId: '' }],
    ['NOT-UT-079', 'whitespace-only orderId', { ...validPushInput, orderId: '   ' }],
    ['NOT-UT-080', 'missing title', {
      orderId: validPushInput.orderId,
      body: validPushInput.body,
      roles: validPushInput.roles,
    }],
    ['NOT-UT-081', 'empty title', { ...validPushInput, title: '' }],
    ['NOT-UT-082', 'whitespace-only title', { ...validPushInput, title: '   ' }],
    ['NOT-UT-083', 'missing body', {
      orderId: validPushInput.orderId,
      title: validPushInput.title,
      roles: validPushInput.roles,
    }],
    ['NOT-UT-084', 'empty body', { ...validPushInput, body: '' }],
    ['NOT-UT-085', 'whitespace-only body', { ...validPushInput, body: '   ' }],
    ['NOT-UT-086', 'numeric orderId', { ...validPushInput, orderId: 123 }],
    ['NOT-UT-087', 'numeric title', { ...validPushInput, title: 123 }],
    ['NOT-UT-088', 'numeric body', { ...validPushInput, body: 123 }],
  ])('%s rejects %s without changing storage or emitting an event', (_id, _case, input) => {
    expectRejectedPush(input);
  });
});
describe('pushOrderNotification - Notification Creation: Recipient Role Validation', () => {
  it('NOT-UT-089: accepts all six supported roles', () => {
    const roles = [
      'admin',
      'manager',
      'kitchen',
      'cashier',
      'delivery',
      'employee',
    ];

    const result = pushOrderNotification({
      ...validPushInput,
      roles,
    });

    expect(result.roles).toEqual(roles);

    const stored = JSON.parse(readStoredRaw() ?? '[]');
    expect(stored[0].roles).toEqual(roles);
  });

  it.each([
    ['NOT-UT-090', 'admin'],
    ['NOT-UT-091', 'manager'],
    ['NOT-UT-092', 'kitchen'],
    ['NOT-UT-093', 'cashier'],
    ['NOT-UT-094', 'delivery'],
    ['NOT-UT-095', 'employee'],
  ])('%s: accepts the individual role %s', (_id, role) => {
    const result = pushOrderNotification({
      ...validPushInput,
      roles: [role],
    });

    expect(result.roles).toEqual([role]);
  });

  it('NOT-UT-096: normalises owner to admin', () => {
    const result = pushOrderNotification({
      ...validPushInput,
      roles: ['owner'],
    });

    expect(result.roles).toEqual(['admin']);
  });

  it('NOT-UT-097: converts uppercase roles to lowercase', () => {
    const result = pushOrderNotification({
      ...validPushInput,
      roles: ['MANAGER'],
    });

    expect(result.roles).toEqual(['manager']);
  });

  it('NOT-UT-098: trims whitespace around roles', () => {
    const result = pushOrderNotification({
      ...validPushInput,
      roles: ['  kitchen  '],
    });

    expect(result.roles).toEqual(['kitchen']);
  });

  it('NOT-UT-099: removes duplicate roles', () => {
    const result = pushOrderNotification({
      ...validPushInput,
      roles: ['manager', 'manager', 'admin', 'admin'],
    });

    expect(result.roles).toEqual(['manager', 'admin']);
  });

  it('NOT-UT-100: rejects unsupported roles', () => {
    expectRejectedPush({
      ...validPushInput,
      roles: ['customer'],
    });
  });

  it('NOT-UT-101: rejects non-string roles', () => {
    expectRejectedPush({
      ...validPushInput,
      roles: [123],
    });
  });
});
describe('notificationsForRole - C1: Basic Role Visibility', () => {
  it.each([
    ['NOT-UT-142', 'admin'],
    ['NOT-UT-143', 'manager'],
    ['NOT-UT-144', 'kitchen'],
    ['NOT-UT-145', 'cashier'],
    ['NOT-UT-146', 'delivery'],
    ['NOT-UT-147', 'employee'],
  ])('%s: retrieves notifications addressed to %s', (testId, role) => {
    storeNotifications([makeNote({ roles: [role] })]);

    expect(notificationsForRole(role)).toHaveLength(1);
    expect(notificationsForRole(role)[0].roles).toContain(role);
  });

  it('NOT-UT-148: excludes notifications addressed to another role', () => {
    storeNotifications([makeNote({ roles: ['kitchen'] })]);

    expect(notificationsForRole('manager')).toEqual([]);
  });

  it('NOT-UT-149: returns all notifications matching the requested role', () => {
    storeNotifications([
      makeNote({ id: 'n-1734000000001-abc12' }),
      makeNote({ id: 'n-1734000000002-def34' }),
      makeNote({ id: 'n-1734000000003-ghi56' }),
    ]);

    expect(notificationsForRole('manager')).toHaveLength(3);
  });

  it('NOT-UT-150: returns only matching notifications from mixed recipients', () => {
    storeNotifications([
      makeNote({ id: 'n-1734000000001-abc12', roles: ['manager'] }),
      makeNote({ id: 'n-1734000000002-def34', roles: ['kitchen'] }),
      makeNote({ id: 'n-1734000000003-ghi56', roles: ['manager', 'cashier'] }),
    ]);

    const result = notificationsForRole('manager');

    expect(result).toHaveLength(2);
    expect(result.every((note) => note.roles.includes('manager'))).toBe(true);
  });

  it('NOT-UT-151: returns an empty array when no notifications match', () => {
    storeNotifications([makeNote({ roles: ['kitchen'] })]);

    expect(notificationsForRole('manager')).toEqual([]);
  });
});
describe('notificationsForRole - C2: Role Normalisation', () => {
  it('NOT-UT-152: maps owner to admin', () => {
    storeNotifications([makeNote({ roles: ['admin'] })]);

    expect(notificationsForRole('owner')).toHaveLength(1);
  });

  it('NOT-UT-153: retrieves notifications for admin', () => {
    storeNotifications([makeNote({ roles: ['admin'] })]);

    expect(notificationsForRole('admin')).toHaveLength(1);
  });

  it('NOT-UT-154: does not match uppercase roles', () => {
    storeNotifications([makeNote({ roles: ['manager'] })]);

    expect(notificationsForRole('MANAGER')).toEqual([]);
  });

  it('NOT-UT-155: does not match mixed-case roles', () => {
    storeNotifications([makeNote({ roles: ['manager'] })]);

    expect(notificationsForRole('Manager')).toEqual([]);
  });

  it('NOT-UT-156: does not match roles with leading whitespace', () => {
    storeNotifications([makeNote({ roles: ['manager'] })]);

    expect(notificationsForRole(' manager')).toEqual([]);
  });

  it('NOT-UT-157: does not match roles with trailing whitespace', () => {
    storeNotifications([makeNote({ roles: ['manager'] })]);

    expect(notificationsForRole('manager ')).toEqual([]);
  });

  it('NOT-UT-158: does not match roles with surrounding whitespace', () => {
    storeNotifications([makeNote({ roles: ['manager'] })]);

    expect(notificationsForRole(' manager ')).toEqual([]);
  });

  it('NOT-UT-159: returns an empty array when no notification matches', () => {
    storeNotifications([makeNote({ roles: ['cashier'] })]);

    expect(notificationsForRole('kitchen')).toEqual([]);
  });

  it('NOT-UT-160: retrieves notifications for a lowercase role', () => {
    storeNotifications([makeNote({ roles: ['manager'] })]);

    expect(notificationsForRole('manager')).toHaveLength(1);
  });

  it('NOT-UT-161: retrieves admin and owner notifications as admin', () => {
    storeNotifications([
      makeNote({ id: 'n-1734000000001-abc12', roles: ['admin'] }),
      makeNote({ id: 'n-1734000000002-def34', roles: ['owner'] }),
    ]);

    expect(notificationsForRole('admin')).toHaveLength(2);
  });
});
describe('notificationsForRole - C3: Invalid Role Arguments', () => {
  it.each([
    ['NOT-UT-162', 'undefined', undefined],
    ['NOT-UT-163', 'null', null],
    ['NOT-UT-164', 'number', 123],
    ['NOT-UT-165', 'object', {}],
  ])('%s: returns an empty array for a %s role argument', (testId, _type, role) => {
    storeNotifications([makeNote({ roles: ['manager'] })]);
    const originalStorage = readStoredRaw();

    const eventListener = vi.fn();
    window.addEventListener('kdc-order-notifications-change', eventListener);

    try {
      let result: ReturnType<typeof notificationsForRole> | undefined;

      expect(() => {
        result = notificationsForRole(role as string);
      }).not.toThrow();

      expect(result).toEqual([]);
      expect(readStoredRaw()).toBe(originalStorage);
      expect(eventListener).not.toHaveBeenCalled();
    } finally {
      window.removeEventListener('kdc-order-notifications-change', eventListener);
    }
  });
});
describe('notificationsForRole - C4: Stored Notification Filtering and Read Status', () => {
  it('NOT-UT-166: includes notifications addressed to the requested role', () => {
    storeNotifications([makeNote({ roles: ['manager'] })]);

    expect(notificationsForRole('manager')).toHaveLength(1);
  });

  it('NOT-UT-167: excludes notifications addressed to a different role', () => {
    storeNotifications([makeNote({ roles: ['cashier'] })]);

    expect(notificationsForRole('manager')).toEqual([]);
  });

  it('NOT-UT-168: includes notifications addressed to multiple roles including the requested role', () => {
    storeNotifications([makeNote({ roles: ['manager', 'admin'] })]);

    expect(notificationsForRole('manager')).toHaveLength(1);
  });

  it('NOT-UT-169: excludes notifications addressed to multiple roles without the requested role', () => {
    storeNotifications([makeNote({ roles: ['cashier', 'admin'] })]);

    expect(notificationsForRole('manager')).toEqual([]);
  });

  it('NOT-UT-170: includes matching notifications read by another role', () => {
    storeNotifications([
      makeNote({ roles: ['manager', 'admin'], readBy: ['admin'] }),
    ]);

    expect(notificationsForRole('manager')).toHaveLength(1);
  });

  it('NOT-UT-171: includes matching notifications already read by the requested role', () => {
    storeNotifications([
      makeNote({ roles: ['manager'], readBy: ['manager'] }),
    ]);

    expect(notificationsForRole('manager')).toHaveLength(1);
  });

  it('NOT-UT-172: returns only matching notifications from mixed stored records', () => {
    storeNotifications([
      makeNote({ id: 'n-1734000000001-abc12', roles: ['manager'] }),
      makeNote({ id: 'n-1734000000002-def34', roles: ['cashier'] }),
      makeNote({ id: 'n-1734000000003-ghi56', roles: ['manager', 'admin'] }),
    ]);

    expect(notificationsForRole('manager')).toHaveLength(2);
    expect(notificationsForRole('manager').every((note) =>
      note.roles.includes('manager'),
    )).toBe(true);
  });

  it('NOT-UT-173: excludes invalid stored records while retaining valid matching notifications', () => {
    storeNotifications([
      makeNote({ id: 'n-1734000000001-abc12', roles: ['manager'] }),
      makeNote({
        id: 'n-1734000000002-def34',
        roles: ['manager'],
        title: '   ',
      }),
    ]);

    const result = notificationsForRole('manager');

    expect(result).toHaveLength(1);
    expect(result[0].title).toBe('Order ready');
  });
});
describe('notificationsForRole - C5: Ordering and Read-only Behaviour', () => {
  it('NOT-UT-174: returns matching notifications newest first', () => {
    storeNotifications([
      makeNote({ id: 'n-1734000000001-abc12', createdAt: '2026-12-07T09:00:00.000Z' }),
      makeNote({ id: 'n-1734000000002-def34', createdAt: '2026-12-07T11:00:00.000Z' }),
      makeNote({ id: 'n-1734000000003-ghi56', createdAt: '2026-12-07T10:00:00.000Z' }),
    ]);

    const result = notificationsForRole('manager');

    expect(result.map((note) => note.createdAt)).toEqual([
      '2026-12-07T11:00:00.000Z',
      '2026-12-07T10:00:00.000Z',
      '2026-12-07T09:00:00.000Z',
    ]);
  });

  it('NOT-UT-175: preserves original order for equal timestamps', () => {
    storeNotifications([
      makeNote({ id: 'n-1734000000001-abc12', title: 'First' }),
      makeNote({ id: 'n-1734000000002-def34', title: 'Second' }),
    ]);

    const result = notificationsForRole('manager');

    expect(result.map((note) => note.title)).toEqual(['First', 'Second']);
  });

  it('NOT-UT-176: sorts matching notifications by their actual instant across timezone offsets', () => {
    storeNotifications([
      makeNote({ id: 'n-1734000000001-abc12', createdAt: '2026-12-07T11:00:00+02:00' }),
      makeNote({ id: 'n-1734000000002-def34', createdAt: '2026-12-07T09:30:00Z' }),
      makeNote({ id: 'n-1734000000003-ghi56', createdAt: '2026-12-07T10:00:00+02:00' }),
    ]);

    const result = notificationsForRole('manager');

    expect(result.map((note) => note.createdAt)).toEqual([
     '2026-12-07T09:30:00Z',
     '2026-12-07T11:00:00+02:00',
     '2026-12-07T10:00:00+02:00',
  ]);
  });

  it('NOT-UT-177: retains the first stored occurrence of duplicate IDs', () => {
    storeNotifications([
      makeNote({ id: 'n-1734000000001-abc12', title: 'First stored' }),
      makeNote({ id: 'n-1734000000001-abc12', title: 'Duplicate stored later' }),
    ]);

    const result = notificationsForRole('manager');

    expect(result).toHaveLength(1);
    expect(result[0].title).toBe('First stored');
  });

  it('NOT-UT-178: filters by role and returns matching notifications chronologically', () => {
    storeNotifications([
      makeNote({ id: 'n-1734000000001-abc12', roles: ['manager'], createdAt: '2026-12-07T09:00:00.000Z' }),
      makeNote({ id: 'n-1734000000002-def34', roles: ['cashier'], createdAt: '2026-12-07T12:00:00.000Z' }),
      makeNote({ id: 'n-1734000000003-ghi56', roles: ['manager'], createdAt: '2026-12-07T11:00:00.000Z' }),
    ]);

    const result = notificationsForRole('manager');

    expect(result.map((note) => note.createdAt)).toEqual([
      '2026-12-07T11:00:00.000Z',
      '2026-12-07T09:00:00.000Z',
    ]);
  });

  it('NOT-UT-179: does not modify stored JSON when retrieving notifications', () => {
    storeNotifications([makeNote()]);
    const originalStorage = readStoredRaw();

    notificationsForRole('manager');

    expect(readStoredRaw()).toBe(originalStorage);
  });

  it('NOT-UT-180: does not modify stored role values during retrieval', () => {
    storeNotifications([makeNote({ roles: ['owner'], readBy: ['owner'] })]);
    const originalStorage = readStoredRaw();

    notificationsForRole('admin');

    expect(readStoredRaw()).toBe(originalStorage);
  });

  it('NOT-UT-181: does not remove duplicate records from stored JSON during retrieval', () => {
    const duplicate = makeNote({ id: 'n-1734000000001-abc12' });
    storeNotifications([duplicate, { ...duplicate, title: 'Duplicate' }]);
    const originalStorage = readStoredRaw();

    notificationsForRole('manager');

    expect(readStoredRaw()).toBe(originalStorage);
  });

  it('NOT-UT-182: repeated retrievals return consistent results without modifying storage', () => {
    storeNotifications([makeNote()]);
    const originalStorage = readStoredRaw();

    const firstResult = notificationsForRole('manager');
    const secondResult = notificationsForRole('manager');

    expect(secondResult).toEqual(firstResult);
    expect(readStoredRaw()).toBe(originalStorage);
  });
});

describe('unreadNotificationsForRole - D1: Basic Unread Filtering', () => {
  it('NOT-UT-183: returns a notification not yet read by the requested role', () => {
    storeNotifications([makeNote({ roles: ['manager'], readBy: [] })]);

    expect(unreadNotificationsForRole('manager')).toHaveLength(1);
  });

  it('NOT-UT-184: excludes a notification already read by the requested role', () => {
    storeNotifications([makeNote({ roles: ['manager'], readBy: ['manager'] })]);

    expect(unreadNotificationsForRole('manager')).toEqual([]);
  });

  it('NOT-UT-185: returns only unread notifications from mixed records', () => {
    storeNotifications([
      makeNote({ id: 'n-1734000000001-abc12', readBy: [] }),
      makeNote({ id: 'n-1734000000002-def34', readBy: ['manager'] }),
    ]);

    expect(unreadNotificationsForRole('manager')).toHaveLength(1);
    expect(unreadNotificationsForRole('manager')[0].id).toBe('n-1734000000001-abc12');
  });

  it('NOT-UT-186: returns all matching notifications when none have been read', () => {
    storeNotifications([
      makeNote({ id: 'n-1734000000001-abc12', readBy: [] }),
      makeNote({ id: 'n-1734000000002-def34', readBy: [] }),
    ]);

    expect(unreadNotificationsForRole('manager')).toHaveLength(2);
  });

  it('NOT-UT-187: returns an empty array when all matching notifications have been read', () => {
    storeNotifications([
      makeNote({ id: 'n-1734000000001-abc12', readBy: ['manager'] }),
      makeNote({ id: 'n-1734000000002-def34', readBy: ['manager'] }),
    ]);

    expect(unreadNotificationsForRole('manager')).toEqual([]);
  });

  it('NOT-UT-188: returns an empty array when no notifications exist', () => {
    storeNotifications([]);

    expect(unreadNotificationsForRole('manager')).toEqual([]);
  });

  it('NOT-UT-189: excludes unread notifications addressed to a different role', () => {
    storeNotifications([makeNote({ roles: ['kitchen'], readBy: [] })]);

    expect(unreadNotificationsForRole('manager')).toEqual([]);
  });

  it('NOT-UT-190: determines unread status independently for each recipient role', () => {
    storeNotifications([
      makeNote({ roles: ['manager', 'cashier'], readBy: ['manager'] }),
    ]);

    expect(unreadNotificationsForRole('manager')).toEqual([]);
    expect(unreadNotificationsForRole('cashier')).toHaveLength(1);
  });
});
describe('unreadNotificationsForRole - D2: Read-status Behaviour', () => {
  it('NOT-UT-191: keeps a notification unread when another role has read it', () => {
    storeNotifications([
      makeNote({ roles: ['manager', 'cashier'], readBy: ['cashier'] }),
    ]);

    expect(unreadNotificationsForRole('manager')).toHaveLength(1);
  });

  it('NOT-UT-192: excludes a notification read by the requested role', () => {
    storeNotifications([
      makeNote({ roles: ['manager', 'cashier'], readBy: ['manager'] }),
    ]);

    expect(unreadNotificationsForRole('manager')).toEqual([]);
  });

  it('NOT-UT-193: keeps a notification unread when multiple other roles have read it', () => {
    storeNotifications([
      makeNote({
        roles: ['manager', 'cashier', 'admin'],
        readBy: ['cashier', 'admin'],
      }),
    ]);

    expect(unreadNotificationsForRole('manager')).toHaveLength(1);
  });

  it('NOT-UT-194: excludes a notification read by all recipient roles', () => {
    storeNotifications([
      makeNote({
        roles: ['manager', 'cashier'],
        readBy: ['manager', 'cashier'],
      }),
    ]);

    expect(unreadNotificationsForRole('manager')).toEqual([]);
  });

  it('NOT-UT-195: treats an empty readBy array as unread', () => {
    storeNotifications([
      makeNote({ roles: ['manager'], readBy: [] }),
    ]);

    expect(unreadNotificationsForRole('manager')).toHaveLength(1);
  });

  it('NOT-UT-196: keeps unread status independent for multiple recipients', () => {
    storeNotifications([
      makeNote({
        roles: ['manager', 'cashier', 'delivery'],
        readBy: ['manager'],
      }),
    ]);

    expect(unreadNotificationsForRole('manager')).toEqual([]);
    expect(unreadNotificationsForRole('cashier')).toHaveLength(1);
    expect(unreadNotificationsForRole('delivery')).toHaveLength(1);
  });

 it('NOT-UT-197: returns only records unread by the requested role', () => {
  storeNotifications([
    makeNote({ id: 'n-1734000000001-abc12', readBy: ['admin'] }),
    makeNote({ id: 'n-1734000000002-def34', readBy: ['manager'] }),
    makeNote({ id: 'n-1734000000003-ghi56', readBy: ['admin'] }),
  ]);

  const result = unreadNotificationsForRole('manager');

  expect(result).toHaveLength(2);
  expect(result.map((note) => note.id)).toEqual([
    'n-1734000000001-abc12',
    'n-1734000000003-ghi56',
  ]);
});

  it('NOT-UT-198: changing one role read status does not affect another role result', () => {
    storeNotifications([
      makeNote({
        roles: ['manager', 'cashier'],
        readBy: ['manager'],
      }),
    ]);

    expect(unreadNotificationsForRole('manager')).toEqual([]);
    expect(unreadNotificationsForRole('cashier')).toHaveLength(1);
  });
});
describe('unreadNotificationsForRole - D3: Role Normalisation and Invalid Arguments', () => {
  it('NOT-UT-199: maps owner to admin when retrieving unread notifications', () => {
    storeNotifications([
      makeNote({ roles: ['admin'], readBy: [] }),
    ]);

    expect(unreadNotificationsForRole('owner')).toHaveLength(1);
  });

  it('NOT-UT-200: retrieves owner notifications when the requested role is admin', () => {
    storeNotifications([
      makeNote({ roles: ['owner'], readBy: [] }),
    ]);

    expect(unreadNotificationsForRole('admin')).toHaveLength(1);
  });

  it('NOT-UT-201: does not match uppercase role names', () => {
    storeNotifications([
      makeNote({ roles: ['manager'], readBy: [] }),
    ]);

    expect(unreadNotificationsForRole('MANAGER')).toEqual([]);
  });

  it('NOT-UT-202: does not match mixed-case role names', () => {
    storeNotifications([
      makeNote({ roles: ['manager'], readBy: [] }),
    ]);

    expect(unreadNotificationsForRole('Manager')).toEqual([]);
  });

  it('NOT-UT-203: does not match roles with leading whitespace', () => {
    storeNotifications([
      makeNote({ roles: ['manager'], readBy: [] }),
    ]);

    expect(unreadNotificationsForRole(' manager')).toEqual([]);
  });

  it('NOT-UT-204: does not match roles with trailing whitespace', () => {
    storeNotifications([
      makeNote({ roles: ['manager'], readBy: [] }),
    ]);

    expect(unreadNotificationsForRole('manager ')).toEqual([]);
  });
    it('NOT-UT-205A: returns an empty array for a null role argument', () => {
    storeNotifications([makeNote({ roles: ['manager'], readBy: [] })]);

    const originalStorage = readStoredRaw();

    expect(() =>
      unreadNotificationsForRole(null as unknown as string),
    ).not.toThrow();

    expect(unreadNotificationsForRole(null as unknown as string)).toEqual([]);
    expect(readStoredRaw()).toBe(originalStorage);
  });

  it('NOT-UT-205B: returns an empty array for an undefined role argument', () => {
    storeNotifications([makeNote({ roles: ['manager'], readBy: [] })]);

    const originalStorage = readStoredRaw();

    expect(() =>
      unreadNotificationsForRole(undefined as unknown as string),
    ).not.toThrow();

    expect(unreadNotificationsForRole(undefined as unknown as string)).toEqual([]);
    expect(readStoredRaw()).toBe(originalStorage);
  });

  it('NOT-UT-206A: returns an empty array for a numeric role argument', () => {
    storeNotifications([makeNote({ roles: ['manager'], readBy: [] })]);

    const originalStorage = readStoredRaw();

    expect(() =>
      unreadNotificationsForRole(123 as unknown as string),
    ).not.toThrow();

    expect(unreadNotificationsForRole(123 as unknown as string)).toEqual([]);
    expect(readStoredRaw()).toBe(originalStorage);
  });

  it('NOT-UT-206B: returns an empty array for an object role argument', () => {
    storeNotifications([makeNote({ roles: ['manager'], readBy: [] })]);
    const originalStorage = readStoredRaw();
    expect(() =>
      unreadNotificationsForRole({} as unknown as string),
    ).not.toThrow();
    expect(unreadNotificationsForRole({} as unknown as string)).toEqual([]);
    expect(readStoredRaw()).toBe(originalStorage);
  });
});
describe('unreadNotificationsForRole - D4: Stored Notification Validation and Filtering', () => {
  it('NOT-UT-207: excludes invalid stored notifications while retaining valid unread notifications', () => {
    storeNotifications([
      makeNote({ id: 'n-1734000000001-abc12', title: '' }),
      makeNote({ id: 'n-1734000000002-def34' }),
    ]);

    const result = unreadNotificationsForRole('manager');

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('n-1734000000002-def34');
  });

  it('NOT-UT-208: excludes notifications containing unsupported recipient roles', () => {
    storeNotifications([
      makeNote({
        id: 'n-1734000000001-abc12',
        roles: ['manager', 'visitor'],
      }),
      makeNote({ id: 'n-1734000000002-def34' }),
    ]);

    const result = unreadNotificationsForRole('manager');

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('n-1734000000002-def34');
  });

  it('NOT-UT-209: excludes notifications containing unsupported readBy roles', () => {
    storeNotifications([
      makeNote({
        id: 'n-1734000000001-abc12',
        readBy: ['visitor'],
      }),
      makeNote({ id: 'n-1734000000002-def34' }),
    ]);

    const result = unreadNotificationsForRole('manager');

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('n-1734000000002-def34');
  });

  it('NOT-UT-210: excludes notifications whose readBy role is not a recipient', () => {
    storeNotifications([
      makeNote({
        id: 'n-1734000000001-abc12',
        roles: ['manager'],
        readBy: ['admin'],
      }),
      makeNote({ id: 'n-1734000000002-def34' }),
    ]);

    const result = unreadNotificationsForRole('manager');

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('n-1734000000002-def34');
  });

  it('NOT-UT-211: excludes notifications with an empty recipient roles array', () => {
    storeNotifications([
      makeNote({
        id: 'n-1734000000001-abc12',
        roles: [],
      }),
      makeNote({ id: 'n-1734000000002-def34' }),
    ]);

    const result = unreadNotificationsForRole('manager');

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('n-1734000000002-def34');
  });

  it('NOT-UT-212: excludes notifications with an invalid timestamp', () => {
    storeNotifications([
      makeNote({
        id: 'n-1734000000001-abc12',
        createdAt: 'not-a-valid-date',
      }),
      makeNote({ id: 'n-1734000000002-def34' }),
    ]);

    const result = unreadNotificationsForRole('manager');

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('n-1734000000002-def34');
  });

  it('NOT-UT-213: excludes notifications with an invalid ID', () => {
    storeNotifications([
      makeNote({ id: 'invalid-notification-id' }),
      makeNote({ id: 'n-1734000000002-def34' }),
    ]);

    const result = unreadNotificationsForRole('manager');

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('n-1734000000002-def34');
  });

  it('NOT-UT-214: retains valid unread notifications when several invalid records are mixed into storage', () => {
    storeNotifications([
      makeNote({ id: 'invalid-id' }),
      makeNote({
        id: 'n-1734000000002-def34',
        roles: ['manager', 'visitor'],
      }),
      makeNote({
        id: 'n-1734000000003-ghi56',
        createdAt: 'invalid-date',
      }),
      makeNote({ id: 'n-1734000000004-jkl78' }),
    ]);

    const result = unreadNotificationsForRole('manager');

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('n-1734000000004-jkl78');
  });
});

describe('unreadNotificationsForRole - D5: Ordering and Read-only Behaviour', () => {
  it('NOT-UT-215: returns unread notifications newest first', () => {
    storeNotifications([
      makeNote({
        id: 'n-1734000000001-abc12',
        createdAt: '2026-12-07T08:00:00.000Z',
      }),
      makeNote({
        id: 'n-1734000000002-def34',
        createdAt: '2026-12-07T11:00:00.000Z',
      }),
      makeNote({
        id: 'n-1734000000003-ghi56',
        createdAt: '2026-12-07T09:00:00.000Z',
      }),
    ]);

    const result = unreadNotificationsForRole('manager');

    expect(result.map((note) => note.id)).toEqual([
      'n-1734000000002-def34',
      'n-1734000000003-ghi56',
      'n-1734000000001-abc12',
    ]);
  });

  it('NOT-UT-216: preserves original relative order for equal timestamps', () => {
    storeNotifications([
      makeNote({ id: 'n-1734000000001-abc12' }),
      makeNote({ id: 'n-1734000000002-def34' }),
      makeNote({ id: 'n-1734000000003-ghi56' }),
    ]);

    const result = unreadNotificationsForRole('manager');

    expect(result.map((note) => note.id)).toEqual([
      'n-1734000000001-abc12',
      'n-1734000000002-def34',
      'n-1734000000003-ghi56',
    ]);
  });

  it('NOT-UT-217: sorts timestamps by their actual chronological instant across timezone offsets', () => {
    storeNotifications([
      makeNote({
        id: 'n-1734000000001-abc12',
        createdAt: '2026-12-07T10:00:00.000+02:00',
      }),
      makeNote({
        id: 'n-1734000000002-def34',
        createdAt: '2026-12-07T09:30:00.000Z',
      }),
      makeNote({
        id: 'n-1734000000003-ghi56',
        createdAt: '2026-12-07T11:00:00.000+02:00',
      }),
    ]);

    const result = unreadNotificationsForRole('manager');

    expect(result.map((note) => note.id)).toEqual([
      'n-1734000000002-def34',
      'n-1734000000003-ghi56',
      'n-1734000000001-abc12',
    ]);
  });

  it('NOT-UT-218: retains the first valid occurrence when notification IDs are duplicated', () => {
    storeNotifications([
      makeNote({
        id: 'n-1734000000001-abc12',
        title: 'First stored notification',
        readBy: [],
      }),
      makeNote({
        id: 'n-1734000000001-abc12',
        title: 'Second stored notification',
        readBy: ['manager'],
      }),
    ]);

    const result = unreadNotificationsForRole('manager');

    expect(result).toHaveLength(1);
    expect(result[0].title).toBe('First stored notification');
  });

  it('NOT-UT-219: does not modify stored notification data during retrieval', () => {
    storeNotifications([
      makeNote({ id: 'n-1734000000001-abc12', readBy: [] }),
      makeNote({
        id: 'n-1734000000002-def34',
        readBy: ['admin'],
      }),
    ]);

    const originalStorage = readStoredRaw();

    unreadNotificationsForRole('manager');

    expect(readStoredRaw()).toBe(originalStorage);
  });

  it('NOT-UT-220: repeated calls return consistent results without modifying storage', () => {
    storeNotifications([
      makeNote({ id: 'n-1734000000001-abc12' }),
      makeNote({ id: 'n-1734000000002-def34' }),
    ]);

    const originalStorage = readStoredRaw();

    const firstResult = unreadNotificationsForRole('manager');
    const secondResult = unreadNotificationsForRole('manager');
    expect(secondResult).toEqual(firstResult);
    expect(readStoredRaw()).toBe(originalStorage);
  });
});
