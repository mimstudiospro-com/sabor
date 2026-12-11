import { useEffect, useState } from "react";
import { fetchPublishedTop5List } from "../lib/top5";
import type { Top5ListWithEntries } from "../lib/top5";
import { t } from "../lib/i18n";

export default function Top5Page({ slug }: { slug: string }) {
  const [list, setList] = useState<Top5ListWithEntries | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void fetchPublishedTop5List(slug)
      .then((row) => {
        if (!cancelled) setList(row);
      })
      .catch(() => {
        // Defensive fetch already returns null on a missing table;
        // anything else just shows the empty state too.
        if (!cancelled) setList(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return <p className="py-16 text-center text-zinc-400">{t("loadingTop5Lists")}</p>;
  }

  if (!list) {
    return (
      <div className="py-16 text-center">
        <p className="text-xl font-black tracking-tight text-white">{t("top5NoListHere")}</p>
        <a
          href="#/"
          className="mt-6 inline-block rounded-full border border-line px-5 py-2 text-sm font-bold text-zinc-200 hover:border-saffron"
        >
          {t("top5BackHome")}
        </a>
      </div>
    );
  }

  return (
    <article className="mx-auto max-w-2xl pt-10 sm:pt-14">
      <a href="#/" className="text-sm font-bold text-saffron hover:underline">
        {t("top5BackHome")}
      </a>
      <h1 className="mt-6 text-4xl font-black tracking-tight text-white sm:text-5xl">{list.title}</h1>
      <p className="mt-3 text-lg text-zinc-300">
        Top 5 {list.food_type} in {list.city}
      </p>
      {(list.blurb ?? "").trim() && <p className="mt-2 text-sm text-zinc-400">{list.blurb}</p>}

      {list.entries.length === 0 ? (
        <p className="py-16 text-center text-zinc-400">{t("emptyTop5Lists")}</p>
      ) : (
        <ol className="mt-8 space-y-4">
          {list.entries.map((entry) => (
            <li
              key={entry.id}
              className="flex gap-4 rounded-2xl border border-amber-500/15 bg-panel/80 p-4 shadow-[0_2px_24px_rgba(0,0,0,0.35)] transition-colors hover:border-saffron/40 sm:p-5"
            >
              <span
                aria-hidden="true"
                className="rank-medal flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-xl font-bold"
              >
                {String(entry.position).padStart(2, "0")}
              </span>
              <div className="min-w-0">
                <h2 className="text-xl font-black tracking-tight text-white">{entry.place_name}</h2>
                {(entry.note ?? "").trim() && <p className="mt-1 text-sm text-zinc-300">{entry.note}</p>}
                {entry.review && (
                  <a
                    href={`#/review/${entry.review.slug}`}
                    className="mt-2 inline-block text-sm font-bold text-saffron hover:underline"
                  >
                    {t("top5ReadReview")} →
                  </a>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </article>
  );
}
