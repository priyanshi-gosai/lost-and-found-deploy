export const CATEGORIES = [
  'Electronics',
  'Stationery',
  'Water Bottles',
  'Bags',
  'ID Cards',
  'Clothing',
  'Books',
  'Keys',
  'Accessories',
  'Other',
];

export const ROLES = ['Student', 'Teacher', 'Staff', 'Community'];

export const SUGGESTED_LOCATIONS = [
  'Main Gate',
  'School Playground',
  'Library',
  'Cafeteria / Canteen',
  'Science Lab',
  'Computer Lab',
  'Auditorium',
  'Sports Complex',
  'Bus Bay / Parking',
  'Community Park',
  'Clubhouse',
];

export const COMMON_COLORS = [
  'Black',
  'Blue',
  'Red',
  'Green',
  'Silver / Grey',
  'White',
  'Yellow / Gold',
  'Purple',
  'Brown',
  'Pink',
  'Multicolor',
];

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateImageFile(file) {
  if (!file) return { valid: true };
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: 'Please upload a JPG, JPEG, PNG, or WebP image file.',
    };
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return {
      valid: false,
      error: 'Image size must be 5 MB or smaller.',
    };
  }
  return { valid: true };
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function timeAgo(dateStr) {
  if (!dateStr) return '';
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(dateStr);
}

export function getStatusBadgeClasses(type, status) {
  if (status === 'Returned') {
    return 'bg-[#858392]/12 text-[#858392] border border-[#858392]/30';
  }
  if (type === 'Lost') {
    return 'bg-[#D95763]/12 text-[#D95763] border border-[#D95763]/30';
  }
  return 'bg-[#209B78]/12 text-[#209B78] border border-[#209B78]/30';
}

export function getMatchBadgeColor(score) {
  if (score >= 80) return 'bg-[#C7F36B]/35 text-[#17152B] border-[#209B78]/40';
  if (score >= 60) return 'bg-[#E9E5FF] text-[#7657F6] border-[#7657F6]/30';
  return 'bg-amber-50 text-amber-800 border-amber-200';
}
