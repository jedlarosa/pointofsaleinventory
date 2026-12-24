import { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import FlashMessage from '../../Components/FlashMessage';
import Pagination from '../../Components/Pagination';
import {
  Avatar,
  ConfirmModal,
  EmptyState,
  FormErrors,
  PageHeader,
  StatusBadge,
  ToggleSwitch,
} from '../../Components/UI';
import { IconBuilding, IconEdit, IconSearch, IconTrash } from '../../Components/Icons';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
  TABLE_WRAP_CLASS,
  TEXTAREA_CLASS,
  TH_CLASS,
  formatCurrency,
} from '../../lib/format';

export default function SuppliersIndex({ suppliers, filters }) {
  const { flash, settings } = usePage().props;
  const currency = settings?.currency_symbol || '₱';

  const [search, setSearch] = useState(filters?.search ?? '');
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const form = useForm({
    name: '',
    contact_person: '',
    phone: '',
    email: '',
    address: '',
    notes: '',
    is_active: true,
  });

  const handleSearch = (event) => {
    event.preventDefault();
    router.get('/suppliers', { search }, { preserveState: true, replace: true });
  };

  const startEdit = (supplier) => {
    setEditing(supplier);
    form.setData({
      name: supplier.name ?? '',
      contact_person: supplier.contact_person ?? '',
      phone: supplier.phone ?? '',
      email: supplier.email ?? '',
      address: supplier.address ?? '',
      notes: supplier.notes ?? '',
      is_active: Boolean(supplier.is_active),
    });
  };

  const cancelEdit = () => {
    setEditing(null);
    form.reset();
    form.setData('is_active', true);
  };

  const submitForm = (event) => {
    event.preventDefault();
    if (editing) {
      form.put(`/suppliers/${editing.id}`, {
        preserveScroll: true,
        onSuccess: () => cancelEdit(),
      });
    } else {
      form.post('/suppliers', {
        preserveScroll: true,
        onSuccess: () => {
          form.reset();
          form.setData('is_active', true);
        },
      });
    }
  };

  return (
    <AuthenticatedLayout>
      <Head title="Suppliers" />

      <main>
        <div className="mx-auto max-w-(--breakpoint-2xl) p-4 md:p-6">
          <PageHeader
            title="Suppliers"
            subtitle="Manage wholesale distributors, contact persons, and cumulative purchase volume."
            breadcrumb="Suppliers"
          />

          <FlashMessage message={flash?.success} error={flash?.error} />

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Supplier Directory */}
            <div className={`${CARD_CLASS} xl:col-span-8`}>
              <form onSubmit={handleSearch} className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1 sm:max-w-sm">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                    <IconSearch className="h-4 w-4 fill-current" />
                  </span>
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search supplier, contact, or phone..."
                    className={`${INPUT_CLASS} pl-10`}
                  />
                </div>
                <button type="submit" className={BTN_SECONDARY}>
                  Filter
                </button>
              </form>

              <div className={TABLE_WRAP_CLASS}>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
                    <thead className="bg-gray-50 dark:bg-gray-900/60">
                      <tr>
                        <th className={TH_CLASS}>Supplier</th>
                        <th className={TH_CLASS}>Contact</th>
                        <th className={`${TH_CLASS} text-right`}>POs</th>
                        <th className={`${TH_CLASS} text-right`}>Total Spend</th>
                        <th className={TH_CLASS}>Status</th>
                        <th className={`${TH_CLASS} text-right`}>Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 bg-white text-sm dark:divide-gray-800 dark:bg-transparent">
                      {suppliers.data.length === 0 ? (
                        <tr>
                          <td colSpan={6}>
                            <EmptyState
                              icon={<IconBuilding className="h-5 w-5" />}
                              title="No suppliers found"
                              description="Use the form on the right to add your first distributor."
                            />
                          </td>
                        </tr>
                      ) : (
                        suppliers.data.map((sup) => (
                          <tr
                            key={sup.id}
                            className={`transition ${
                              editing?.id === sup.id
                                ? 'bg-brand-50/50 dark:bg-brand-500/10'
                                : 'hover:bg-gray-50/70 dark:hover:bg-white/[0.02]'
                            }`}
                          >
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-3">
                                <Avatar name={sup.name} size="sm" />
                                <div>
                                  <p className="font-semibold text-gray-900 dark:text-white">{sup.name}</p>
                                  <p className="text-xs text-gray-400">{sup.address || 'No address listed'}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-xs">
                              <p className="font-semibold text-gray-700 dark:text-gray-300">
                                {sup.contact_person || '—'}
                              </p>
                              <p className="text-gray-500">{sup.phone || ''}</p>
                              <p className="text-gray-400">{sup.email || ''}</p>
                            </td>
                            <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-gray-700 dark:text-gray-300">
                              {sup.purchases_count ?? 0}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 text-right font-bold tabular-nums text-gray-900 dark:text-white">
                              {formatCurrency(sup.total_purchased ?? 0, currency)}
                            </td>
                            <td className="px-4 py-3.5">
                              <StatusBadge status={sup.is_active ? 'active' : 'inactive'} />
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => startEdit(sup)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300"
                                >
                                  <IconEdit className="h-3.5 w-3.5" />
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(sup)}
                                  className="rounded-lg border border-error-200 p-1.5 text-error-600 hover:bg-error-50 dark:border-error-500/30 dark:text-error-400"
                                >
                                  <IconTrash className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <Pagination links={suppliers.links} />
            </div>

            {/* Sticky Supplier Form */}
            <div className="xl:col-span-4">
              <div className={`${CARD_CLASS} sticky top-24`}>
                <h3 className="mb-1 text-base font-bold text-gray-900 dark:text-white">
                  {editing ? `Edit ${editing.name}` : 'Add New Supplier'}
                </h3>
                <p className="mb-5 text-xs text-gray-500">
                  {editing ? 'Update supplier contact and status.' : 'Register a wholesale vendor for purchase orders.'}
                </p>

                <FormErrors errors={form.errors} />

                <form onSubmit={submitForm} className="space-y-3.5">
                  <div>
                    <label className={LABEL_CLASS}>Supplier Name *</label>
                    <input
                      type="text"
                      required
                      value={form.data.name}
                      onChange={(e) => form.setData('name', e.target.value)}
                      placeholder="e.g., Manila Trading Corp."
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Contact Person</label>
                    <input
                      type="text"
                      value={form.data.contact_person}
                      onChange={(e) => form.setData('contact_person', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={LABEL_CLASS}>Phone</label>
                      <input
                        type="text"
                        value={form.data.phone}
                        onChange={(e) => form.setData('phone', e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Email</label>
                      <input
                        type="email"
                        value={form.data.email}
                        onChange={(e) => form.setData('email', e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Address</label>
                    <textarea
                      rows={2}
                      value={form.data.address}
                      onChange={(e) => form.setData('address', e.target.value)}
                      className={TEXTAREA_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Terms / Notes</label>
                    <input
                      type="text"
                      value={form.data.notes}
                      onChange={(e) => form.setData('notes', e.target.value)}
                      placeholder="e.g., Net 15, Monday delivery"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <ToggleSwitch
                    checked={form.data.is_active}
                    onChange={(val) => form.setData('is_active', val)}
                    label="Active supplier"
                  />

                  <div className="flex items-center gap-2 pt-2">
                    <button type="submit" disabled={form.processing} className={`${BTN_PRIMARY} flex-1`}>
                      {editing ? 'Update Supplier' : 'Save Supplier'}
                    </button>
                    {editing && (
                      <button type="button" onClick={cancelEdit} className={BTN_SECONDARY}>
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </main>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Supplier"
        message={`Delete "${deleteTarget?.name}"? Suppliers linked to purchase orders cannot be deleted.`}
        confirmLabel="Delete Supplier"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          const target = deleteTarget;
          setDeleteTarget(null);
          router.delete(`/suppliers/${target.id}`, { preserveScroll: true });
        }}
      />
    </AuthenticatedLayout>
  );
}
