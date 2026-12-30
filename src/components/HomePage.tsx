import { useState } from "react";
import type { PlaceType, ReviewRow } from "../lib/reviews";
import { PLACE_TYPES } from "../lib/reviews";
import type { Top5ListRow } from "../lib/top5";
import { t } from "../lib/i18n";
import ReviewCard from "./ReviewCard";
import Top5Card from "./Top5Card";
import Reveal from "./Reveal";

type Filter = "all" | PlaceType;

export default function HomePage({
  reviews,
  loading,
  loadError,
  configured,
  top5Lists,
  top5Loading,
}: {
  reviews: ReviewRow[];
  loading: boolean;
  loadError: string | null;
  configured: boolean;
  top5Lists: Top5ListRow[];
  top5Loading: boolean;
}) {
  const [filter, setFilter] = useState<Filter>("all");

  const shown = filter === "all" ? reviews : reviews.filter((r) => r.place_type === filter);

  const filterLabel = (f: Filter): string => {
    if (f === "all") return t("all");
    if (f === "restaurant") return t("typeRestaurant");
    if (f === "experience") return t("typeExperience");
    if (f === "discovery") return t("typeDiscovery");
    return t("typeRecommendation");
  };

  return (
    <>
      <section className="pb-8 pt-10 text-center sm:pt-14">
        <h1 className="hero-rise text-5xl font-black leading-[0.95] tracking-tight sm:text-7xl">
          SA<span className="text-saffron">BOR</span>
        </h1>
        <p className="hero-rise mx-auto mt-4 max-w-md text-lg text-zinc-300" style={{ animationDelay: "90ms" }}>{t("tagline")}</p>
        <p className="hero-rise mx-auto mt-2 max-w-md text-sm text-zinc-500" style={{ animationDelay: "180ms" }}>{t("heroSub")}</p>
        {!configured && (
          <p className="mx-auto mt-5 max-w-md rounded-xl border border-amber-500/15 bg-panel/80 px-4 py-3 text-sm text-zinc-300">
            {t("notConnected")}
          </p>
        )}
      </section>

      <section aria-label={t("top5")}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-black tracking-tight text-white">{t("top5")}</h2>
          <p className="text-sm text-zinc-500">{t("top5Sub")}</p>
        </div>
        {top5Loading ? (
          <p className="py-10 text-center text-zinc-400">{t("loadingTop5Lists")}</p>
        ) : top5Lists.length === 0 ? (
          <p className="py-10 text-center text-zinc-400">{t("emptyTop5Lists")}</p>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {top5Lists.map((list, i) => (
              <Reveal key={list.id} delay={Math.min(i, 5) * 60} className="h-full">
                <Top5Card list={list} />
              </Reveal>
            ))}
          </div>
        )}
      </section>

      <div className="mt-12 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-black tracking-tight text-white">{t("latest")}</h2>
        <div className="flex flex-wrap gap-2" role="group" aria-label={t("latest")}>
          {(["all", ...PLACE_TYPES] as Filter[]).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              aria-pressed={filter === f}
              className={`flex-1 whitespace-nowrap rounded-full px-4 py-2 text-center text-xs font-black uppercase tracking-wide transition-all sm:flex-none ${
                filter === f
                  ? "bg-saffron text-black shadow-[0_0_24px_rgba(245,158,11,0.45)]"
                  : "border border-line text-zinc-300 hover:border-saffron hover:text-saffron"
              }`}
            >
              {filterLabel(f)}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <p className="py-16 text-center text-zinc-400">{t("loadingReviews")}</p>
      ) : loadError ? (
        <p role="alert" className="py-16 text-center text-red-300">
          {loadError}
        </p>
      ) : shown.length === 0 ? (
        <div className="py-16 text-center">
          <img src="./favicon.svg" alt="" className="mx-auto h-14 w-14 opacity-90" />
          <p className="mx-auto mt-5 max-w-sm font-display text-2xl font-bold text-white">
            Nothing here yet — but the table is set.
          </p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-zinc-400">{t("emptyReviews")}</p>
        </div>
      ) : (
        <div key={filter} className="mt-6 grid gap-4 md:grid-cols-2">
          {shown.map((review, i) => (
            <Reveal key={review.id} delay={Math.min(i, 5) * 60} className="h-full">
              <ReviewCard review={review} />
            </Reveal>
          ))}
        </div>
      )}
    </>
  );
}
