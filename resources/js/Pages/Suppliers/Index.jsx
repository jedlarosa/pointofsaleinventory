import { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import Breadcrumb from '../../Components/Breadcrumb';
import FlashMessage from '../../Components/FlashMessage';
import Pagination from '../../Components/Pagination';
import { CARD_CLASS, INPUT_CLASS, LABEL_CLASS, formatCurrency, statusBadgeClass } from '../../lib/format';

export default function SuppliersIndex({ suppliers, filters }) {
  const { flash, settings } = usePage().props;
  const currency = settings?.currency_symbol || '₱';

  const [search, setSearch] = useState(filters?.search ?? '');
  const [editing, setEditing] = useState(null);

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

  const destroySupplier = (supplier) => {
    if (confirm(`Delete supplier "${supplier.name}"?`)) {
      router.delete(`/suppliers/${supplier.id}`, { preserveScroll: true });
    }
  };

  return (
    <AuthenticatedLayout>
      <Head title="Suppliers" />

      <main>
        <div className="mx-auto max-w-(--breakpoint-2xl) p-4 md:p-6">
          <Breadcrumb pageName="Suppliers" />
          <FlashMessage message={flash?.success} error={flash?.error} />

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Supplier List */}
            <div className={`${CARD_CLASS} xl:col-span-8`}>
              <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">Supplier Directory</h3>
                  <p className="text-sm text-gray-500">Manage wholesale suppliers and purchase history totals.</p>
                </div>

                <form onSubmit={handleSearch} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search supplier..."
                    className={`${INPUT_CLASS} sm:w-52`}
                  />
                  <button
                    type="submit"
                    className="h-11 rounded-lg border border-gray-300 px-3.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300"
                  >
                    Find
                  </button>
                </form>
              </div>

              <div className="overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
                    <thead className="bg-gray-50 dark:bg-gray-900/40">
                      <tr>
                        {['Supplier', 'Contact', 'Orders', 'Total Purchased', 'Status', 'Actions'].map((h) => (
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
                      {suppliers.data.length === 0 && (
                        <tr>
                          <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                            No suppliers found.
                          </td>
                        </tr>
                      )}
                      {suppliers.data.map((sup) => (
                        <tr key={sup.id}>
                          <td className="px-4 py-3.5">
                            <p className="font-semibold text-gray-900 dark:text-white">{sup.name}</p>
                            <p className="text-xs text-gray-500">{sup.address || '—'}</p>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-gray-600 dark:text-gray-300">
                            <p className="font-medium">{sup.contact_person || '—'}</p>
                            <p>{sup.phone || ''}</p>
                            <p className="text-gray-400">{sup.email || ''}</p>
                          </td>
                          <td className="px-4 py-3.5 font-medium text-gray-700 dark:text-gray-300">
                            {sup.purchases_count ?? 0}
                          </td>
                          <td className="px-4 py-3.5 font-semibold text-gray-900 dark:text-white">
                            {formatCurrency(sup.total_purchased ?? 0, currency)}
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(
                                sup.is_active ? 'active' : 'inactive',
                              )}`}
                            >
                              {sup.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5">
                            <div className="inline-flex gap-2">
                              <button
                                type="button"
                                onClick={() => startEdit(sup)}
                                className="rounded-lg border border-brand-500 px-2.5 py-1 text-xs font-medium text-brand-600 hover:bg-brand-50 dark:text-brand-400"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => destroySupplier(sup)}
                                className="rounded-lg border border-error-500 px-2.5 py-1 text-xs font-medium text-error-600 hover:bg-error-50"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <Pagination links={suppliers.links} />
            </div>

            {/* Create / Edit Form */}
            <div className={`${CARD_CLASS} xl:col-span-4`}>
              <h3 className="mb-4 text-lg font-semibold text-gray-800 dark:text-white/90">
                {editing ? `Edit Supplier: ${editing.name}` : 'Add New Supplier'}
              </h3>

              {Object.keys(form.errors).length > 0 && (
                <div className="mb-4 rounded-xl border border-error-200 bg-error-50 p-3 text-xs text-error-700">
                  {Object.values(form.errors).map((err, i) => (
                    <p key={i}>{err}</p>
                  ))}
                </div>
              )}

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
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Notes</label>
                  <input
                    type="text"
                    value={form.data.notes}
                    onChange={(e) => form.setData('notes', e.target.value)}
                    placeholder="Payment terms, delivery schedule..."
                    className={INPUT_CLASS}
                  />
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                  <input
                    type="checkbox"
                    checked={form.data.is_active}
                    onChange={(e) => form.setData('is_active', e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-brand-500"
                  />
                  Active Supplier
                </label>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="submit"
                    disabled={form.processing}
                    className="flex-1 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600"
                  >
                    {editing ? 'Update Supplier' : 'Save Supplier'}
                  </button>
                  {editing && (
                    <button
                      type="button"
                      onClick={cancelEdit}
                      className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-700 dark:border-gray-700 dark:text-gray-300"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>
      </main>
    </AuthenticatedLayout>
  );
}
