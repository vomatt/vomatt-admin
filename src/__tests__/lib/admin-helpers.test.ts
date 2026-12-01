/**
 * @jest-environment node
 */
jest.mock('server-only', () => ({}));

import { withQuery } from '@/lib/api/admin';
import { fromTaipeiLocal, pollStatus, toTaipeiLocal } from '@/lib/format';
import { readPage, readParam, readSelectParam } from '@/lib/search-params';

describe('withQuery', () => {
	it('leaves out empty params', () => {
		expect(withQuery('/admin/users', { q: 'ann', status: '', role: undefined, page: 2 })).toBe(
			'/admin/users?q=ann&page=2'
		);
	});

	it('encodes a + offset', () => {
		expect(withQuery('/admin/audit-logs', { from: '2026-10-01T00:00:00+08:00' })).toBe(
			'/admin/audit-logs?from=2026-10-01T00%3A00%3A00%2B08%3A00'
		);
	});

	it('returns the bare path without params', () => {
		expect(withQuery('/admin/lookups', { type: '' })).toBe('/admin/lookups');
	});
});

describe('readParam', () => {
	it('trims and keeps typed text, "any" included', () => {
		expect(readParam({ q: ' ann ', status: 'any', role: ['a', 'b'] }, 'q')).toBe('ann');
		expect(readParam({ q: 'any' }, 'q')).toBe('any');
		expect(readParam({ role: ['a', 'b'] }, 'role')).toBe('');
	});
});

describe('readSelectParam', () => {
	it('reads the "any" option as no filter', () => {
		expect(readSelectParam({ status: 'any' }, 'status')).toBe('');
		expect(readSelectParam({ status: ' active ' }, 'status')).toBe('active');
	});
});

describe('readPage', () => {
	it.each([
		[undefined, 1],
		['3', 3],
		['0', 1],
		['-2', 1],
		['1.5', 1],
		['x', 1],
	])('reads %p as page %p', (page, expected) => {
		expect(readPage({ page })).toBe(expected);
	});
});

describe('pollStatus', () => {
	const poll = { startTime: '2026-10-10T00:00:00Z', endTime: '2026-10-20T00:00:00Z' };

	it.each([
		['2026-10-09T00:00:00Z', 'scheduled'],
		['2026-10-15T00:00:00Z', 'open'],
		['2026-10-20T00:00:00Z', 'ended'],
	])('at %s is %s', (now, status) => {
		expect(pollStatus(poll, Date.parse(now))).toBe(status);
	});
});

describe('Taipei datetime-local', () => {
	it('shows an instant as Taipei wall time, whatever its offset', () => {
		expect(toTaipeiLocal('2026-12-01T01:30:00Z')).toBe('2026-12-01T09:30');
		expect(toTaipeiLocal('2026-12-01T09:30:00+08:00')).toBe('2026-12-01T09:30');
	});

	it('reads a datetime-local value back as the same instant', () => {
		expect(Date.parse(fromTaipeiLocal(toTaipeiLocal('2026-12-31T20:15:00Z')))).toBe(
			Date.parse('2026-12-31T20:15:00Z')
		);
	});
});
