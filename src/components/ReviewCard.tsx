import type { PlaceType, ReviewRow } from "../lib/reviews";
import Stars from "./Stars";

function typeLabel(type: PlaceType | string): string {
  switch (type) {
    case "restaurant":
      return "Restaurant";
    case "experience":
      return "Experience";
    case "discovery":
      return "Discovery";
    case "recommendation":
      return "Recommendation";
    default:
      return type;
  }
}

export default function ReviewCard({ review }: { review: ReviewRow }) {
  const meta = [review.cuisine, review.area]
    .filter((part): part is string => Boolean(part))
    .join(" · ");
  return (
    <a
      href={`#/review/${review.slug}`}
      className="rise group flex h-full flex-col overflow-hidden rounded-2xl border border-amber-500/15 bg-panel/80 shadow-[0_2px_24px_rgba(0,0,0,0.35)] transition-all duration-300 hover:-translate-y-0.5 hover:border-saffron/50 hover:shadow-[0_12px_40px_rgba(245,158,11,0.12)]"
    >
      {review.cover_image_url ? (
        <div className="relative aspect-[16/10] w-full overflow-hidden">
          <img
            src={review.cover_image_url}
            alt=""
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"
          />
          <span className="glass-badge absolute left-4 top-4 rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-wider text-amber-200">
            {typeLabel(review.place_type)}
          </span>
          <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
            <h3 className="font-display text-2xl font-bold leading-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)]">
              {review.place_name}
            </h3>
            {meta && (
              <p className="mt-1 text-sm text-zinc-200 drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">
                {meta}
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="p-4 sm:p-5">
          <h3 className="font-display text-2xl font-bold leading-tight text-white">
            {review.place_name}
          </h3>
          {meta && <p className="mt-1 text-sm text-zinc-400">{meta}</p>}
        </div>
      )}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 p-4 sm:px-5 sm:py-4">
        <span className="flex flex-wrap items-center gap-2">
          {!review.cover_image_url && (
            <span className="rounded-full bg-panel-2 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-saffron">
              {typeLabel(review.place_type)}
            </span>
          )}
          {review.price_range && (
            <span className="glass-badge rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-wider text-amber-200">
              {review.price_range}
            </span>
          )}
        </span>
        <Stars rating={review.rating} />
      </div>
    </a>
  );
}
