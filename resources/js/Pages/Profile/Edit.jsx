import { Head, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import Breadcrumb from '../../Components/Breadcrumb';
import FlashMessage from '../../Components/FlashMessage';
import { CARD_CLASS, INPUT_CLASS, LABEL_CLASS } from '../../lib/format';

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
          <Breadcrumb pageName="My Profile" />
          <FlashMessage message={flash?.success} error={flash?.error} />

          <div className={CARD_CLASS}>
            <h3 className="mb-6 text-lg font-semibold text-gray-800 dark:text-white/90">Account Profile</h3>

            {Object.keys(errors).length > 0 && (
              <div className="mb-4 rounded-xl border border-error-200 bg-error-50 p-3 text-sm text-error-700">
                {Object.values(errors).map((err, i) => (
                  <p key={i}>{err}</p>
                ))}
              </div>
            )}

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

              <div>
                <label className={LABEL_CLASS}>New Password (Optional)</label>
                <input
                  type="password"
                  value={data.password}
                  onChange={(e) => setData('password', e.target.value)}
                  placeholder="Leave blank to keep current password"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Profile Picture</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setData('profile_picture', e.target.files[0])}
                  className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 file:mr-3 file:rounded-md file:border-0 file:bg-brand-500 file:px-3 file:py-1.5 file:text-white dark:border-gray-700 dark:text-gray-300"
                />
              </div>

              <button
                type="submit"
                disabled={processing}
                className="rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60"
              >
                {processing ? 'Updating...' : 'Save Profile'}
              </button>
            </form>
          </div>
        </div>
      </main>
    </AuthenticatedLayout>
  );
}
