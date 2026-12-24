import { Head, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import FlashMessage from '../../Components/FlashMessage';
import { Avatar, FormErrors, PageHeader } from '../../Components/UI';
import {
  BTN_PRIMARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
  ROLE_LABELS,
  roleBadgeClass,
} from '../../lib/format';

export default function ProfileEdit({ profileUser }) {
  const { flash } = usePage().props;

  const { data, setData, post, processing, errors } = useForm({
    _method: 'put',
    name: profileUser?.name ?? '',
    email: profileUser?.email ?? '',
    phone: profileUser?.phone ?? '',
    password: '',
    profile_picture: null,
  });

  const submit = (event) => {
    event.preventDefault();
    post('/profile', {
      forceFormData: true,
      onSuccess: () => setData('password', ''),
    });
  };

  return (
    <AuthenticatedLayout>
      <Head title="My Profile" />

      <main>
        <div className="mx-auto max-w-2xl p-4 md:p-6">
          <PageHeader
            title="My Profile"
            subtitle="Update your contact information, avatar, and password."
            breadcrumb="My Profile"
          />

          <FlashMessage message={flash?.success} error={flash?.error} />

          <div className={CARD_CLASS}>
            <div className="mb-6 flex items-center gap-4 border-b border-gray-100 pb-5 dark:border-gray-800">
              <Avatar name={profileUser?.name} image={profileUser?.profile_picture} size="lg" />
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">{profileUser?.name}</h3>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${roleBadgeClass(profileUser?.role)}`}>
                    {ROLE_LABELS[profileUser?.role] ?? profileUser?.role}
                  </span>
                </div>
                <p className="font-mono text-xs text-gray-500">@{profileUser?.username}</p>
              </div>
            </div>

            <FormErrors errors={errors} />

            <form onSubmit={submit} className="space-y-4">
              <div>
                <label className={LABEL_CLASS}>Full Name *</label>
                <input
                  type="text"
                  required
                  value={data.name}
                  onChange={(e) => setData('name', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={LABEL_CLASS}>Email *</label>
                  <input
                    type="email"
                    required
                    value={data.email}
                    onChange={(e) => setData('email', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Phone</label>
                  <input
                    type="text"
                    value={data.phone}
                    onChange={(e) => setData('phone', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div>
                <label className={LABEL_CLASS}>New Password (Optional)</label>
                <input
                  type="password"
                  value={data.password}
                  onChange={(e) => setData('password', e.target.value)}
                  placeholder="Leave blank to keep your current password"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Profile Photo</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setData('profile_picture', e.target.files[0])}
                  className="block w-full rounded-xl border border-gray-300 px-3 py-2 text-xs text-gray-700 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-500 file:px-3 file:py-1.5 file:font-semibold file:text-white dark:border-gray-700 dark:text-gray-300"
                />
              </div>

              <div className="pt-2">
                <button type="submit" disabled={processing} className={BTN_PRIMARY}>
                  {processing ? 'Updating...' : 'Save Profile Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </main>
    </AuthenticatedLayout>
  );
}
