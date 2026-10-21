'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Pencil, UserMinus, Check, X, Trash2 } from 'lucide-react';

interface Department {
  id: string;
  name: string;
}

interface Member {
  id: string;
  full_name: string | null;
  role: string | null;
  phone: string | null;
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
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [fullName, setFullName] = useState(member.full_name ?? '');
  const [phone, setPhone] = useState(member.phone ?? '');
  const [role, setRole] = useState(member.role ?? 'clerk');
  const [departmentId, setDepartmentId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const deleteTarget = (member.full_name ?? '').trim() || 'DELETE';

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
          fullName,
          phone,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Unable to update team member.');
      }

      setIsEditing(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update team member.');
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

  async function handlePermanentDelete() {
    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch('/api/team/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: member.id, confirmName: confirmText }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Unable to delete team member.');
      }

      setIsDeleting(false);
      setConfirmText('');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete team member.');
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isEditing) {
    return (
      <div className="flex flex-col gap-2">
        <input
          type="text"
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          placeholder="Full name"
          className="rounded-lg border border-zinc-300 px-3 py-2 text-sm"
        />
        <input
          type="tel"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder="Phone (08012345678)"
          className="rounded-lg border border-zinc-300 px-3 py-2 text-sm"
        />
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
              setFullName(member.full_name ?? '');
              setPhone(member.phone ?? '');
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

  if (isDeleting) {
    return (
      <div className="flex max-w-xs flex-col gap-2">
        <p className="text-sm text-zinc-700">
          This permanently deletes the account and cannot be undone. Their past records stay, but their name is removed
          from them. Type <span className="font-semibold">{deleteTarget}</span> to confirm.
        </p>
        <input
          type="text"
          value={confirmText}
          onChange={(event) => setConfirmText(event.target.value)}
          placeholder={deleteTarget}
          className="rounded-lg border border-zinc-300 px-3 py-2 text-sm"
        />
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handlePermanentDelete}
            disabled={isSubmitting || confirmText.trim().toLowerCase() !== deleteTarget.toLowerCase()}
            className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white disabled:opacity-60"
          >
            <Trash2 className="h-4 w-4" />
            {isSubmitting ? 'Deleting...' : 'Delete permanently'}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsDeleting(false);
              setConfirmText('');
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
      <div className="flex flex-col gap-2">
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReactivate}
            disabled={isSubmitting}
            className="inline-flex items-center gap-1 rounded-lg bg-[#252525] px-3 py-2 text-sm font-medium text-white disabled:opacity-60"
          >
            <Check className="h-4 w-4" />
            {isSubmitting ? 'Reactivating...' : 'Reactivate'}
          </button>
          <button
            type="button"
            onClick={() => setIsDeleting(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-700 transition hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
        </div>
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