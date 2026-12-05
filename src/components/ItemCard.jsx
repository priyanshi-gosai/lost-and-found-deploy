import { Link } from 'react-router-dom';
import { Calendar, MapPin, Tag, ArrowRight, Clock } from 'lucide-react';
import { formatDate, getStatusBadgeClasses, timeAgo } from '../lib/constants';
import { CategoryArtwork } from './CategoryArtwork';

export function ItemCard({ item }) {
  const isReturned = item.status === 'Returned';
  const badgeLabel = isReturned ? 'Returned' : item.type;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#5B3A8E]/30 hover:shadow-md">
      <div className="relative h-44 w-full overflow-hidden bg-slate-100">
        {item.image_url ? (
          <img
            src={item.image_url}
            alt={item.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <CategoryArtwork category={item.category} className="h-full" />
        )}

        <div className="absolute left-3 top-3 flex items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold tracking-wide shadow-xs ${getStatusBadgeClasses(
              item.type,
              item.status
            )}`}
          >
            {badgeLabel}
          </span>
        </div>

        {item.color && (
          <span className="absolute right-3 top-3 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 shadow-xs backdrop-blur-xs">
            {item.color}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1 rounded-md bg-[#EEE8F7] px-2 py-0.5 font-medium text-[#5B3A8E]">
            <Tag className="h-3 w-3" />
            {item.category}
          </span>
          <span className="inline-flex items-center gap-1 text-slate-400" title={formatDate(item.created_at)}>
            <Clock className="h-3 w-3" />
            {timeAgo(item.created_at)}
          </span>
        </div>

        <h3 className="mt-2.5 line-clamp-1 text-base font-bold text-[#252638] group-hover:text-[#5B3A8E] transition-colors">
          {item.title}
        </h3>

        <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-600">
          {item.description}
        </p>

        <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#19A7A0]" />
            <span className="truncate font-medium text-slate-700">{item.location}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span>
              {item.type === 'Lost' ? 'Lost on ' : 'Found on '}
              {formatDate(item.item_date)}
            </span>
          </div>
        </div>

        <Link
          to={`/items/${item.id}`}
          className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#EEE8F7]/80 px-3.5 py-2.5 text-sm font-semibold text-[#5B3A8E] transition-colors hover:bg-[#5B3A8E] hover:text-white"
        >
          View Details
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    </article>
  );
}
