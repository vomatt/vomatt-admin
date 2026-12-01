'use client';

import { type FormEvent, useState, useTransition } from 'react';

import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from '@/components/ui/dialog';
import { FieldError } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { setPollEndTime } from '@/lib/api/services/polls';
import { fromTaipeiLocal, toTaipeiLocal } from '@/lib/format';

/** Moves a scheduled or open poll's end time (and deadline). The API checks the time rules. `extendOnly`: an open Public poll can only end later. */
export function EndTimeDialog({
	pollId,
	endTime,
	extendOnly,
}: {
	pollId: string;
	endTime: string;
	extendOnly: boolean;
}) {
	const [open, setOpen] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [pending, startTransition] = useTransition();

	function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const local = String(new FormData(event.currentTarget).get('endTime') ?? '');
		setError(null);
		startTransition(async () => {
			const result = await setPollEndTime(pollId, fromTaipeiLocal(local));
			if (result.ok) setOpen(false);
			else setError(result.message);
		});
	}

	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				if (pending) return;
				setOpen(next);
				setError(null);
			}}
		>
			<DialogTrigger asChild>
				<Button variant="outline" size="sm">
					Change end time
				</Button>
			</DialogTrigger>
			<DialogContent>
				<form onSubmit={handleSubmit} className="flex flex-col gap-4">
					<DialogHeader>
						<DialogTitle>Change end time</DialogTitle>
						<DialogDescription>
							The poll ends at the new time, which also becomes its deadline. Ballots already cast are kept and nobody
							is notified.
							{extendOnly ? ' An open Public poll can only be extended.' : null}
						</DialogDescription>
					</DialogHeader>
					<div className="flex flex-col gap-1.5">
						<Label htmlFor="poll-end-time">Ends (Taipei time)</Label>
						<Input
							id="poll-end-time"
							name="endTime"
							type="datetime-local"
							defaultValue={toTaipeiLocal(endTime)}
							min={extendOnly ? toTaipeiLocal(endTime) : undefined}
							required
						/>
					</div>
					<FieldError>{error}</FieldError>
					<DialogFooter>
						<DialogClose asChild>
							<Button type="button" variant="outline" disabled={pending}>
								Cancel
							</Button>
						</DialogClose>
						<Button type="submit" loading={pending}>
							Save
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
