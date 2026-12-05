import { useEffect, useState } from 'react';
import { User, Mail, Shield, Upload, CheckCircle2 } from 'lucide-react';
import { ROLES, validateImageFile } from '../lib/constants';
import { uploadItemPhoto } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function ProfilePage() {
  const { user, profile, isAdmin, updateProfile } = useAuth();
  const toast = useToast();

  const [name, setName] = useState(profile?.name || '');
  const [role, setRole] = useState(profile?.role || 'Community');
  const [avatarUrl, setAvatarUrl] = useState(profile?.profile_image || '');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (profile) {
      setName(profile.name || '');
      setRole(profile.role || 'Community');
      setAvatarUrl(profile.profile_image || '');
    }
  }, [profile]);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const check = validateImageFile(file);
    if (!check.valid) {
      toast.error(check.error);
      return;
    }
    setUploading(true);
    try {
      const url = await uploadItemPhoto(file, user.id);
      setAvatarUrl(url);
      await updateProfile({ profile_image: url });
      toast.success('Profile photo updated!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error('Name must be at least 2 characters.');
      return;
    }
    setSaving(true);
    try {
      const updates = { name: name.trim() };
      if (!isAdmin && ROLES.includes(role)) {
        updates.role = role;
      }
      await updateProfile(updates);
      toast.success('Profile saved!');
    } catch (err) {
      toast.error(err.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-8">
        <h1 className="font-display text-2xl font-extrabold text-[#252638]">Account Profile</h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage how your name and community role appear on listings. Your email stays strictly
          private.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-5 border-b border-slate-100 pb-6">
          <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl bg-[#EEE8F7] text-2xl font-extrabold text-[#5B3A8E]">
            {avatarUrl ? (
              <img src={avatarUrl} alt={name} className="h-full w-full object-cover" />
            ) : (
              (name || 'U').charAt(0).toUpperCase()
            )}
          </div>
          <div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-[#252638] hover:bg-slate-50">
              <Upload className="h-4 w-4 text-[#5B3A8E]" />
              {uploading ? 'Uploading...' : 'Change Profile Photo'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarUpload}
                disabled={uploading}
                className="hidden"
              />
            </label>
            <p className="mt-1.5 text-xs text-slate-400">JPG, PNG, or WebP up to 5 MB</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="mt-6 space-y-5">
          <div>
            <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              <User className="h-3.5 w-3.5" />
              Display Name
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-[#5B3A8E] focus:bg-white"
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              <Mail className="h-3.5 w-3.5" />
              Private Email (Never Shown Publicly)
            </label>
            <input
              type="email"
              disabled
              value={profile?.email || user?.email || ''}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-500 cursor-not-allowed"
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              <Shield className="h-3.5 w-3.5" />
              Community Role
            </label>
            {isAdmin ? (
              <div className="mt-1.5 rounded-xl border border-[#5B3A8E]/30 bg-[#EEE8F7]/60 px-3.5 py-2.5 text-sm font-bold text-[#5B3A8E]">
                Administrator
              </div>
            ) : (
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-[#5B3A8E] focus:bg-white"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            )}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#5B3A8E] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#492d74] disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </form>
      </div>
    </div>
  );
}
