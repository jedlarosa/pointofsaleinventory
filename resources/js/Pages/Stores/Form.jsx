import { Head, Link, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import Breadcrumb from '../../Components/Breadcrumb';
import { CARD_CLASS, INPUT_CLASS, LABEL_CLASS, ROLE_LABELS } from '../../lib/format';

export default function StoreForm({ store, employees, assignedUserIds }) {
  const isEdit = Boolean(store);

  const { data, setData, post, put, processing, errors } = useForm({
    name: store?.name ?? '',
    code: store?.code ?? '',
    address: store?.address ?? '',
    phone: store?.phone ?? '',
    email: store?.email ?? '',
    is_active: store?.is_active ?? true,
    user_ids: assignedUserIds ?? [],
  });

  const toggleUser = (id) => {
    const exists = data.user_ids.includes(id);
    setData(
      'user_ids',
      exists ? data.user_ids.filter((item) => item !== id) : [...data.user_ids, id],
    );
  };

  const submit = (event) => {
    event.preventDefault();
    if (isEdit) {
      put(`/stores/${store.id}`);
    } else {
      post('/stores');
    }
  };

  return (
    <AuthenticatedLayout>
      <Head title={isEdit ? `Edit ${store.name}` : 'Create Store'} />

      <main>
        <div className="mx-auto max-w-4xl p-4 md:p-6">
          <Breadcrumb pageName={isEdit ? 'Edit Store' : 'Create Store'} />

          <div className={CARD_CLASS}>
            <h3 className="mb-6 text-lg font-semibold text-gray-800 dark:text-white/90">
              {isEdit ? `Update Branch: ${store.name}` : 'Add New Store Branch'}
            </h3>

            {Object.keys(errors).length > 0 && (
              <div className="mb-5 rounded-xl border border-error-200 bg-error-50 p-4 text-sm text-error-700 dark:border-error-500/30 dark:bg-error-500/15 dark:text-error-400">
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
                  <label htmlFor="name" className={LABEL_CLASS}>
                    Store Name *
                  </label>
                  <input
                    id="name"
                    type="text"
                    required
                    value={data.name}
                    onChange={(e) => setData('name', e.target.value)}
                    placeholder="e.g., Davao City Downtown Branch"
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label htmlFor="code" className={LABEL_CLASS}>
                    Branch Code *
                  </label>
                  <input
                    id="code"
                    type="text"
                    required
                    value={data.code}
                    onChange={(e) => setData('code', e.target.value.toUpperCase())}
                    placeholder="e.g., DVO-04"
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="md:col-span-2">
                  <label htmlFor="address" className={LABEL_CLASS}>
                    Complete Address *
                  </label>
                  <textarea
                    id="address"
                    rows={2}
                    required
                    value={data.address}
                    onChange={(e) => setData('address', e.target.value)}
                    placeholder="Street, Barangay, City, Province"
                    className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-800 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
                  />
                </div>

                <div>
                  <label htmlFor="phone" className={LABEL_CLASS}>
                    Contact Number
                  </label>
                  <input
                    id="phone"
                    type="text"
                    value={data.phone}
                    onChange={(e) => setData('phone', e.target.value)}
                    placeholder="+63 2 8123 4567"
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label htmlFor="email" className={LABEL_CLASS}>
                    Branch Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={data.email}
                    onChange={(e) => setData('email', e.target.value)}
                    placeholder="branch@tindahanph.com"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-gray-700 dark:text-gray-300">
                <input
                  type="checkbox"
                  checked={data.is_active}
                  onChange={(e) => setData('is_active', e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500"
                />
                Store is active and open for operations
              </label>

              <div className="border-t border-gray-200 pt-5 dark:border-gray-800">
                <p className="mb-3 text-sm font-semibold text-gray-800 dark:text-white/90">
                  Assign Employees to This Store
                </p>
                {employees.length === 0 ? (
                  <p className="text-sm text-gray-500">No assignable employees yet.</p>
                ) : (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {employees.map((emp) => (
                      <label
                        key={emp.id}
                        className="flex cursor-pointer items-center justify-between rounded-xl border border-gray-200 p-3 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-white/[0.02]"
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={data.user_ids.includes(emp.id)}
                            onChange={() => toggleUser(emp.id)}
                            className="h-4 w-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500"
                          />
                          <div>
                            <p className="text-sm font-medium text-gray-800 dark:text-white/90">{emp.name}</p>
                            <p className="text-xs text-gray-500">
                              @{emp.username} · {ROLE_LABELS[emp.role] ?? emp.role}
                            </p>
                          </div>
                        </div>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={processing}
                  className="rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-brand-600 disabled:opacity-60"
                >
                  {processing ? 'Saving...' : isEdit ? 'Update Store' : 'Create Store'}
                </button>
                <Link
                  href="/stores"
                  className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300"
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
