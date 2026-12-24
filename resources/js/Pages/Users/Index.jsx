import { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import Breadcrumb from '../../Components/Breadcrumb';
import FlashMessage from '../../Components/FlashMessage';
import Pagination from '../../Components/Pagination';
import {
  CARD_CLASS,
  INPUT_CLASS,
  ROLE_LABELS,
  SELECT_CLASS,
  roleBadgeClass,
  statusBadgeClass,
} from '../../lib/format';

export default function UsersIndex({ users, roles, filters }) {
  const { auth, flash } = usePage().props;
  const [search, setSearch] = useState(filters?.search ?? '');
  const [role, setRole] = useState(filters?.role ?? '');

  const submitFilter = (event) => {
    event.preventDefault();
    router.get('/users', { search, role }, { preserveState: true, replace: true });
  };

  const destroyUser = (user) => {
    if (confirm(`Remove or deactivate "${user.name}"?`)) {
      router.delete(`/users/${user.id}`);
    }
  };

  return (
    <AuthenticatedLayout>
      <Head title="Users & Roles" />

      <main>
        <div className="mx-auto max-w-(--breakpoint-2xl) p-4 md:p-6">
          <Breadcrumb pageName="Users & Roles" />
          <FlashMessage message={flash?.success} error={flash?.error} />

          <div className={CARD_CLASS}>
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">Team &amp; Access Control</h3>
                <p className="text-sm text-gray-500">
                  Assign Admin, Manager, Cashier, and Inventory Staff roles scoped to their branches.
                </p>
              </div>
              <Link
                href="/users/create"
                className="inline-flex h-11 items-center rounded-lg bg-brand-500 px-4 text-sm font-medium text-white hover:bg-brand-600"
              >
                + Add User
              </Link>
            </div>

            <form onSubmit={submitFilter} className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="sm:col-span-6">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, username, or email..."
                  className={INPUT_CLASS}
                />
              </div>
              <div className="sm:col-span-4">
                <select value={role} onChange={(e) => setRole(e.target.value)} className={SELECT_CLASS}>
                  <option value="">All Roles</option>
                  {Object.entries(roles).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="h-11 w-full rounded-lg bg-brand-500 text-sm font-medium text-white hover:bg-brand-600"
                >
                  Filter
                </button>
              </div>
            </form>

            <div className="overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
                  <thead className="bg-gray-50 dark:bg-gray-900/40">
                    <tr>
                      {['User', 'Username', 'Role', 'Assigned Stores', 'Status', 'Actions'].map((h) => (
                        <th
                          key={h}
                          className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 bg-white text-sm dark:divide-gray-800 dark:bg-transparent">
                    {users.data.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                          No users found.
                        </td>
                      </tr>
                    )}

                    {users.data.map((u) => (
                      <tr key={u.id}>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            {u.profile_picture ? (
                              <img
                                src={`/storage/${u.profile_picture}`}
                                alt={u.name}
                                className="h-10 w-10 rounded-full object-cover"
                              />
                            ) : (
                              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
                                {u.name?.charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div>
                              <p className="font-semibold text-gray-900 dark:text-white">{u.name}</p>
                              <p className="text-xs text-gray-500">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-gray-600 dark:text-gray-300">
                          @{u.username}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${roleBadgeClass(u.role)}`}>
                            {ROLE_LABELS[u.role] ?? u.role}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          {u.role === 'admin' ? (
                            <span className="text-xs font-medium text-gray-500">All Branches</span>
                          ) : (
                            <div className="flex flex-wrap gap-1">
                              {u.stores?.length ? (
                                u.stores.map((s) => (
                                  <span
                                    key={s.id}
                                    className="rounded bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                                  >
                                    {s.code}
                                  </span>
                                ))
                              ) : (
                                <span className="text-xs text-error-500">None assigned</span>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(
                              u.is_active ? 'active' : 'inactive',
                            )}`}
                          >
                            {u.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <div className="inline-flex items-center gap-2">
                            <Link
                              href={`/users/${u.id}/edit`}
                              className="rounded-lg border border-brand-500 px-2.5 py-1 text-xs font-medium text-brand-600 hover:bg-brand-50 dark:text-brand-400"
                            >
                              Edit
                            </Link>
                            {auth?.user?.id !== u.id && (
                              <button
                                type="button"
                                onClick={() => destroyUser(u)}
                                className="rounded-lg border border-error-500 px-2.5 py-1 text-xs font-medium text-error-600 hover:bg-error-50"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <Pagination links={users.links} />
          </div>
        </div>
      </main>
    </AuthenticatedLayout>
  );
}
