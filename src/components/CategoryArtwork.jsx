import {
  Laptop,
  Pencil,
  Droplets,
  Backpack,
  IdCard,
  Shirt,
  BookOpen,
  KeyRound,
  Watch,
  Package,
} from 'lucide-react';

const CATEGORY_CONFIG = {
  Electronics: { icon: Laptop, bg: 'from-violet-100 to-indigo-50', color: 'text-[#5B3A8E]' },
  Stationery: { icon: Pencil, bg: 'from-amber-100 to-orange-50', color: 'text-amber-700' },
  'Water Bottles': { icon: Droplets, bg: 'from-cyan-100 to-teal-50', color: 'text-[#19A7A0]' },
  Bags: { icon: Backpack, bg: 'from-purple-100 to-fuchsia-50', color: 'text-purple-700' },
  'ID Cards': { icon: IdCard, bg: 'from-sky-100 to-blue-50', color: 'text-sky-700' },
  Clothing: { icon: Shirt, bg: 'from-rose-100 to-pink-50', color: 'text-rose-700' },
  Books: { icon: BookOpen, bg: 'from-emerald-100 to-teal-50', color: 'text-emerald-700' },
  Keys: { icon: KeyRound, bg: 'from-yellow-100 to-amber-50', color: 'text-yellow-700' },
  Accessories: { icon: Watch, bg: 'from-indigo-100 to-purple-50', color: 'text-indigo-700' },
  Other: { icon: Package, bg: 'from-slate-100 to-gray-50', color: 'text-slate-600' },
};

export function CategoryArtwork({ category, className = 'h-48' }) {
  const cfg = CATEGORY_CONFIG[category] || CATEGORY_CONFIG.Other;
  const Icon = cfg.icon;

  return (
    <div
      className={`flex w-full flex-col items-center justify-center bg-gradient-to-br ${cfg.bg} ${className}`}
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/80 shadow-sm backdrop-blur-sm">
        <Icon className={`h-7 w-7 ${cfg.color}`} />
      </div>
      <span className="mt-2 text-xs font-medium text-slate-500">{category}</span>
    </div>
  );
}
