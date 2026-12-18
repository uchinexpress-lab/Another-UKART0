import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { staffWrite } from '@/lib/staffWrite';
import { useAuth } from '@/lib/AuthContext';
import { logStaffAction } from '@/lib/staffAudit';
import { canAccessPage } from '@/lib/staffRoles';
import {
  Search,
  RefreshCw,
  Loader2,
  Plus,
  Edit,
  Copy,
  Eye,
  EyeOff,
  Trash2,
  Images,
  X,
  Upload,
} from 'lucide-react';
import SheetSelect from '@/components/SheetSelect';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from '@/components/ui/alert-dialog';

function normalizeBanners(product) {
  const source =
    Array.isArray(product?.banner_images) && product.banner_images.length > 0
      ? product.banner_images
      : product?.image
      ? [product.image]
      : [];
  const cleaned = source
    .map((u) => (typeof u === 'string' ? u.trim() : ''))
    .filter(Boolean)
    .slice(0, 3);
  return [cleaned[0] || '', cleaned[1] || '', cleaned[2] || ''];
}

export default function StaffProducts() {
  const { user } = useAuth();
  const canManage = canAccessPage(user, 'products');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState('all');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Up to 3 Banner Images modal state
  const [bannerTarget, setBannerTarget] = useState(null);
  const [bannerSlots, setBannerSlots] = useState(['', '', '']);
  const [savingBanners, setSavingBanners] = useState(false);
  const [uploadingSlot, setUploadingSlot] = useState(null);

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    setLoading(true);
    try {
      // Hidden products stay listed here — hiding only affects the customer app.
      const res = await base44.entities.Product.filter(
        {},
        { sort: '-created_date', limit: 100 }
      );
      setProducts(res.items || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const openBannerEditor = (p) => {
    setBannerTarget(p);
    setBannerSlots(normalizeBanners(p));
  };

  const handleSlotChange = (idx, val) => {
    setBannerSlots((prev) => prev.map((item, i) => (i === idx ? val : item)));
  };

  const handleSlotUpload = async (idx, file) => {
    if (!file || !bannerTarget) return;
    setUploadingSlot(idx);
    try {
      const ext = file.name.split('.').pop() || 'jpg';
      const path = `banners/${bannerTarget.id}/slot-${idx + 1}-${Date.now()}.${ext}`;
      const { error: uploadErr } = await base44.auth._supabase.storage
        .from('review-photos')
        .upload(path, file, { upsert: true });
      if (uploadErr) throw uploadErr;
      const { data: pub } = base44.auth._supabase.storage
        .from('review-photos')
        .getPublicUrl(path);
      if (pub?.publicUrl) {
        handleSlotChange(idx, pub.publicUrl);
      }
    } catch (e) {
      alert(e?.message || 'Failed to upload banner image');
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleSaveBanners = async (e) => {
    e.preventDefault();
    if (!bannerTarget) return;
    const cleaned = bannerSlots
      .map((u) => (typeof u === 'string' ? u.trim() : ''))
      .filter(Boolean)
      .slice(0, 3);

    setSavingBanners(true);
    try {
      const patch = {
        banner_images: cleaned,
        image: cleaned[0] || '',
      };
      await staffWrite('Product', 'update', bannerTarget.id, patch);
      await logStaffAction('product_banners_updated', {
        entity_type: 'Product',
        record_id: bannerTarget.id,
        record_name: bannerTarget.name,
        new_value: `${cleaned.length} banner image(s)`,
      });
      setProducts((prev) =>
        prev.map((x) => (x.id === bannerTarget.id ? { ...x, ...patch } : x))
      );
      setBannerTarget(null);
    } catch (err) {
      alert(err?.message || 'Failed to save banner images');
    } finally {
      setSavingBanners(false);
    }
  };

  const toggleVisibility = async (p) => {
    try {
      await staffWrite('Product', 'update', p.id, { is_hidden: !p.is_hidden });
      await logStaffAction('product_visibility_toggled', {
        entity_type: 'Product',
        record_id: p.id,
        record_name: p.name,
        new_value: p.is_hidden ? 'visible' : 'hidden',
      });
      setProducts((prev) =>
        prev.map((x) => (x.id === p.id ? { ...x, is_hidden: !x.is_hidden } : x))
      );
    } catch (e) {
      alert('Failed to update product');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await staffWrite('Product', 'delete', deleteTarget.id, {});
      await logStaffAction('product_deleted', {
        entity_type: 'Product',
        record_id: deleteTarget.id,
        record_name: deleteTarget.name,
      });
      setProducts((prev) => prev.filter((x) => x.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (e) {
      alert(e?.message || 'Failed to delete product');
    } finally {
      setDeleting(false);
    }
  };

  const filtered = products.filter((p) => {
    if (stockFilter !== 'all' && p.stock_status !== stockFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      if (!p.name?.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Products</h1>
          <p className="text-sm text-gray-500">{filtered.length} products</p>
        </div>
        {canManage && (
          <Link
            to="/admin/products/new"
            className="h-9 px-3 rounded-lg bg-[#2E7D32] text-white text-sm font-bold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Add Product
          </Link>
        )}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products by name"
            className="w-full pl-9 pr-3 h-9 text-sm rounded-lg border border-gray-200 outline-none focus:border-[#2E7D32]"
          />
        </div>
        <SheetSelect
          value={stockFilter}
          onChange={setStockFilter}
          title="Stock status"
          triggerClassName="h-9 flex items-center justify-between text-sm rounded-lg border border-gray-200 px-3 bg-white"
          options={[
            { value: 'all', label: 'All Stock Status' },
            { value: 'in_stock', label: 'In Stock' },
            { value: 'low_stock', label: 'Low Stock' },
            { value: 'out_of_stock', label: 'Out of Stock' },
          ]}
        />
        <button
          onClick={loadProducts}
          className="p-2 rounded-lg hover:bg-gray-100"
        >
          <RefreshCw className="w-4 h-4 text-gray-600" />
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <Loader2 className="w-6 h-6 animate-spin text-gray-400 mx-auto" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-gray-400">
            No products found
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-600 text-xs uppercase">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Product</th>
                  <th className="text-left px-4 py-3 font-semibold">Category</th>
                  <th className="text-left px-4 py-3 font-semibold">Price</th>
                  <th className="text-left px-4 py-3 font-semibold">Stock</th>
                  <th className="text-left px-4 py-3 font-semibold">Banners</th>
                  {canManage && (
                    <th className="px-4 py-3 font-semibold">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((p) => {
                  const bannerCount = normalizeBanners(p).filter(Boolean).length;
                  return (
                    <tr key={p.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {p.image && (
                            <img
                              src={p.image}
                              alt=""
                              className="w-8 h-8 rounded object-cover flex-shrink-0"
                            />
                          )}
                          <span className="font-medium text-gray-900">
                            {p.name}
                          </span>
                          {p.is_hidden && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-gray-200 text-gray-600">
                              Hidden
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-600">
                        {p.category_name || '—'}
                      </td>
                      <td className="px-4 py-3 font-medium">
                        ₦{(p.price || 0).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            p.stock_status === 'in_stock'
                              ? 'bg-green-100 text-green-700'
                              : p.stock_status === 'low_stock'
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {(p.stock_status || 'in_stock').replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-600">
                        {bannerCount}/3
                      </td>
                      {canManage && (
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openBannerEditor(p)}
                              className="p-1.5 rounded hover:bg-emerald-50 text-[#2E7D32]"
                              title="Banner Images (up to 3)"
                            >
                              <Images className="w-4 h-4" />
                            </button>
                            <Link
                              to={`/admin/products/${p.id}`}
                              className="p-1.5 rounded hover:bg-gray-100 text-gray-600"
                              title="Edit"
                            >
                              <Edit className="w-4 h-4" />
                            </Link>
                            <Link
                              to={`/admin/products/new?duplicate=${encodeURIComponent(
                                p.id
                              )}`}
                              className="p-1.5 rounded hover:bg-green-50 text-[#2E7D32]"
                              title="Duplicate"
                            >
                              <Copy className="w-4 h-4" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => toggleVisibility(p)}
                              className="p-1.5 rounded hover:bg-gray-100 text-gray-600"
                              title={p.is_hidden ? 'Show' : 'Hide'}
                            >
                              {p.is_hidden ? (
                                <Eye className="w-4 h-4" />
                              ) : (
                                <EyeOff className="w-4 h-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(p)}
                              className="p-1.5 rounded hover:bg-red-50 text-red-600"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Up to 3 Banner Images Modal */}
      {bannerTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveBanners}
            className="bg-white rounded-2xl border border-gray-200 w-full max-w-md p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-gray-900">
                  Banner Images (Up to 3)
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  {bannerTarget.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBannerTarget(null)}
                className="w-8 h-8 rounded-lg hover:bg-gray-100 text-gray-500 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl border border-gray-200 bg-gray-50/60 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-700">
                      Banner {idx + 1} {idx === 0 ? '(Primary)' : '(Optional)'}
                    </span>
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2E7D32] cursor-pointer">
                        {uploadingSlot === idx ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Upload className="w-3 h-3" />
                        )}
                        Upload
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleSlotUpload(idx, f);
                          }}
                        />
                      </label>
                      {bannerSlots[idx] && (
                        <button
                          type="button"
                          onClick={() => handleSlotChange(idx, '')}
                          className="text-[11px] font-semibold text-red-600"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <div className="w-12 h-12 rounded-lg bg-white border border-gray-200 overflow-hidden shrink-0 flex items-center justify-center">
                      {bannerSlots[idx] ? (
                        <img
                          src={bannerSlots[idx]}
                          alt={`Banner ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Images className="w-4 h-4 text-gray-300" />
                      )}
                    </div>
                    <input
                      type="url"
                      value={bannerSlots[idx]}
                      onChange={(e) => handleSlotChange(idx, e.target.value)}
                      placeholder="https://... image URL"
                      className="flex-1 h-9 px-2.5 text-xs rounded-lg border border-gray-200 bg-white outline-none focus:border-[#2E7D32]"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setBannerTarget(null)}
                disabled={savingBanners}
                className="h-9 px-4 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingBanners}
                className="h-9 px-4 rounded-lg bg-[#2E7D32] text-white text-xs font-bold flex items-center gap-1.5"
              >
                {savingBanners && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save Banners
              </button>
            </div>
          </form>
        </div>
      )}

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleteTarget?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the product from the shop permanently and cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleDelete();
              }}
              disabled={deleting}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              {deleting ? 'Deleting…' : 'Delete Product'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
