import React, { useState, useEffect, useCallback } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { Plus, Loader2, X, Image as ImageIcon } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { BANNER_LOCATIONS } from '@/lib/bannerConfig';
import { migrateSeedBanners } from '@/lib/bannerSeeds';
import AdminNav from '@/components/admin/AdminNav';
import BannerCard from '@/components/admin/BannerCard';
import BannerFormModal from '@/components/admin/BannerFormModal';
import BannerImageEditor from '@/components/admin/BannerImageEditor';

export default function AdminBanners() {
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [editingBanner, setEditingBanner] = useState(null);
  const [replaceBanner, setReplaceBanner] = useState(null);
  const [previewBanner, setPreviewBanner] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadBanners = useCallback(() => {
    setLoading(true);
    base44.entities.Banner.list()
      .then((all) => {
        const sorted = all.sort((a, b) => {
          if (a.location !== b.location) return a.location.localeCompare(b.location);
          return (a.order ?? 0) - (b.order ?? 0);
        });
        setBanners(sorted);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    // Migrate existing hardcoded banners into the database on first load,
    // then refresh the list. Idempotent — only creates missing banners.
    migrateSeedBanners()
      .then((created) => {
        if (created > 0) {
          console.log(`Migrated ${created} existing banner(s) into Banner Manager.`);
        }
      })
      .catch(() => {})
      .finally(() => loadBanners());
  }, [loadBanners]);

  const filtered = filter === 'all'
    ? banners
    : banners.filter((b) => b.location === filter);

  // Order is numbered per location: only banners sharing a location renumber
  // each other, so a move/drag never disturbs another location's sequence.
  const persistOrder = async (renumbered) => {
    const orderById = {};
    const updates = [];

    Object.values(renumbered).forEach((list) => {
      list.forEach((b, i) => {
        orderById[b.id] = i;
        updates.push({ id: b.id, order: i });
      });
    });

    if (updates.length === 0) return;

    // Optimistically update local state immediately
    setBanners((prev) => {
      const next = prev.map((b) =>
        Object.prototype.hasOwnProperty.call(orderById, b.id)
          ? { ...b, order: orderById[b.id] }
          : b
      );
      return next.sort((a, b) => {
        if (a.location !== b.location) {
          return String(a.location || '').localeCompare(String(b.location || ''));
        }
        return (a.order ?? 0) - (b.order ?? 0);
      });
    });

    try {
      if (typeof base44.entities.Banner.bulkUpdate === 'function') {
        await base44.entities.Banner.bulkUpdate(updates);
      } else {
        await Promise.all(
          updates.map((u) => base44.entities.Banner.update(u.id, { order: u.order }))
        );
      }
    } catch (err) {
      console.error('Failed to save banner order:', err);
      try {
        await Promise.all(
          updates.map((u) => base44.entities.Banner.update(u.id, { order: u.order }))
        );
      } catch (fallbackErr) {
        console.error('Fallback banner order update failed:', fallbackErr);
        loadBanners();
      }
    }
  };

  const handleDragEnd = (result) => {
    if (!result.destination) return;
    const reordered = Array.from(filtered);
    const [moved] = reordered.splice(result.source.index, 1);
    reordered.splice(result.destination.index, 0, moved);

    const byLocation = {};
    reordered.forEach((b) => {
      (byLocation[b.location] = byLocation[b.location] || []).push(b);
    });
    persistOrder(byLocation);
  };

  // Move a banner one step earlier (-1) or later (+1) within its own location.
  const moveBanner = (banner, direction) => {
    const siblings = banners
      .filter((b) => b.location === banner.location)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

    const from = siblings.findIndex((b) => String(b.id) === String(banner.id));
    const to = from + direction;
    if (from < 0 || to < 0 || to >= siblings.length) return;

    const updatedSiblings = Array.from(siblings);
    const [movedItem] = updatedSiblings.splice(from, 1);
    updatedSiblings.splice(to, 0, movedItem);

    persistOrder({ [banner.location]: updatedSiblings });
  };

  // Position of a banner inside its own location (1 = shows first).
  const positionOf = (banner) => {
    const siblings = banners
      .filter((b) => b.location === banner.location)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    return {
      position: siblings.findIndex((b) => String(b.id) === String(banner.id)),
      count: siblings.length,
    };
  };

  const handleSave = async (data) => {
    setSaving(true);
    try {
      if (editingBanner) {
        await base44.entities.Banner.update(editingBanner.id, {
          ...data,
          order: editingBanner.order ?? 0,
        });
      } else {
        // New banner: set order to end of its location
        const locationCount = banners.filter((b) => b.location === data.location).length;
        await base44.entities.Banner.create({
          ...data,
          order: locationCount,
        });
      }
      setShowForm(false);
      setEditingBanner(null);
      loadBanners();
    } catch (err) {
      // Error handled by parent
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (banner) => {
    if (!confirm(`Delete "${banner.name}"? This cannot be undone.`)) return;
    try {
      await base44.entities.Banner.delete(banner.id);
      loadBanners();
    } catch (err) {
      // handled silently
    }
  };

  const handleDuplicate = async (banner) => {
    try {
      const locationCount = banners.filter((b) => b.location === banner.location).length;
      const { id: _removedId, ...rest } = banner;
      await base44.entities.Banner.create({
        ...rest,
        name: `${banner.name} (Copy)`,
        order: locationCount,
        active: false,
      });
      loadBanners();
    } catch (err) {
      // handled silently
    }
  };

  const handleToggleActive = async (banner) => {
    try {
      await base44.entities.Banner.update(banner.id, { active: !banner.active });
      setBanners((prev) =>
        prev.map((b) => (b.id === banner.id ? { ...b, active: !b.active } : b))
      );
    } catch (err) {
      // handled silently
    }
  };

  const handleReplaceSave = async (settings) => {
    if (!replaceBanner) return;
    try {
      await base44.entities.Banner.update(replaceBanner.id, settings);
      setBanners((prev) =>
        prev.map((b) => (b.id === replaceBanner.id ? { ...b, ...settings } : b))
      );
      setReplaceBanner(null);
    } catch (err) {
      // handled silently
    }
  };

  const tabs = [
    { key: 'all', label: 'All' },
    ...Object.entries(BANNER_LOCATIONS).map(([key, cfg]) => ({ key, label: cfg.label })),
  ];

  return (
    <div className="p-4 pb-20">
      <AdminNav />

      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl font-bold text-foreground">Banner Manager</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Manage promotional banners across the app · drag or use the arrows to set which shows first
          </p>
        </div>
        <button
          onClick={() => {
            setEditingBanner(null);
            setShowForm(true);
          }}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#2E7D32] text-white text-sm font-semibold hover:bg-[#1B5E20] active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4" /> Add Banner
        </button>
      </div>

      {/* Location filter tabs */}
      <div className="flex gap-1.5 overflow-x-auto scrollbar-hide mb-4 pb-1">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
              filter === tab.key
                ? 'bg-[#2E7D32] text-white'
                : 'bg-muted text-muted-foreground hover:bg-accent'
            }`}
          >
            {tab.label}
            {tab.key !== 'all' && (
              <span className="ml-1 opacity-70">
                {banners.filter((b) => b.location === tab.key).length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Banner list */}
      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-6 h-6 text-[#2E7D32] animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <ImageIcon className="w-12 h-12 text-muted-foreground/30 mb-3" />
          <p className="text-sm font-semibold text-muted-foreground">No banners yet</p>
          <p className="text-xs text-muted-foreground mt-1">
            Click "Add Banner" to create your first banner
          </p>
        </div>
      ) : (
        <DragDropContext onDragEnd={handleDragEnd}>
          <Droppable droppableId={`banners-${filter}`}>
            {(provided) => (
              <div ref={provided.innerRef} {...provided.droppableProps} className="space-y-2">
                {filtered.map((banner, index) => {
                  const { position, count } = positionOf(banner);
                  return (
                    <Draggable key={banner.id} draggableId={String(banner.id)} index={index}>
                      {(prov) => (
                        <div
                          ref={prov.innerRef}
                          {...prov.draggableProps}
                        >
                          <BannerCard
                            banner={banner}
                            index={position}
                            isFirst={position === 0}
                            canMoveUp={position > 0}
                            canMoveDown={position < count - 1}
                            onMoveUp={() => moveBanner(banner, -1)}
                            onMoveDown={() => moveBanner(banner, 1)}
                            {...prov.dragHandleProps}
                            onEdit={(b) => {
                              setEditingBanner(b);
                              setShowForm(true);
                            }}
                            onDelete={handleDelete}
                            onDuplicate={handleDuplicate}
                            onReplace={(b) => setReplaceBanner(b)}
                            onToggleActive={handleToggleActive}
                            onPreview={(b) => setPreviewBanner(b)}
                          />
                        </div>
                      )}
                    </Draggable>
                  );
                })}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>
      )}

      {/* Form modal */}
      {showForm && (
        <BannerFormModal
          banner={editingBanner}
          onSave={handleSave}
          onCancel={() => {
            setShowForm(false);
            setEditingBanner(null);
          }}
        />
      )}

      {/* Replace image editor */}
      {replaceBanner && (
        <BannerImageEditor
          imageUrl={replaceBanner.image}
          aspectRatio={BANNER_LOCATIONS[replaceBanner.location]?.aspectRatio || 16 / 7}
          initialSettings={{
            zoom: replaceBanner.zoom,
            pos_x: replaceBanner.pos_x,
            pos_y: replaceBanner.pos_y,
            fit_mode: replaceBanner.fit_mode,
          }}
          onSave={handleReplaceSave}
          onCancel={() => setReplaceBanner(null)}
        />
      )}

      {/* Preview modal */}
      {previewBanner && (
        <PreviewModal banner={previewBanner} onClose={() => setPreviewBanner(null)} />
      )}
    </div>
  );
}

/** Simple preview modal showing the banner at its exact display dimensions. */
function PreviewModal({ banner, onClose }) {
  const config = BANNER_LOCATIONS[banner.location] || BANNER_LOCATIONS.home;
  const bgSize = banner.zoom > 1
    ? `${banner.zoom * 100}%`
    : banner.fit_mode === 'contain' ? 'contain' : 'cover';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-card rounded-2xl shadow-2xl w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="text-base font-bold text-foreground">Preview: {banner.name}</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center">
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>
        <div className="p-4">
          <p className="text-xs text-muted-foreground mb-2">
            {config.label} · {banner.active ? 'Active' : 'Inactive'}
          </p>
          <div
            className="relative w-full overflow-hidden rounded-xl bg-gray-100"
            style={{ aspectRatio: config.aspectRatio }}
          >
            <div
              className="absolute inset-0"
              style={{
                backgroundImage: `url(${banner.image})`,
                backgroundSize: bgSize,
                backgroundPosition: `${banner.pos_x || 50}% ${banner.pos_y || 50}%`,
                backgroundRepeat: 'no-repeat',
              }}
            />
            {banner.show_overlay && (
              <div
                className="absolute inset-0 opacity-40"
                style={{
                  background:
                    'linear-gradient(135deg, rgba(27,94,32,0.55) 0%, rgba(46,125,50,0.30) 100%)',
                }}
              />
            )}
            {banner.heading && (
              <div className="relative p-4 h-full flex flex-col justify-center">
                {banner.badge_text && (
                  <span className="inline-block bg-white/25 backdrop-blur-sm text-white text-[9px] font-semibold px-2 py-0.5 rounded-full mb-1 w-fit">
                    {banner.badge_text}
                  </span>
                )}
                <h3 className="text-lg font-bold text-white leading-tight drop-shadow-md">
                  {banner.heading}
                </h3>
                {banner.subheading && (
                  <p className="text-[10px] text-white/90 mt-0.5 max-w-[200px] font-medium">
                    {banner.subheading}
                  </p>
                )}
                {banner.cta_text && (
                  <span className="inline-flex items-center gap-1 bg-white text-[#2E7D32] text-[10px] font-bold px-3 py-1.5 rounded-full w-fit shadow-md mt-2">
                    {banner.cta_text}
                  </span>
                )}
              </div>
            )}
          </div>
          <div className="flex gap-4 mt-3 text-[10px] text-muted-foreground">
            <span>Zoom: {banner.zoom || 1}x</span>
            <span>Position: {banner.pos_x || 50}% × {banner.pos_y || 50}%</span>
            <span>Mode: {banner.fit_mode || 'cover'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
