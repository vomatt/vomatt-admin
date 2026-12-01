'use server';

import { adminMutation } from '@/lib/api/admin';
import { AdminPoll } from '@/types';

// Auth: apiClient sends the caller's own token, and vomatt-api checks the
// admin role on every /api/admin/** request. The API calls polls "votes".

function pollPath(pollId: string, action = '') {
	return `/admin/votes/${encodeURIComponent(pollId)}${action}`;
}

/** Ends an open UNLISTED or INVITE_ONLY poll now; public and scheduled ones can only be deleted. */
export async function closePoll(pollId: string) {
	return adminMutation<AdminPoll>(pollPath(pollId, '/close'), { method: 'PUT' });
}

/** Soft delete: hidden from everyone, owner included, until restored. */
export async function deletePoll(pollId: string) {
	return adminMutation<void>(pollPath(pollId), { method: 'DELETE' });
}

/** Idempotent. Turning Pro on also sets Voter Visibility to NOBODY. */
export async function setPollPro(pollId: string, pro: boolean) {
	return adminMutation<AdminPoll>(pollPath(pollId, '/pro'), { method: 'PUT', body: { pro } });
}

/** Moves a scheduled or open poll's end time, which is also its deadline; an open Public poll's only later. `endTime` is ISO 8601 with an offset. */
export async function setPollEndTime(pollId: string, endTime: string) {
	return adminMutation<AdminPoll>(pollPath(pollId, '/deadline'), { method: 'PUT', body: { endTime } });
}

export async function restorePoll(pollId: string) {
	return adminMutation<AdminPoll>(pollPath(pollId, '/restore'), { method: 'PATCH' });
}
