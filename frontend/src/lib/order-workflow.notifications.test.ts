
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  NOTIFY_KEY,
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