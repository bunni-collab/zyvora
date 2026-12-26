import { ChangeEvent, FormEvent, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
  AlertTriangle,
} from 'lucide-react';
import { api } from '../../lib/api';
import type { Category } from '../../types';

interface CategoryManagerProps {
  token: string;
  categories: Category[];
  onRefresh: () => Promise<void>;
  onCatalogMutated: () => void;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

const DEFAULT_IMG = '/src/assets/images/zyvora_charger_dock_1798256661200.jpg';

export function CategoryManager({
  token,
  categories,
  onRefresh,
  onCatalogMutated,
  onNotify,
}: CategoryManagerProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState(DEFAULT_IMG);
  const [sortOrder, setSortOrder] = useState(1);
  const [enabled, setEnabled] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Delete confirmation + reassignment
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [reassignTo, setReassignTo] = useState('');
  const [deleting, setDeleting] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setImage(DEFAULT_IMG);
    setSortOrder(categories.length + 1);
    setEnabled(true);
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description || '');
    setImage(cat.image);
    setSortOrder(cat.sortOrder);
    setEnabled(cat.enabled !== false);
    setModalOpen(true);
  };

  const handleUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      onNotify('Image must be smaller than 4 MB.', 'error');
      return;
    }
    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not read file.'));
        reader.readAsDataURL(file);
      });
      const res = await api.adminUploadImage(token, dataUrl);
      setImage(res.url);
      onNotify('Category image uploaded.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        image: image.trim(),
        sortOrder: Number(sortOrder) || 1,
        enabled,
      };
      if (editing) {
        await api.adminUpdateCategory(token, editing.id, payload);
        onNotify(`Updated category "${payload.name}".`, 'success');
      } else {
        await api.adminCreateCategory(token, payload);
        onNotify(`Created category "${payload.name}".`, 'success');
      }
      setModalOpen(false);
      await onRefresh();
      onCatalogMutated();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save category.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleEnabled = async (cat: Category) => {
    try {
      await api.adminUpdateCategory(token, cat.id, {
        name: cat.name,
        description: cat.description || '',
        image: cat.image,
        sortOrder: cat.sortOrder,
        enabled: cat.enabled === false,
      });
      await onRefresh();
      onCatalogMutated();
      onNotify(
        `${cat.name} is now ${cat.enabled === false ? 'visible on storefront' : 'hidden'}.`,
        'success',
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update status.', 'error');
    }
  };

  const handleMove = async (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= categories.length) return;
    const nextOrder = [...categories];
    const [moved] = nextOrder.splice(idx, 1);
    nextOrder.splice(targetIdx, 0, moved);
    try {
      await api.adminReorderCategories(
        token,
        nextOrder.map((c) => c.id),
      );
      await onRefresh();
      onCatalogMutated();
      onNotify('Category display order updated.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to reorder.', 'error');
    }
  };

  const openDeleteConfirm = (cat: Category) => {
    setDeleteTarget(cat);
    const firstAlternative = categories.find((c) => c.id !== cat.id);
    setReassignTo(firstAlternative ? firstAlternative.id : '');
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const count = deleteTarget.productCount || 0;
    if (count > 0 && !reassignTo) {
      onNotify('Create another category first to reassign existing products.', 'error');
      return;
    }
    setDeleting(true);
    try {
      await api.adminDeleteCategory(token, deleteTarget.id, count > 0 ? reassignTo : undefined);
      setDeleteTarget(null);
      await onRefresh();
      onCatalogMutated();
      onNotify(
        count > 0
          ? `Deleted "${deleteTarget.name}" and reassigned ${count} product(s).`
          : `Deleted "${deleteTarget.name}".`,
        'success',
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to delete category.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#5B6472]">
          Enabled categories sync automatically with the homepage, navigation menu, shop filters, footer, and product forms.
        </p>
        <button
          type="button"
          onClick={openCreate}
          className="px-5 py-2.5 rounded-xl bg-[#FF7919] hover:bg-[#E5660D] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Category</span>
        </button>
      </div>

      <div className="bg-white border border-[#E6E8EE] rounded-2xl overflow-hidden">
        {categories.length === 0 ? (
          <p className="p-10 text-center text-sm text-[#5B6472]">
            No categories yet. Add your first custom category to organize products.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F5F6F8] text-left text-xs text-[#5B6472]">
                <tr>
                  <th className="px-5 py-3.5 font-medium">Order</th>
                  <th className="px-5 py-3.5 font-medium">Category</th>
                  <th className="px-5 py-3.5 font-medium">Products</th>
                  <th className="px-5 py-3.5 font-medium">Visibility</th>
                  <th className="px-5 py-3.5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E8EE]">
                {categories.map((cat, idx) => {
                  const active = cat.enabled !== false;
                  return (
                    <tr key={cat.id} className="hover:bg-[#FAFBFA]">
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <span className="font-mono text-xs text-[#5B6472] w-6 tabular-nums">
                            {idx + 1}
                          </span>
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMove(idx, -1)}
                            aria-label={`Move ${cat.name} up`}
                            className="p-1 rounded hover:bg-[#EEF2EF] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === categories.length - 1}
                            onClick={() => handleMove(idx, 1)}
                            aria-label={`Move ${cat.name} down`}
                            className="p-1 rounded hover:bg-[#EEF2EF] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={cat.image}
                            alt={cat.name}
                            referrerPolicy="no-referrer"
                            className="w-12 h-12 rounded-xl object-cover bg-[#F5F6F8] border border-[#E6E8EE] shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-[#0B0E14]">{cat.name}</p>
                            <p className="text-xs text-[#5B6472] truncate max-w-[260px]">
                              {cat.description || `ID: ${cat.id}`}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-[#0B0E14] tabular-nums">
                        {cat.productCount ?? 0}
                      </td>
                      <td className="px-5 py-3.5">
                        <button
                          type="button"
                          onClick={() => handleToggleEnabled(cat)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#FF7919]/10 text-[#FF7919] hover:bg-[#FF7919]/20'
                              : 'bg-[#EEF2EF] text-[#5B6472] hover:bg-[#E1E6E3]'
                          }`}
                        >
                          {active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          <span>{active ? 'Enabled' : 'Disabled'}</span>
                        </button>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEdit(cat)}
                          aria-label={`Edit ${cat.name}`}
                          className="p-2 text-[#5B6472] hover:text-[#FF7919] cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openDeleteConfirm(cat)}
                          aria-label={`Delete ${cat.name}`}
                          className="p-2 text-[#5B6472] hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Category Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0E14]/50 backdrop-blur-[2px]">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-2xl border border-[#E6E8EE] w-full max-w-lg p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E6E8EE] pb-3.5">
              <h2 className="font-display text-lg font-bold text-[#0B0E14]">
                {editing ? `Edit Category` : 'Create Custom Category'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#F5F6F8] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#0B0E14]">Category Name *</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Gaming Headsets"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6E8EE] text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#0B0E14]">Description</label>
                <textarea
                  rows={2}
                  maxLength={300}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short description shown in category listings"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E6E8EE] text-sm resize-none"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-[#0B0E14]">Category Image *</label>
                <div className="flex items-center gap-3">
                  <img
                    src={image}
                    alt="Category preview"
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-xl object-cover bg-[#F5F6F8] border border-[#E6E8EE] shrink-0"
                  />
                  <div className="flex-1 space-y-2">
                    <input
                      type="text"
                      required
                      value={image}
                      onChange={(e) => setImage(e.target.value)}
                      placeholder="/uploads/... or https://..."
                      className="w-full px-3 py-2 rounded-xl border border-[#E6E8EE] text-xs"
                    />
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F5F6F8] border border-[#E6E8EE] hover:border-[#FF7919] text-xs font-semibold text-[#0B0E14] cursor-pointer">
                      <Upload className="w-3.5 h-3.5 text-[#FF7919]" />
                      <span>{uploading ? 'Uploading...' : 'Upload Image'}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 items-center">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#0B0E14]">Display Order</label>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    value={sortOrder}
                    onChange={(e) => setSortOrder(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E6E8EE] text-sm tabular-nums"
                  />
                </div>
                <label className="inline-flex items-center gap-2 pt-5 text-sm font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enabled}
                    onChange={(e) => setEnabled(e.target.checked)}
                    className="accent-[#FF7919]"
                  />
                  <span>Visible on Storefront</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-[#E6E8EE]">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-[#E6E8EE] text-sm font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || uploading}
                className="px-5 py-2 rounded-xl bg-[#FF7919] hover:bg-[#E5660D] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
              >
                {saving ? 'Saving...' : editing ? 'Save Category' : 'Create Category'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation + Reassignment Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0E14]/50 backdrop-blur-[2px]">
          <div className="bg-white rounded-2xl border border-[#E6E8EE] w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-[#0B0E14]">
                  Delete &ldquo;{deleteTarget.name}&rdquo;?
                </h2>
                <p className="text-sm text-[#5B6472] mt-1">
                  {(deleteTarget.productCount || 0) > 0
                    ? `This category contains ${deleteTarget.productCount} product(s). Choose another category to reassign them before deleting.`
                    : 'This category has no assigned products and will be removed permanently.'}
                </p>
              </div>
            </div>

            {(deleteTarget.productCount || 0) > 0 && (
              <div className="space-y-1.5 pt-1">
                <label className="text-xs font-semibold text-[#0B0E14]">
                  Reassign existing products to:
                </label>
                {categories.filter((c) => c.id !== deleteTarget.id).length === 0 ? (
                  <p className="text-xs text-red-600">
                    Please create another category first so these products are not orphaned.
                  </p>
                ) : (
                  <select
                    value={reassignTo}
                    onChange={(e) => setReassignTo(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6E8EE] bg-white text-sm"
                  >
                    {categories
                      .filter((c) => c.id !== deleteTarget.id)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                )}
              </div>
            )}

            <div className="flex justify-end gap-3 pt-3 border-t border-[#E6E8EE]">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-[#E6E8EE] text-sm font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting || ((deleteTarget.productCount || 0) > 0 && !reassignTo)}
                onClick={handleConfirmDelete}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
              >
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
