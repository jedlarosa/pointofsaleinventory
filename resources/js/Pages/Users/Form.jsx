import { Head, Link, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import Breadcrumb from '../../Components/Breadcrumb';
import { CARD_CLASS, INPUT_CLASS, LABEL_CLASS, SELECT_CLASS } from '../../lib/format';

export default function UserFormPage({ managedUser, roles, stores, assignedStoreIds }) {
  const isEdit = Boolean(managedUser);
  const roleKeys = Object.keys(roles);

  const { data, setData, post, processing, errors } = useForm({
    _method: isEdit ? 'put' : 'post',
    name: managedUser?.name ?? '',
    username: managedUser?.username ?? '',
    email: managedUser?.email ?? '',
    phone: managedUser?.phone ?? '',
    role: managedUser?.role ?? roleKeys[0] ?? 'cashier',
    password: '',
    is_active: managedUser?.is_active ?? true,
    profile_picture: null,
    store_ids: assignedStoreIds ?? [],
  });

  const toggleStore = (id) => {
    setData(
      'store_ids',
      data.store_ids.includes(id) ? data.store_ids.filter((s) => s !== id) : [...data.store_ids, id],
    );
  };

  const submit = (event) => {
    event.preventDefault();
    post(isEdit ? `/users/${managedUser.id}` : '/users', {
      forceFormData: true,
    });
  };

  return (
    <AuthenticatedLayout>
      <Head title={isEdit ? `Edit ${managedUser.name}` : 'Create User'} />

      <main>
        <div className="mx-auto max-w-3xl p-4 md:p-6">
          <Breadcrumb pageName={isEdit ? 'Edit User' : 'Create User'} />

          <div className={CARD_CLASS}>
            <h3 className="mb-6 text-lg font-semibold text-gray-800 dark:text-white/90">
              {isEdit ? `Update User: ${managedUser.name}` : 'Create Team Account'}
            </h3>

            {Object.keys(errors).length > 0 && (
              <div className="mb-5 rounded-xl border border-error-200 bg-error-50 p-4 text-sm text-error-700">
                <ul className="list-disc space-y-1 pl-5">
                  {Object.values(errors).map((err, idx) => (
                    <li key={idx}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            <form onSubmit={submit} className="space-y-5">
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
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
                  <label className={LABEL_CLASS}>Username *</label>
                  <input
                    type="text"
                    required
                    value={data.username}
                    onChange={(e) => setData('username', e.target.value)}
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
                    placeholder="+63 917 000 0000"
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className={LABEL_CLASS}>Role *</label>
                  <select value={data.role} onChange={(e) => setData('role', e.target.value)} className={SELECT_CLASS}>
                    {Object.entries(roles).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={LABEL_CLASS}>Password {isEdit ? '(Leave blank to keep)' : '*'}</label>
                  <input
                    type="password"
                    required={!isEdit}
                    value={data.password}
                    onChange={(e) => setData('password', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="md:col-span-2">
                  <label className={LABEL_CLASS}>Profile Photo</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setData('profile_picture', e.target.files[0])}
                    className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 file:mr-3 file:rounded-md file:border-0 file:bg-brand-500 file:px-3 file:py-1.5 file:text-white dark:border-gray-700 dark:text-gray-300"
                  />
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-gray-700 dark:text-gray-300">
                <input
                  type="checkbox"
                  checked={data.is_active}
                  onChange={(e) => setData('is_active', e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-brand-500"
                />
                Account is active (can sign in)
              </label>

              {data.role !== 'admin' && (
                <div className="border-t border-gray-200 pt-5 dark:border-gray-800">
                  <p className="mb-3 text-sm font-semibold text-gray-800 dark:text-white/90">
                    Assigned Store Branches
                  </p>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {stores.map((s) => (
                      <label
                        key={s.id}
                        className="flex cursor-pointer items-center gap-3 rounded-xl border border-gray-200 p-3 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-white/[0.02]"
                      >
                        <input
                          type="checkbox"
                          checked={data.store_ids.includes(s.id)}
                          onChange={() => toggleStore(s.id)}
                          className="h-4 w-4 rounded border-gray-300 text-brand-500"
                        />
                        <div>
                          <p className="text-sm font-medium text-gray-800 dark:text-white">{s.name}</p>
                          <p className="text-xs text-gray-500">{s.code}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={processing}
                  className="rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60"
                >
                  {processing ? 'Saving...' : isEdit ? 'Update User' : 'Create User'}
                </button>
                <Link
                  href="/users"
                  className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 dark:border-gray-700 dark:text-gray-300"
                >
                  Cancel
                </Link>
              </div>
            </form>
          </div>
        </div>
      </main>
    </AuthenticatedLayout>
  );
}
