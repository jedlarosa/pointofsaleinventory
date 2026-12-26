import { Head, Link, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import { Avatar, FormErrors, PageHeader, ToggleSwitch } from '../../Components/UI';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
  ROLE_LABELS,
  TEXTAREA_CLASS,
  roleBadgeClass,
} from '../../lib/format';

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
          <PageHeader
            title={isEdit ? `Edit ${store.name}` : 'New Store Branch'}
            subtitle="Configure branch identity, contact info, and assigned staff permissions."
            breadcrumb={[
              { label: 'Store Branches', href: '/stores' },
              { label: isEdit ? store.code : 'New Branch' },
            ]}
          />

          <div className={CARD_CLASS}>
            <FormErrors errors={errors} />

            <form onSubmit={submit} className="space-y-6">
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
                    className={`${INPUT_CLASS} font-mono uppercase`}
                  />
                </div>

                <div className="md:col-span-2">
                  <label htmlFor="address" className={LABEL_CLASS}>
                    Complete Branch Address *
                  </label>
                  <textarea
                    id="address"
                    rows={2}
                    required
                    value={data.address}
                    onChange={(e) => setData('address', e.target.value)}
                    placeholder="Unit/Street, Barangay, City, Province"
                    className={TEXTAREA_CLASS}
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
                    placeholder="branch@cyberwrath.tech"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <ToggleSwitch
                checked={data.is_active}
                onChange={(val) => setData('is_active', val)}
                label="Branch is active"
                description="Active branches appear in the POS register, transfers, and purchasing menus."
              />

              <div className="border-t border-gray-100 pt-5 dark:border-gray-800">
                <div className="mb-3 flex items-center justify-between">
                  <h4 className="text-sm font-bold text-gray-900 dark:text-white">Assigned Branch Employees</h4>
                  <span className="text-xs text-gray-500">{data.user_ids.length} selected</span>
                </div>
                {employees.length === 0 ? (
                  <p className="text-sm text-gray-500">No assignable employees yet.</p>
                ) : (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {employees.map((emp) => {
                      const checked = data.user_ids.includes(emp.id);

                      return (
                        <label
                          key={emp.id}
                          className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 transition ${
                            checked
                              ? 'border-brand-400 bg-brand-50/40 dark:border-brand-600 dark:bg-brand-500/10'
                              : 'border-gray-200 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-white/[0.02]'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleUser(emp.id)}
                              className="h-4 w-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500"
                            />
                            <Avatar name={emp.name} size="sm" />
                            <div>
                              <p className="text-sm font-semibold text-gray-900 dark:text-white">{emp.name}</p>
                              <p className="text-xs text-gray-500">@{emp.username}</p>
                            </div>
                          </div>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${roleBadgeClass(emp.role)}`}>
                            {ROLE_LABELS[emp.role] ?? emp.role}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3 border-t border-gray-100 pt-5 dark:border-gray-800">
                <button type="submit" disabled={processing} className={BTN_PRIMARY}>
                  {processing ? 'Saving...' : isEdit ? 'Update Store Branch' : 'Create Store Branch'}
                </button>
                <Link href="/stores" className={BTN_SECONDARY}>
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
