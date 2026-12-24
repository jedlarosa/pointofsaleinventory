import { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import FlashMessage from '../../Components/FlashMessage';
import Pagination from '../../Components/Pagination';
import {
  Avatar,
  ConfirmModal,
  EmptyState,
  PageHeader,
  StatusBadge,
} from '../../Components/UI';
import { IconEdit, IconFilter, IconPlus, IconTrash, IconUsers } from '../../Components/Icons';
import {
  BTN_PRIMARY,
  CARD_CLASS,
  INPUT_CLASS,
  ROLE_LABELS,
  SELECT_CLASS,
  TABLE_WRAP_CLASS,
  TH_CLASS,
  roleBadgeClass,
} from '../../lib/format';

export default function UsersIndex({ users, roles, filters }) {
  const { auth, flash } = usePage().props;
  const [search, setSearch] = useState(filters?.search ?? '');
  const [role, setRole] = useState(filters?.role ?? '');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const submitFilter = (event) => {
    event.preventDefault();
    router.get('/users', { search, role }, { preserveState: true, replace: true });
  };

  return (
    <AuthenticatedLayout>
      <Head title="Users & Roles" />

      <main>
        <div className="mx-auto max-w-(--breakpoint-2xl) p-4 md:p-6">
          <PageHeader
            title="Users & Roles"
            subtitle="Manage Admin, Manager, Cashier, and Inventory Staff accounts scoped to their assigned branches."
            breadcrumb="Users & Roles"
            actions={
              <Link href="/users/create" className={BTN_PRIMARY}>
                <IconPlus className="h-4 w-4" />
                Add Team Member
              </Link>
            }
          />

          <FlashMessage message={flash?.success} error={flash?.error} />

          <div className={CARD_CLASS}>
            <form onSubmit={submitFilter} className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-12">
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
                <button type="submit" className={`${BTN_PRIMARY} w-full`}>
                  <IconFilter className="h-4 w-4" />
                  Filter
                </button>
              </div>
            </form>

            <div className={TABLE_WRAP_CLASS}>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
                  <thead className="bg-gray-50 dark:bg-gray-900/60">
                    <tr>
                      <th className={TH_CLASS}>Team Member</th>
                      <th className={TH_CLASS}>Username</th>
                      <th className={TH_CLASS}>Role</th>
                      <th className={TH_CLASS}>Branch Scope</th>
                      <th className={TH_CLASS}>Status</th>
                      <th className={`${TH_CLASS} text-right`}>Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 bg-white text-sm dark:divide-gray-800 dark:bg-transparent">
                    {users.data.length === 0 ? (
                      <tr>
                        <td colSpan={6}>
                          <EmptyState
                            icon={<IconUsers className="h-5 w-5" />}
                            title="No team members match"
                            description="Try adjusting your search or role filter."
                          />
                        </td>
                      </tr>
                    ) : (
                      users.data.map((u) => (
                        <tr key={u.id} className="transition hover:bg-gray-50/70 dark:hover:bg-white/[0.02]">
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-3">
                              <Avatar name={u.name} image={u.profile_picture} />
                              <div>
                                <p className="font-semibold text-gray-900 dark:text-white">{u.name}</p>
                                <p className="text-xs text-gray-400">{u.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 font-mono text-xs text-gray-600 dark:text-gray-300">
                            @{u.username}
                          </td>
                          <td className="px-4 py-3.5">
                            <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${roleBadgeClass(u.role)}`}>
                              {ROLE_LABELS[u.role] ?? u.role}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            {u.role === 'admin' ? (
                              <span className="rounded-md bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
                                All Branches
                              </span>
                            ) : (
                              <div className="flex flex-wrap gap-1">
                                {u.stores?.length ? (
                                  u.stores.map((s) => (
                                    <span
                                      key={s.id}
                                      className="rounded-md bg-gray-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                                    >
                                      {s.code}
                                    </span>
                                  ))
                                ) : (
                                  <span className="text-xs text-error-500">Unassigned</span>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            <StatusBadge status={u.is_active ? 'active' : 'inactive'} />
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <Link
                                href={`/users/${u.id}/edit`}
                                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                              >
                                <IconEdit className="h-3.5 w-3.5" />
                                Edit
                              </Link>
                              {auth?.user?.id !== u.id && (
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(u)}
                                  className="rounded-lg border border-error-200 p-1.5 text-error-600 hover:bg-error-50 dark:border-error-500/30 dark:text-error-400"
                                >
                                  <IconTrash className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <Pagination links={users.links} />
          </div>
        </div>
      </main>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Remove Team Member"
        message={`Remove "${deleteTarget?.name}" (@${deleteTarget?.username})? Accounts with sales or inventory audit history will be safely deactivated instead of permanently deleted.`}
        confirmLabel="Remove / Deactivate"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          const target = deleteTarget;
          setDeleteTarget(null);
          router.delete(`/users/${target.id}`);
        }}
      />
    </AuthenticatedLayout>
  );
}
