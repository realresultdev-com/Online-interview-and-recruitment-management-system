import { useState } from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import { useAuth } from '../hooks/useAuth';
import { authService } from '../services/authService';
import { useToast } from '../hooks/useToast';

export default function ProfileSettingsPage() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();

  const [profile, setProfile] = useState({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    phone: user?.phone || '',
  });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await authService.updateProfile(profile);
      await refreshUser();
      toast.success('Account details updated');
    } catch (err) {
      toast.error(err);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setSavingPassword(true);
    try {
      await authService.changePassword(passwords);
      setPasswords({ currentPassword: '', newPassword: '' });
      toast.success('Password updated successfully');
    } catch (err) {
      toast.error(err);
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl space-y-6">
        <h1 className="text-2xl font-bold">Account Settings</h1>

        <form onSubmit={handleSaveProfile} className="card p-6 space-y-4">
          <h2 className="text-lg font-semibold">Personal Information</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="First Name"
              required
              value={profile.first_name}
              onChange={(e) => setProfile({ ...profile, first_name: e.target.value })}
            />
            <Input
              label="Last Name"
              required
              value={profile.last_name}
              onChange={(e) => setProfile({ ...profile, last_name: e.target.value })}
            />
          </div>
          <Input label="Email" disabled value={user?.email || ''} />
          <Input
            label="Phone"
            value={profile.phone}
            onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
          />
          <div className="flex justify-end">
            <Button type="submit" loading={savingProfile}>
              Save Changes
            </Button>
          </div>
        </form>

        <form onSubmit={handleChangePassword} className="card p-6 space-y-4">
          <h2 className="text-lg font-semibold">Security & Password</h2>
          <Input
            label="Current Password"
            type="password"
            required
            value={passwords.currentPassword}
            onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
          />
          <Input
            label="New Password (min. 8 characters)"
            type="password"
            required
            minLength={8}
            value={passwords.newPassword}
            onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
          />
          <div className="flex justify-end">
            <Button type="submit" variant="secondary" loading={savingPassword}>
              Update Password
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
