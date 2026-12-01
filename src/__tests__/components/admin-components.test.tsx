import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';

jest.mock('@/lib/api/services/users', () => ({ setUserRoles: jest.fn() }));
jest.mock('@/lib/api/services/polls', () => ({ setPollEndTime: jest.fn() }));

import { ConfirmAction } from '@/components/admin/ConfirmAction';
import { FilterChip } from '@/components/admin/FilterChip';
import { Pagination } from '@/components/admin/Pagination';
import { PollStatusBadge } from '@/components/admin/PollStatusBadge';
import { EndTimeDialog } from '@/components/polls/EndTimeDialog';
import { RolesForm } from '@/components/users/RolesForm';
import { setPollEndTime } from '@/lib/api/services/polls';
import { setUserRoles } from '@/lib/api/services/users';

describe('ConfirmAction', () => {
	it('runs the action only after confirming', async () => {
		const action = jest.fn(async () => ({ ok: true as const, data: undefined }));
		render(<ConfirmAction action={action} label="Delete" title="Delete this poll?" description="Sure?" destructive />);

		fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
		expect(action).not.toHaveBeenCalled();
		fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete' }));

		await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
		expect(action).toHaveBeenCalledTimes(1);
	});

	it('keeps the dialog open with the API error', async () => {
		const action = jest.fn(async () => ({ ok: false as const, message: 'Poll is busy' }));
		render(<ConfirmAction action={action} label="Restore" title="Restore?" description="Sure?" />);

		fireEvent.click(screen.getByRole('button', { name: 'Restore' }));
		fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Restore' }));

		expect(await screen.findByRole('alert')).toHaveTextContent('Poll is busy');
		expect(screen.getByRole('alertdialog')).toBeInTheDocument();
	});
});

describe('Pagination', () => {
	it('keeps non-empty filters in the page links', () => {
		render(<Pagination pathname="/users" params={{ q: 'ann', role: '' }} page={2} limit={20} total={45} />);

		expect(screen.getByText(/45 results, page 2 of 3/)).toBeInTheDocument();
		expect(screen.getByRole('link', { name: 'Previous' })).toHaveAttribute('href', '/users?q=ann&page=1');
		expect(screen.getByRole('link', { name: 'Next' })).toHaveAttribute('href', '/users?q=ann&page=3');
	});

	it('disables Next on the last page', () => {
		render(<Pagination pathname="/users" params={{}} page={1} limit={20} total={0} />);

		expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
	});
});

describe('FilterChip', () => {
	const props = { label: 'Author', kind: 'user', id: 'u1', pathname: '/comments', param: 'userId' } as const;

	it('names the record and links to it', () => {
		render(<FilterChip {...props} name="ann" params={{ q: '', userId: 'u1' }} />);

		expect(screen.getByRole('link', { name: 'ann' })).toHaveAttribute('href', '/users/u1');
	});

	it('removes only its own filter', () => {
		render(<FilterChip {...props} name="ann" params={{ q: 'spam', voteId: 'p1', userId: 'u1' }} />);

		expect(screen.getByRole('link', { name: 'Remove author filter' })).toHaveAttribute(
			'href',
			'/comments?q=spam&voteId=p1'
		);
	});

	it('shows the raw ID when nothing matched', () => {
		render(<FilterChip {...props} name={null} params={{ userId: 'u1' }} />);

		expect(screen.getByText('u1')).toBeInTheDocument();
		expect(screen.queryByRole('link', { name: 'u1' })).not.toBeInTheDocument();
	});
});

describe('PollStatusBadge', () => {
	it('shows Deleted over the time status', () => {
		render(<PollStatusBadge status="open" deleted />);

		expect(screen.getByText('Deleted')).toBeInTheDocument();
	});
});

describe('RolesForm', () => {
	it('saves the picked roles in a stable order', async () => {
		jest.mocked(setUserRoles).mockResolvedValue({ ok: true, data: {} as never });
		render(<RolesForm userId="u1" roles={['user']} />);

		fireEvent.click(screen.getByRole('checkbox', { name: 'admin' }));
		fireEvent.click(screen.getByRole('button', { name: 'Save roles' }));

		expect(await screen.findByRole('status')).toHaveTextContent('Roles saved.');
		expect(setUserRoles).toHaveBeenCalledWith('u1', ['user', 'admin']);
	});

	it('shows the API error', async () => {
		jest.mocked(setUserRoles).mockResolvedValue({ ok: false, message: 'The only active admin' });
		render(<RolesForm userId="u1" roles={['admin']} />);

		fireEvent.click(screen.getByRole('checkbox', { name: 'user' }));
		fireEvent.click(screen.getByRole('button', { name: 'Save roles' }));

		expect(await screen.findByRole('alert')).toHaveTextContent('The only active admin');
	});
});

describe('EndTimeDialog', () => {
	function openAndSet(local: string) {
		render(<EndTimeDialog pollId="p1" endTime="2026-12-01T01:00:00Z" extendOnly={false} />);
		fireEvent.click(screen.getByRole('button', { name: 'Change end time' }));
		const input = screen.getByLabelText('Ends (Taipei time)');
		expect(input).toHaveValue('2026-12-01T09:00');
		fireEvent.change(input, { target: { value: local } });
		fireEvent.click(screen.getByRole('button', { name: 'Save' }));
	}

	it('sends the picked Taipei time and closes', async () => {
		jest.mocked(setPollEndTime).mockResolvedValue({ ok: true, data: {} as never });

		openAndSet('2026-12-03T18:30');

		await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
		expect(setPollEndTime).toHaveBeenCalledWith('p1', '2026-12-03T18:30:00+08:00');
	});

	it('keeps the dialog open with the API error', async () => {
		jest.mocked(setPollEndTime).mockResolvedValue({ ok: false, message: 'End time cannot be in the past' });

		openAndSet('2026-01-01T00:00');

		expect(await screen.findByText('End time cannot be in the past')).toBeInTheDocument();
		expect(screen.getByRole('dialog')).toBeInTheDocument();
	});
});

describe('EndTimeDialog on an open Public poll', () => {
	it('says it can only be extended and sets the current end as the minimum', () => {
		render(<EndTimeDialog pollId="p1" endTime="2026-12-01T01:00:00Z" extendOnly />);
		fireEvent.click(screen.getByRole('button', { name: 'Change end time' }));

		expect(screen.getByText(/can only be extended/)).toBeInTheDocument();
		expect(screen.getByLabelText('Ends (Taipei time)')).toHaveAttribute('min', '2026-12-01T09:00');
	});
});
