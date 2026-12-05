import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Upload,
  X,
  Sparkles,
  CheckCircle2,
  MapPin,
  Calendar,
  Palette,
  FileText,
} from 'lucide-react';
import {
  CATEGORIES,
  COMMON_COLORS,
  SUGGESTED_LOCATIONS,
  validateImageFile,
} from '../lib/constants';
import {
  createItem,
  fetchItemById,
  fetchMatchesForItem,
  updateItem,
  uploadItemPhoto,
} from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function ReportItemPage() {
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  const initialType = searchParams.get('type') === 'Found' ? 'Found' : 'Lost';

  const { user, isAdmin, refreshCounts } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const today = new Date().toISOString().split('T')[0];

  const [type, setType] = useState(initialType);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Water Bottles');
  const [location, setLocation] = useState('');
  const [itemDate, setItemDate] = useState(today);
  const [color, setColor] = useState('');
  const [description, setDescription] = useState('');
  const [identifyingDetails, setIdentifyingDetails] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [existingImageUrl, setExistingImageUrl] = useState('');
  const [loadingExisting, setLoadingExisting] = useState(Boolean(editId));
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!editId) {
      setType(searchParams.get('type') === 'Found' ? 'Found' : 'Lost');
      return;
    }

    let mounted = true;
    setLoadingExisting(true);
    fetchItemById(editId)
      .then((item) => {
        if (!mounted) return;
        if (!item) {
          toast.error('Listing not found.');
          navigate('/browse');
          return;
        }
        if (item.user_id !== user?.id && !isAdmin) {
          toast.error('You are not authorized to edit this listing.');
          navigate(`/items/${item.id}`);
          return;
        }
        setType(item.type);
        setTitle(item.title);
        setCategory(item.category);
        setLocation(item.location);
        setItemDate(item.item_date);
        setColor(item.color || '');
        setDescription(item.description);
        setIdentifyingDetails(item.identifying_details || '');
        setExistingImageUrl(item.image_url || '');
        setPhotoPreview(item.image_url || '');
      })
      .catch((err) => {
        toast.error(err.message);
      })
      .finally(() => {
        if (mounted) setLoadingExisting(false);
      });

    return () => {
      mounted = false;
    };
  }, [editId, user?.id, isAdmin]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const check = validateImageFile(file);
    if (!check.valid) {
      toast.error(check.error, 'Invalid Image');
      e.target.value = '';
      return;
    }
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const removePhoto = () => {
    setPhotoFile(null);
    setPhotoPreview('');
    setExistingImageUrl('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (title.trim().length < 2) {
      toast.error('Item name must be at least 2 characters.');
      return;
    }
    if (location.trim().length < 2) {
      toast.error('Please specify where the item was lost or found.');
      return;
    }
    if (description.trim().length < 5) {
      toast.error('Please provide a short description (at least 5 characters).');
      return;
    }
    if (itemDate > today) {
      toast.error('Date cannot be in the future.');
      return;
    }

    setSubmitting(true);
    try {
      let imageUrl = existingImageUrl || null;
      if (photoFile) {
        imageUrl = await uploadItemPhoto(photoFile, user.id);
      }

      if (editId) {
        const updated = await updateItem(editId, {
          title: title.trim(),
          type,
          category,
          location: location.trim(),
          item_date: itemDate,
          color: color.trim() || null,
          description: description.trim(),
          identifying_details: identifyingDetails.trim() || null,
          image_url: imageUrl,
        });
        toast.success('Listing updated successfully!');
        navigate(`/items/${updated.id}`);
      } else {
        const created = await createItem(
          {
            title,
            type,
            category,
            location,
            item_date: itemDate,
            color,
            description,
            identifying_details: identifyingDetails,
            image_url: imageUrl,
          },
          user.id
        );

        toast.success(
          `Your ${type.toLowerCase()} item "${created.title}" is now live on the board!`
        );

        // Check immediately if Smart Matching found any opposite-type candidates
        const matches = await fetchMatchesForItem(created.id).catch(() => []);
        if (matches.length > 0) {
          toast.match(
            `We found a possible match for your ${type.toLowerCase()} item (${matches[0].match_score}% confidence)!`
          );
        }
        await refreshCounts();
        navigate(`/items/${created.id}`);
      }
    } catch (err) {
      toast.error(err.message || 'Could not save listing.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingExisting) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="h-96 animate-pulse rounded-3xl bg-slate-200/70" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
        <div className="border-b border-slate-100 pb-5">
          <h1 className="font-display text-2xl font-extrabold text-[#252638] sm:text-3xl">
            {editId ? 'Edit Listing' : 'Report a Lost or Found Item'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Clear details help our smart matching engine reconnect belongings faster while keeping
            your contact info private.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {/* Listing Type Toggle */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              1. What are you reporting? *
            </label>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setType('Lost')}
                className={`flex items-center justify-center gap-2 rounded-2xl border-2 py-3.5 text-sm font-bold transition-all ${
                  type === 'Lost'
                    ? 'border-red-500 bg-red-50 text-red-700 shadow-xs'
                    : 'border-slate-200 text-slate-600 hover:border-slate-300'
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
                I Lost an Item
              </button>
              <button
                type="button"
                onClick={() => setType('Found')}
                className={`flex items-center justify-center gap-2 rounded-2xl border-2 py-3.5 text-sm font-bold transition-all ${
                  type === 'Found'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700 shadow-xs'
                    : 'border-slate-200 text-slate-600 hover:border-slate-300'
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                I Found an Item
              </button>
            </div>
          </div>

          {/* Item Name & Category */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Item Name / Title *
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Blue Milton Water Bottle"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-[#5B3A8E] focus:bg-white focus:ring-2 focus:ring-[#5B3A8E]/15"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-[#5B3A8E] focus:bg-white focus:ring-2 focus:ring-[#5B3A8E]/15"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Location & Date */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <MapPin className="h-3.5 w-3.5 text-[#19A7A0]" />
                Location ({type === 'Lost' ? 'Where Lost' : 'Where Found'}) *
              </label>
              <input
                type="text"
                required
                maxLength={140}
                list="report-location-suggestions"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., School Playground near Basketball Court"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-[#5B3A8E] focus:bg-white focus:ring-2 focus:ring-[#5B3A8E]/15"
              />
              <datalist id="report-location-suggestions">
                {SUGGESTED_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc} />
                ))}
              </datalist>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {['School Playground', 'Library', 'Cafeteria / Canteen', 'Main Gate'].map((spot) => (
                  <button
                    key={spot}
                    type="button"
                    onClick={() => setLocation(spot)}
                    className="rounded-full bg-[#EEE8F7]/70 px-2.5 py-0.5 text-[11px] font-medium text-[#5B3A8E] hover:bg-[#5B3A8E] hover:text-white transition-colors"
                  >
                    {spot}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <Calendar className="h-3.5 w-3.5 text-[#5B3A8E]" />
                Date {type === 'Lost' ? 'Lost' : 'Found'} *
              </label>
              <input
                type="date"
                required
                max={today}
                value={itemDate}
                onChange={(e) => setItemDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-[#5B3A8E] focus:bg-white focus:ring-2 focus:ring-[#5B3A8E]/15"
              />
            </div>
          </div>

          {/* Color */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              <Palette className="h-3.5 w-3.5 text-slate-400" />
              Primary Color (Optional — improves smart matching)
            </label>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <input
                type="text"
                maxLength={50}
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="e.g., Navy Blue"
                className="w-full sm:w-56 rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm outline-none focus:border-[#5B3A8E] focus:bg-white"
              />
              <div className="flex flex-wrap gap-1.5">
                {COMMON_COLORS.slice(0, 6).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                      color === c
                        ? 'border-[#5B3A8E] bg-[#EEE8F7] text-[#5B3A8E]'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Short Description */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              <FileText className="h-3.5 w-3.5 text-slate-400" />
              Short Description *
            </label>
            <textarea
              required
              rows={3}
              maxLength={1000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the brand, size, material, or condition (avoid sharing sensitive ID numbers publicly)."
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-[#5B3A8E] focus:bg-white focus:ring-2 focus:ring-[#5B3A8E]/15"
            />
          </div>

          {/* Additional Identifying Details */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              <Sparkles className="h-3.5 w-3.5 text-[#19A7A0]" />
              Additional Identifying Details (Optional)
            </label>
            <input
              type="text"
              maxLength={500}
              value={identifyingDetails}
              onChange={(e) => setIdentifyingDetails(e.target.value)}
              placeholder="e.g., Space sticker on lid, initials on strap, silver keychain attached"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-[#5B3A8E] focus:bg-white focus:ring-2 focus:ring-[#5B3A8E]/15"
            />
          </div>

          {/* Photo Upload */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              Item Photograph (Optional — JPG, JPEG, PNG, WebP up to 5 MB)
            </label>

            {photoPreview ? (
              <div className="mt-2 relative inline-block overflow-hidden rounded-2xl border border-slate-200">
                <img
                  src={photoPreview}
                  alt="Preview"
                  className="h-48 w-72 object-cover"
                />
                <button
                  type="button"
                  onClick={removePhoto}
                  className="absolute right-2 top-2 rounded-full bg-slate-900/70 p-1.5 text-white hover:bg-red-600 transition-colors"
                  aria-label="Remove photo"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <label className="mt-2 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/50 p-6 text-center transition-colors hover:border-[#5B3A8E] hover:bg-[#EEE8F7]/20">
                <Upload className="h-8 w-8 text-[#5B3A8E]" />
                <span className="mt-2 text-sm font-semibold text-[#252638]">
                  Click to upload an item photo
                </span>
                <span className="mt-0.5 text-xs text-slate-500">
                  JPG, JPEG, PNG, or WebP (max 5 MB)
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#5B3A8E] px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-[#5B3A8E]/20 hover:bg-[#492d74] disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              {submitting ? 'Submitting...' : editId ? 'Save Changes' : `Submit ${type} Report`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
