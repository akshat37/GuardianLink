import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Phone, LogOut, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { profileApi } from '../lib/api';
import { useAuthStore } from '../store/authStore';
import { Button } from '../components/ui/Button';

export default function Settings() {
  const { user, updateUser, logout } = useAuthStore();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name ?? '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    const trimmed = name.trim();
    if (trimmed.length < 2) { toast.error('Name must be at least 2 characters'); return; }
    setSaving(true);
    try {
      const r = await profileApi.update(trimmed);
      updateUser({ name: r.data.name });
      setSaved(true);
      toast.success('Profile saved');
      setTimeout(() => setSaved(false), 3000);
    } catch {
      toast.error('Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="mx-auto max-w-lg p-4 md:p-6">
      <h1 className="mb-6 text-xl font-bold text-gray-900">Settings</h1>

      {/* Profile section */}
      <div className="mb-4 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-gray-700">
          <User size={15} /> Profile
        </h2>

        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">Display Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => { setName(e.target.value); setSaved(false); }}
              onKeyDown={(e) => e.key === 'Enter' && void handleSave()}
              placeholder="e.g. Raju Kumar"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-danger focus:ring-1 focus:ring-danger"
            />
            <p className="mt-1 text-xs text-gray-400">
              Shown on SOS alerts and the family dashboard
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">Mobile Number</label>
            <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2">
              <Phone size={14} className="text-gray-400" />
              <span className="text-sm text-gray-600">{user?.phone}</span>
              <span className="ml-auto rounded bg-gray-200 px-1.5 py-0.5 text-[10px] text-gray-500">
                read-only
              </span>
            </div>
          </div>

          <Button
            variant="primary"
            className="w-full gap-2"
            loading={saving}
            onClick={() => void handleSave()}
            disabled={saved}
          >
            {saved ? <><Check size={14} /> Saved</> : 'Save Profile'}
          </Button>
        </div>
      </div>

      {/* Account section */}
      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="mb-4 text-sm font-semibold text-gray-700">Account</h2>
        <div className="mb-4 flex items-center justify-between text-sm">
          <span className="text-gray-500">Role</span>
          <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium capitalize text-blue-700">
            {user?.role}
          </span>
        </div>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-2 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-medium text-danger hover:bg-red-50 transition-colors"
        >
          <LogOut size={15} />
          Log out
        </button>
      </div>
    </div>
  );
}
