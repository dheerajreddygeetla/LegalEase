import { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { User, Mail, Briefcase, Trash2, Edit2, Save, X, KeyRound, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { useTheme } from '../hooks/useTheme';
import { STATES, OCCUPATIONS, EDUCATION_LEVELS, CATEGORIES } from '../utils/constants';
import { generateInitials } from '../utils/helpers';
import * as userService from '../services/userService';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Select from '../components/common/Select';
import Badge from '../components/common/Badge';
import Modal from '../components/common/Modal';
import toast from 'react-hot-toast';

const buildFormData = (user) => ({
  name: user?.name || '',
  email: user?.email || '',
  state: user?.state || user?.profile?.state || '',
  occupation: user?.profile?.occupation || '',
  income: user?.profile?.income !== undefined && user?.profile?.income !== null ? String(user.profile.income) : '',
  education: user?.profile?.education || '',
  category: user?.profile?.category || '',
  age: user?.profile?.age !== undefined && user?.profile?.age !== null ? String(user.profile.age) : '',
  isFarmer: !!user?.profile?.isFarmer,
  isStudent: !!user?.profile?.isStudent,
  isRural: !!user?.profile?.isRural,
});

const Profile = () => {
  const { user, logout, updateUser } = useAuth();
  const { t } = useLanguage();
  const { theme } = useTheme();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [formData, setFormData] = useState(buildFormData(user));

  useEffect(() => {
    setFormData(buildFormData(user));
  }, [user]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const response = await userService.updateProfile({
        name: formData.name,
        state: formData.state,
        profile: {
          age: formData.age ? Number(formData.age) : undefined,
          state: formData.state,
          occupation: formData.occupation,
          income: formData.income ? Number(formData.income) : undefined,
          education: formData.education,
          category: formData.category,
          isFarmer: formData.isFarmer,
          isStudent: formData.isStudent,
          isRural: formData.isRural,
        },
      });
      updateUser({ ...user, ...response.data.data });
      setIsEditing(false);
      toast.success('Citizen profile updated successfully');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update profile.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setFormData(buildFormData(user));
    setIsEditing(false);
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters long');
      return;
    }

    setIsChangingPassword(true);
    try {
      await userService.changePassword(passwordForm.currentPassword, passwordForm.newPassword);
      toast.success('Password changed successfully');
      setShowPasswordModal(false);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to change password');
    } finally {
      setIsChangingPassword(false);
    }
  };

  const confirmDeleteAccount = async () => {
    setIsDeleting(true);
    try {
      await userService.deleteAccount();
      toast.success('Account deleted successfully');
      logout();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete account.');
      setIsDeleting(false);
    }
  };

  const stateOptions = [{ value: '', label: 'Select State' }, ...STATES.map((s) => ({ value: s, label: s }))];
  const occupationOptions = [{ value: '', label: 'Select Occupation' }, ...OCCUPATIONS.map((o) => ({ value: o, label: o }))];
  const educationOptions = [{ value: '', label: 'Select Education' }, ...EDUCATION_LEVELS.map((e) => ({ value: e, label: e }))];
  const categoryOptions = [{ value: '', label: 'Select Category' }, ...CATEGORIES.map((c) => ({ value: c, label: c }))];

  const profileFields = [
    formData.name,
    formData.email,
    formData.state,
    formData.occupation,
    formData.income,
    formData.education,
    formData.category,
    formData.age,
  ];
  const completedFieldsCount = profileFields.filter(Boolean).length;
  const completeness = Math.round((completedFieldsCount / profileFields.length) * 100);

  return (
    <div className="space-y-8">
      <Helmet>
        <title>Citizen Profile | LegalEase AI</title>
      </Helmet>

      <div className="pb-6 border-b border-border">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-primary font-sans">
          {t('myProfile') || 'Citizen Profile & Preferences'}
        </h1>
        <p className="text-sm text-muted mt-1">
          Manage your verified demographic data, language preferences, and security settings.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-6">
          <Card variant="glass-strong" radius="2xl" className="text-center" style={{ background: 'rgba(14, 18, 32, 0.94)', border: '1px solid rgba(255, 255, 255, 0.25)' }}>
            <div className="w-24 h-24 rounded-full bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center text-brand-600 dark:text-brand-400 text-3xl font-bold mx-auto mb-4 border border-amber-500/20 shadow-md">
              {generateInitials(user?.name)}
            </div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-1">
              {user?.name || 'Citizen'}
            </h2>
            <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">{user?.email}</p>
            <div className="flex items-center justify-center gap-2 mb-6">
              <Badge variant="info">{theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</Badge>
              <Badge variant="success">Verified Citizen</Badge>
            </div>

            {/* Completeness Bar */}
            <div className="pt-4 border-t border-slate-700/50 text-left">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-slate-400 font-medium">Profile Completeness</span>
                <span className="text-amber-400 font-bold">{completeness}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-all duration-500"
                  style={{ width: `${completeness}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-2">
                Higher completeness ensures 99% accuracy in welfare scheme evaluations.
              </p>
            </div>
          </Card>

          <Card variant="glass-strong" radius="2xl" className="space-y-3" style={{ background: 'rgba(14, 18, 32, 0.94)', border: '1px solid rgba(255, 255, 255, 0.25)' }}>
            {user?.authProvider !== 'google' && (
              <Button
                variant="secondary"
                fullWidth
                iconLeft={<KeyRound className="w-4 h-4" />}
                onClick={() => setShowPasswordModal(true)}
              >
                Change Password
              </Button>
            )}

            <Button
              variant="danger"
              fullWidth
              iconLeft={<Trash2 className="w-4 h-4" />}
              onClick={() => setShowDeleteModal(true)}
            >
              {t('deleteAccount') || 'Delete Account'}
            </Button>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Card variant="glass-strong" radius="2xl" style={{ background: 'rgba(14, 18, 32, 0.94)', border: '1px solid rgba(255, 255, 255, 0.25)' }}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                {t('personalInfo')}
              </h2>
              {!isEditing ? (
                <Button
                  size="sm"
                  variant="secondary"
                  iconLeft={<Edit2 className="w-4 h-4" />}
                  onClick={() => setIsEditing(true)}
                >
                  Edit Profile
                </Button>
              ) : (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    iconLeft={<X className="w-4 h-4" />}
                    onClick={handleCancel}
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    loading={isSaving}
                    iconLeft={<Save className="w-4 h-4" />}
                    onClick={handleSave}
                  >
                    Save Changes
                  </Button>
                </div>
              )}
            </div>

            <div className="space-y-6">
              <Input
                label="Full Name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                disabled={!isEditing}
                iconLeft={<User className="w-5 h-5 text-gray-400" />}
              />

              <Input
                label="Email Address"
                type="email"
                value={formData.email}
                disabled
                helperText="Email is permanently linked to your account"
                iconLeft={<Mail className="w-5 h-5 text-gray-400" />}
              />

              <Input
                label="Age (Years)"
                type="number"
                placeholder="e.g., 28"
                value={formData.age}
                onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                disabled={!isEditing}
              />

              <Select
                label="State of Residence"
                options={stateOptions}
                value={formData.state}
                onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                disabled={!isEditing}
              />

              <Select
                label="Primary Occupation"
                options={occupationOptions}
                value={formData.occupation}
                onChange={(e) => setFormData({ ...formData, occupation: e.target.value })}
                disabled={!isEditing}
              />

              <Input
                label="Annual Household Income (₹)"
                type="number"
                placeholder="e.g., 300000"
                value={formData.income}
                onChange={(e) => setFormData({ ...formData, income: e.target.value })}
                disabled={!isEditing}
                iconLeft={<Briefcase className="w-5 h-5 text-gray-400" />}
              />

              <Select
                label="Education Level"
                options={educationOptions}
                value={formData.education}
                onChange={(e) => setFormData({ ...formData, education: e.target.value })}
                disabled={!isEditing}
              />

              <Select
                label="Social Category"
                options={categoryOptions}
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                disabled={!isEditing}
              />

              <div className="pt-2 border-t border-slate-700/50">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-3">
                  Affirmative Action & Beneficiary Status
                </label>
                <div className="flex flex-wrap gap-6">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isFarmer}
                      onChange={(e) => setFormData({ ...formData, isFarmer: e.target.checked })}
                      disabled={!isEditing}
                      className="rounded border-gray-300 text-brand-600 focus:ring-brand-500 disabled:opacity-60"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">Farmer / Agriculturalist</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isStudent}
                      onChange={(e) => setFormData({ ...formData, isStudent: e.target.checked })}
                      disabled={!isEditing}
                      className="rounded border-gray-300 text-brand-600 focus:ring-brand-500 disabled:opacity-60"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">Student</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isRural}
                      onChange={(e) => setFormData({ ...formData, isRural: e.target.checked })}
                      disabled={!isEditing}
                      className="rounded border-gray-300 text-brand-600 focus:ring-brand-500 disabled:opacity-60"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">Rural Resident</span>
                  </label>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Change Password Modal */}
      <Modal
        isOpen={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
        title="Change Password"
        size="md"
      >
        <form onSubmit={handleChangePassword} className="space-y-4">
          <Input
            label="Current Password"
            type="password"
            required
            value={passwordForm.currentPassword}
            onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
            placeholder="Enter current password"
          />
          <Input
            label="New Password"
            type="password"
            required
            value={passwordForm.newPassword}
            onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
            placeholder="At least 6 characters"
          />
          <Input
            label="Confirm New Password"
            type="password"
            required
            value={passwordForm.confirmPassword}
            onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
            placeholder="Re-enter new password"
          />
          <div className="flex gap-3 justify-end pt-2">
            <Button variant="ghost" type="button" onClick={() => setShowPasswordModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" loading={isChangingPassword}>
              Update Password
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Account Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Delete Citizen Account"
        size="md"
      >
        <div className="space-y-4">
          <p className="text-gray-600 dark:text-gray-400">
            {t('confirmDelete') || 'Are you sure you want to permanently delete your account?'}
          </p>
          <p className="text-sm text-danger font-medium">
            This action cannot be undone. All your uploaded documents, consultation history, and saved welfare schemes will be deleted immediately.
          </p>
          <div className="flex gap-3 justify-end pt-2">
            <Button variant="ghost" onClick={() => setShowDeleteModal(false)} disabled={isDeleting}>
              Cancel
            </Button>
            <Button variant="danger" loading={isDeleting} onClick={confirmDeleteAccount}>
              Delete Account
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Profile;
