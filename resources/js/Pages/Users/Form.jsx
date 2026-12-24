import { Head, Link, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import { FormErrors, PageHeader, ToggleSwitch } from '../../Components/UI';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
  SELECT_CLASS,
} from '../../lib/format';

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
          <PageHeader
            title={isEdit ? `Edit ${managedUser.name}` : 'New Team Member'}
            subtitle="Configure login credentials, RBAC role, and authorized store branches."
            breadcrumb={[
              { label: 'Users & Roles', href: '/users' },
              { label: isEdit ? `@${managedUser.username}` : 'New User' },
            ]}
          />

          <div className={CARD_CLASS}>
            <FormErrors errors={errors} />

            <form onSubmit={submit} className="space-y-6">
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
                    className={`${INPUT_CLASS} font-mono`}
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
                    className="block w-full rounded-xl border border-gray-300 px-3 py-2 text-xs text-gray-700 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-500 file:px-3 file:py-1.5 file:font-semibold file:text-white dark:border-gray-700 dark:text-gray-300"
                  />
                </div>
              </div>

              <ToggleSwitch
                checked={data.is_active}
                onChange={(val) => setData('is_active', val)}
                label="Account is active"
                description="Deactivated accounts are immediately prevented from signing in."
              />

              {data.role !== 'admin' && (
                <div className="border-t border-gray-100 pt-5 dark:border-gray-800">
                  <div className="mb-3 flex items-center justify-between">
                    <h4 className="text-sm font-bold text-gray-900 dark:text-white">Assigned Store Branches</h4>
                    <span className="text-xs text-gray-500">{data.store_ids.length} assigned</span>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {stores.map((s) => {
                      const checked = data.store_ids.includes(s.id);

                      return (
                        <label
                          key={s.id}
                          className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition ${
                            checked
                              ? 'border-brand-400 bg-brand-50/40 dark:border-brand-600 dark:bg-brand-500/10'
                              : 'border-gray-200 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-white/[0.02]'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleStore(s.id)}
                            className="h-4 w-4 rounded border-gray-300 text-brand-500"
                          />
                          <div>
                            <p className="text-sm font-semibold text-gray-900 dark:text-white">{s.name}</p>
                            <p className="font-mono text-xs text-gray-500">{s.code}</p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3 border-t border-gray-100 pt-5 dark:border-gray-800">
                <button type="submit" disabled={processing} className={BTN_PRIMARY}>
                  {processing ? 'Saving...' : isEdit ? 'Update Account' : 'Create Account'}
                </button>
                <Link href="/users" className={BTN_SECONDARY}>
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
