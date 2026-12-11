import type { Top5ListRow } from "../lib/top5";

export default function Top5Card({ list }: { list: Top5ListRow }) {
  return (
    <a
      href={`#/top5/${list.slug}`}
      className="rise group flex h-full flex-col rounded-2xl border border-amber-500/15 bg-panel/80 p-4 shadow-[0_2px_24px_rgba(0,0,0,0.35)] transition-all duration-300 hover:-translate-y-0.5 hover:border-saffron/50 hover:shadow-[0_12px_40px_rgba(245,158,11,0.12)] sm:p-5"
    >
      <span className="rounded-full bg-panel-2 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-saffron">
        Top 5 · {list.city}
      </span>
      <h3 className="mt-3 text-2xl font-bold tracking-tight text-white">{list.title}</h3>
      <p className="mt-1 text-sm text-zinc-400">
        Top 5 {list.food_type} in {list.city}
      </p>
      {(list.blurb ?? "").trim() && <p className="mt-2 text-sm text-zinc-300">{list.blurb}</p>}
      <span className="mt-auto inline-block pt-4 text-sm font-bold text-saffron transition-transform duration-300 group-hover:translate-x-1">
        See the five →
      </span>
    </a>
  );
}
