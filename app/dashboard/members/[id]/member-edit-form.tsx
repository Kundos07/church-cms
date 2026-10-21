"use client";

import { useMemo, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { User, Phone, Mail, Calendar as CalendarIcon, MapPin, CheckCircle, AlertCircle, Loader2, Trash2, Users, Heart } from "lucide-react";
import { supabaseBrowserClient } from "@/lib/supabase/client";
import { normalizePhone } from "@/lib/phone";
import PortalAccess from "./portal-access";

interface Department {
  id: string;
  name: string;
}

interface MemberRecord {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  date_of_birth: string | null;
  address: string | null;
  status: string | null;
  profile_id: string | null;
  member_type: string | null;
  photo_url: string | null;
  gender: string | null;
  marital_status: string | null;
  department_id: string | null;
  departments: { name: string } | null;
}

interface MemberEditFormProps {
  member: MemberRecord;
  departments: Department[];
  hasPortalAccess: boolean;
  memberEmail: string | null;
}

export default function MemberEditForm({ member, departments, hasPortalAccess, memberEmail }: MemberEditFormProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState(member.full_name ?? "");
  const [phone, setPhone] = useState(member.phone ?? "");
  const [email, setEmail] = useState(member.email ?? "");
  const [dob, setDob] = useState(member.date_of_birth ?? "");
  const [address, setAddress] = useState(member.address ?? "");
  const [gender, setGender] = useState(member.gender ?? "");
  const [maritalStatus, setMaritalStatus] = useState(member.marital_status ?? "");
  const [status, setStatus] = useState(member.status ?? "active");
  const [memberType, setMemberType] = useState(member.member_type ?? "member");
  const [departmentId, setDepartmentId] = useState(member.department_id ?? "");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(member.photo_url ?? null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [deleteStep, setDeleteStep] = useState(false);

  const isDirty = useMemo(() => {
    return (
      fullName !== (member.full_name ?? "") ||
      phone !== (member.phone ?? "") ||
      email !== (member.email ?? "") ||
      dob !== (member.date_of_birth ?? "") ||
      address !== (member.address ?? "") ||
      gender !== (member.gender ?? "") ||
      maritalStatus !== (member.marital_status ?? "") ||
      status !== (member.status ?? "active") ||
      memberType !== (member.member_type ?? "member") ||
      departmentId !== (member.department_id ?? "") ||
      photoFile !== null
    );
  }, [address, departmentId, dob, email, fullName, memberType, photoFile, gender, maritalStatus, member.address, member.date_of_birth, member.department_id, member.email, member.full_name, member.member_type, member.gender, member.marital_status, member.status, phone, status]);

  useEffect(() => {
    return () => {
      if (photoPreview && photoPreview.startsWith("blob:")) {
        URL.revokeObjectURL(photoPreview);
      }
    };
  }, [photoPreview]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccessMessage(null);
    const normalizedPhone = normalizePhone(phone);
    if (phone.trim() && normalizedPhone === null) {
      setError("Enter a valid phone number, e.g. 08012345678 or +2348012345678.");
      return;
    }
    setIsLoading(true);

    try {
      let photoUrl = member.photo_url ?? null;

      if (photoFile) {
        const fileName = `${Date.now()}_${photoFile.name.replace(/\s+/g, "_")}`;

        const { error: uploadError } = await supabaseBrowserClient
          .storage
          .from("member-photos")
          .upload(fileName, photoFile);

        if (uploadError) {
          throw uploadError;
        }

        const { data: publicUrlData } = await supabaseBrowserClient
          .storage
          .from("member-photos")
          .getPublicUrl(fileName);

        photoUrl = publicUrlData.publicUrl;
      }

      const { error: updateError } = await supabaseBrowserClient
        .from("members")
        .update({
          full_name: fullName,
          phone: normalizedPhone,
          email: email || null,
          date_of_birth: dob || null,
          address: address || null,
          gender: gender || null,
          marital_status: maritalStatus || null,
          status,
          member_type: memberType,
          department_id: departmentId || null,
          photo_url: photoUrl,
        })
        .eq("id", member.id);

      if (updateError) {
        throw updateError;
      }

      setPhotoFile(null);
      setSuccessMessage("Member updated successfully.");
    } catch (submitError: any) {
      setError(submitError?.message ?? "Unable to update member.");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleDelete() {
    if (!deleteStep) {
      setDeleteStep(true);
      return;
    }

    setError(null);
    setSuccessMessage(null);
    setIsDeleting(true);

    try {
      const { error: deleteError } = await supabaseBrowserClient.from("members").delete().eq("id", member.id);

      if (deleteError) {
        throw deleteError;
      }

      router.push("/dashboard/members");
      router.refresh();
    } catch (submitError: any) {
      setError(submitError?.message ?? "Unable to delete member.");
      setDeleteStep(false);
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-white p-8 shadow-xl shadow-zinc-200/50 border border-zinc-100">
        <form className="space-y-5" onSubmit={handleSubmit}>
          {error ? (
            <div className="rounded-md bg-red-50 border border-red-100 p-3 text-red-700 flex items-center gap-2">
              <AlertCircle size={18} className="text-red-700" />
              <span>{error}</span>
            </div>
          ) : null}

          {successMessage ? (
            <div className="rounded-md bg-emerald-50 border border-emerald-100 p-3 text-emerald-700 flex items-center gap-2">
              <CheckCircle size={18} className="text-emerald-700" />
              <span>{successMessage}</span>
            </div>
          ) : null}

          <div>
            <label htmlFor="fullName" className="sr-only">Full Name</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400">
                <User size={18} />
              </span>
              <input
                id="fullName"
                type="text"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                required
                placeholder="Full name"
                className="w-full rounded-2xl border border-zinc-200 px-4 py-3 pl-10 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="phone" className="sr-only">Phone</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400">
                <Phone size={18} />
              </span>
              <input
                id="phone"
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="Phone number"
                className="w-full rounded-2xl border border-zinc-200 px-4 py-3 pl-10 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="email" className="sr-only">Email</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400">
                <Mail size={18} />
              </span>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Email address"
                className="w-full rounded-2xl border border-zinc-200 px-4 py-3 pl-10 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="dob" className="sr-only">Date of Birth</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400">
                <CalendarIcon size={18} />
              </span>
              <input
                id="dob"
                type="date"
                value={dob}
                onChange={(event) => setDob(event.target.value)}
                className="w-full rounded-2xl border border-zinc-200 px-4 py-3 pl-10 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="address" className="sr-only">Address</label>
            <div className="relative">
              <span className="absolute left-0 top-3 flex pl-3 pt-1 text-zinc-400">
                <MapPin size={18} />
              </span>
              <textarea
                id="address"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="Home address (optional)"
                rows={3}
                className="w-full rounded-2xl border border-zinc-200 px-4 py-3 pl-10 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="photo" className="block text-sm font-medium text-zinc-700 mb-2">Photo</label>
            <input
              id="photo"
              type="file"
              accept="image/*"
              onChange={(event) => {
                const file = event.target.files?.[0] ?? null;
                if (photoPreview && photoPreview.startsWith("blob:")) {
                  URL.revokeObjectURL(photoPreview);
                }
                if (file) {
                  setPhotoFile(file);
                  setPhotoPreview(URL.createObjectURL(file));
                } else {
                  setPhotoFile(null);
                  setPhotoPreview(member.photo_url ?? null);
                }
              }}
              className="w-full rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
            />
            {photoPreview ? (
              <div className="mt-3">
                <img
                  src={photoPreview}
                  alt="Member"
                  className="h-32 w-32 rounded-2xl object-cover border border-zinc-200"
                />
                {!photoFile && member.photo_url ? (
                  <p className="mt-2 text-xs text-zinc-500">Current photo — select a new file to replace it.</p>
                ) : null}
              </div>
            ) : (
              <p className="mt-2 text-xs text-zinc-500">No photo uploaded yet.</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="gender" className="block text-sm font-medium text-zinc-700 mb-2">Gender</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400">
                  <Users size={18} />
                </span>
                <select
                  id="gender"
                  value={gender}
                  onChange={(event) => setGender(event.target.value)}
                  className="w-full rounded-2xl border border-zinc-200 bg-white px-4 py-3 pl-10 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
                >
                  <option value="">Not specified</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="maritalStatus" className="block text-sm font-medium text-zinc-700 mb-2">Marital status</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400">
                  <Heart size={18} />
                </span>
                <select
                  id="maritalStatus"
                  value={maritalStatus}
                  onChange={(event) => setMaritalStatus(event.target.value)}
                  className="w-full rounded-2xl border border-zinc-200 bg-white px-4 py-3 pl-10 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
                >
                  <option value="">Not specified</option>
                  <option value="single">Single</option>
                  <option value="married">Married</option>
                  <option value="divorced">Divorced</option>
                  <option value="widowed">Widowed</option>
                </select>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="status" className="block text-sm font-medium text-zinc-700 mb-2">Attendance status</label>
              <select
                id="status"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
                className="w-full rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            <div>
              <label htmlFor="memberType" className="block text-sm font-medium text-zinc-700 mb-2">Member type</label>
              <select
                id="memberType"
                value={memberType}
                onChange={(event) => setMemberType(event.target.value)}
                className="w-full rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
              >
                <option value="member">Member</option>
                <option value="visitor">Visitor</option>
                <option value="new_convert">New Convert</option>
                <option value="transferred">Transferred</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="department" className="block text-sm font-medium text-zinc-700 mb-2">Department</label>
            <select
              id="department"
              value={departmentId}
              onChange={(event) => setDepartmentId(event.target.value)}
              className="w-full rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#252525]"
            >
              <option value="">No department</option>
              {departments.map((department) => (
                <option key={department.id} value={department.id}>{department.name}</option>
              ))}
            </select>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading || !isDirty}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#252525] px-4 py-3 text-sm font-semibold text-white hover:bg-[#9c4d3c] transition-colors disabled:opacity-60"
            >
              {isLoading ? <Loader2 className="animate-spin" size={18} /> : <CheckCircle size={18} />}
              <span>{isLoading ? "Saving…" : "Save changes"}</span>
            </button>
          </div>
        </form>
      </div>

      <PortalAccess memberId={member.id} hasPortalAccess={hasPortalAccess} hasEmail={!!memberEmail} />

      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-red-700">Danger Zone</h2>
            <p className="mt-1 text-sm text-red-600">This action cannot be undone.</p>
          </div>
          <button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white hover:bg-red-700 transition-colors disabled:opacity-60"
          >
            {isDeleting ? <Loader2 className="animate-spin" size={18} /> : <Trash2 size={18} />}
            <span>{deleteStep ? "Click again to confirm delete" : "Delete Member"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}