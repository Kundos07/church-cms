'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Pencil, UserMinus, Check, X } from 'lucide-react';

interface Department {
  id: string;
  name: string;
}

interface Member {
  id: string;
  full_name: string | null;
  role: string | null;
}

interface TeamMemberActionsProps {
  member: Member;
  departments: Department[];
}

const roleOptions = ['admin', 'dept_head', 'clerk', 'finance'];

export default function TeamMemberActions({ member, departments }: TeamMemberActionsProps) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [role, setRole] = useState(member.role ?? 'clerk');
  const [departmentId, setDepartmentId] = useState('');  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave() {
    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch('/api/team/update-role', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profileId: member.id,
          role,
          departmentId: role === 'dept_head' ? departmentId : null,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Unable to update team member role.');
      }

      setIsEditing(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update team member role.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRemove() {
    if (!confirmRemove) {
      setConfirmRemove(true);
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch('/api/team/remove', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileId: member.id }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Unable to remove team member.');
      }

      setIsRemoving(false);
      setConfirmRemove(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove team member.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleReactivate() {
    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch('/api/team/update-role', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profileId: member.id,
          role: 'clerk',
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Unable to reactivate team member.');
      }

      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reactivate team member.');
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isEditing) {
    return (
      <div className="flex flex-col gap-2">
        <select
          value={role}
          onChange={(event) => setRole(event.target.value)}
          className="rounded-lg border border-zinc-300 px-3 py-2 text-sm"
        >
          {roleOptions.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>

       {role === 'dept_head' && (
          <select
            value={departmentId}
            onChange={(event) => setDepartmentId(event.target.value)}
            className="rounded-lg border border-zinc-300 px-3 py-2 text-sm"
          >
            <option value="">Select department</option>
            {departments.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </select>
        )}

        {error ? <p className="text-sm text-red-600">{error}</p> : null}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleSave}
            disabled={isSubmitting || (role === 'dept_head' && !departmentId)}
            className="inline-flex items-center gap-1 rounded-lg bg-[#252525] px-3 py-2 text-sm font-medium text-white disabled:opacity-60"
          >
            <Check className="h-4 w-4" />
            {isSubmitting ? 'Saving...' : 'Save'}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsEditing(false);
              setError(null);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-3 py-2 text-sm font-medium text-zinc-700"
          >
            <X className="h-4 w-4" />
            Cancel
          </button>
        </div>
      </div>
    );
  }

  if (isRemoving) {
    return (
      <div className="flex flex-col gap-2">
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleRemove}
            disabled={isSubmitting}
            className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white disabled:opacity-60"
          >
            <UserMinus className="h-4 w-4" />
            {confirmRemove ? 'Click again to confirm' : 'Remove'}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsRemoving(false);
              setConfirmRemove(false);
              setError(null);
            }}
            className="rounded-lg border border-zinc-200 px-3 py-2 text-sm font-medium text-zinc-700"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  if ((member.role ?? '').toLowerCase() === 'deactivated') {
    return (
      <div className="flex items-center gap-2">
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <button
          type="button"
          onClick={handleReactivate}
          disabled={isSubmitting}
          className="inline-flex items-center gap-1 rounded-lg bg-[#252525] px-3 py-2 text-sm font-medium text-white disabled:opacity-60"
        >
          <Check className="h-4 w-4" />
          {isSubmitting ? 'Reactivating...' : 'Reactivate'}
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => setIsEditing(true)}
        className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-3 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
      >
        <Pencil className="h-4 w-4" />
        Edit
      </button>
      <button
        type="button"
        onClick={() => setIsRemoving(true)}
        className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-700 transition hover:bg-red-50"
      >
        <UserMinus className="h-4 w-4" />
        Remove
      </button>
    </div>
  );
}

