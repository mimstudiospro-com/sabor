import type { Top5ListRow } from "../lib/top5";

export default function Top5Card({ list }: { list: Top5ListRow }) {
  return (
    <a
      href={`#/top5/${list.slug}`}
      className="rise block rounded-2xl border border-line bg-panel p-4 transition-colors hover:border-saffron/60 sm:p-5"
    >
      <span className="rounded-full bg-panel-2 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-saffron">
        Top 5 · {list.city}
      </span>
      <h3 className="mt-3 text-xl font-black tracking-tight text-white">{list.title}</h3>
      <p className="mt-1 text-sm text-zinc-400">
        Top 5 {list.food_type} in {list.city}
      </p>
      {list.blurb.trim() && <p className="mt-2 text-sm text-zinc-300">{list.blurb}</p>}
    </a>
  );
}
