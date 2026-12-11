import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import {
  TOP5_SIZE,
  blankTop5Entries,
  deleteTop5List,
  fetchAdminTop5List,
  fetchAdminTop5Lists,
  saveTop5List,
  top5Slugify,
  top5ValidationMessage,
  validateTop5Entries,
  validateTop5List,
} from "../lib/top5";
import type { Top5EntryInput, Top5ListRow } from "../lib/top5";
import { fetchPublishedReviews } from "../lib/reviews";
import type { ReviewRow } from "../lib/reviews";
import { t } from "../lib/i18n";

const inputClass =
  "mt-2 w-full rounded-xl border border-line bg-panel-2 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-saffron focus:outline-none disabled:opacity-50";
const labelClass = "block text-xs font-bold uppercase tracking-[0.18em] text-zinc-400";

/** Owner-only Top 5 editor. Same gates as the review editor: the
 * route is hidden from the header unless the signed-in user is an
 * admin, and the save itself is rejected by RLS for anyone else. */
export default function Top5Editor({
  listId,
  user,
  isAdmin,
}: {
  listId: string | null;
  user: User | null;
  isAdmin: boolean;
}) {
  const [existing, setExisting] = useState<Top5ListRow | null>(null);
  const [mine, setMine] = useState<Top5ListRow[]>([]);
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [loading, setLoading] = useState(listId !== null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [city, setCity] = useState("Fort Wayne");
  const [foodType, setFoodType] = useState("");
  const [blurb, setBlurb] = useState("");
  const [entries, setEntries] = useState<Top5EntryInput[]>(blankTop5Entries());

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!user || !isAdmin) return;
    let cancelled = false;
    if (listId) {
      setLoading(true);
      fetchAdminTop5List(listId)
        .then((row) => {
          if (!cancelled && row) {
            setExisting(row);
            setTitle(row.title);
            setSlug(row.slug);
            setSlugTouched(true);
            setCity(row.city);
            setFoodType(row.food_type);
            setBlurb(row.blurb ?? "");
            const filled = blankTop5Entries();
            for (const entry of row.entries) {
              if (entry.position >= 1 && entry.position <= TOP5_SIZE) {
                filled[entry.position - 1] = {
                  place_name: entry.place_name,
                  review_id: entry.review_id,
                  note: entry.note ?? "",
                };
              }
            }
            setEntries(filled);
          }
        })
        .catch((e: unknown) => {
          if (!cancelled)
            setLoadError(e instanceof Error ? e.message : "Failed to load the list");
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    } else {
      fetchAdminTop5Lists()
        .then((rows) => {
          if (!cancelled) setMine(rows);
        })
        .catch(() => {
          if (!cancelled) setMine([]);
        });
    }
    fetchPublishedReviews()
      .then((rows) => {
        if (!cancelled) setReviews(rows);
      })
      .catch(() => {
        if (!cancelled) setReviews([]);
      });
    return () => {
      cancelled = true;
    };
  }, [listId, user, isAdmin]);

  if (!user) {
    return (
      <div className="py-16 text-center">
        <p className="text-xl font-black tracking-tight text-white">{t("signInToWrite")}</p>
        <p className="mt-2 text-sm text-zinc-400">{t("ownerOnlyWrite")}</p>
        <a
          href="#/signin"
          className="mt-6 inline-block rounded-full bg-saffron px-6 py-2 text-sm font-black uppercase tracking-wide text-black hover:bg-saffron-deep"
        >
          {t("signIn")}
        </a>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="py-16 text-center">
        <p className="text-xl font-black tracking-tight text-white">{t("notYourDesk")}</p>
        <p className="mt-2 text-sm text-zinc-400">{t("notYourDeskSub")}</p>
        <a
          href="#/"
          className="mt-6 inline-block rounded-full border border-line px-5 py-2 text-sm font-bold text-zinc-200 hover:border-saffron"
        >
          {t("backToReviews")}
        </a>
      </div>
    );
  }

  if (loading) {
    return <p className="py-16 text-center text-zinc-400">{t("loadingEditor")}</p>;
  }

  if (loadError) {
    return (
      <p role="alert" className="py-16 text-center text-red-300">
        {loadError}
      </p>
    );
  }

  if (listId && !existing) {
    return (
      <div className="py-16 text-center">
        <p className="text-xl font-black tracking-tight text-white">{t("top5NoListHere")}</p>
        <a
          href="#/top5/write"
          className="mt-6 inline-block rounded-full border border-line px-5 py-2 text-sm font-bold text-zinc-200 hover:border-saffron"
        >
          {t("top5WriteHeading")}
        </a>
      </div>
    );
  }

  function onTitleChange(value: string) {
    setTitle(value);
    if (!slugTouched) setSlug(top5Slugify(value));
    setSaved(null);
  }

  function setEntry(index: number, patch: Partial<Top5EntryInput>) {
    setEntries((prev) => prev.map((entry, i) => (i === index ? { ...entry, ...patch } : entry)));
    setSaved(null);
  }

  async function save(publish: boolean) {
    if (saving || !user) return;
    const values = { slug: slug.trim(), city, food_type: foodType, title, blurb, entries };
    const problem = validateTop5List(values) ?? validateTop5Entries(entries, publish);
    if (problem) {
      setSaveError(top5ValidationMessage(problem));
      return;
    }
    setSaving(true);
    setSaveError(null);
    setSaved(null);
    try {
      const row = await saveTop5List({ ...values, id: listId, publish }, user.id);
      setSaved(publish ? t("published") : t("draft"));
      if (!listId) {
        window.location.hash = `#/top5/write/${row.id}`;
      } else {
        setExisting(row);
      }
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Saving failed — try again.");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!listId || deleting) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setDeleting(true);
    try {
      await deleteTop5List(listId);
      window.location.hash = "#/top5/write";
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Deleting failed — try again.");
      setConfirmDelete(false);
      setDeleting(false);
    }
  }

  const isPublished = existing?.status === "published";

  return (
    <section className="mx-auto max-w-2xl pt-10 sm:pt-14">
      <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
        {listId ? t("top5EditHeading") : t("top5WriteHeading")}
      </h1>
      {existing && (
        <p className="mt-2 text-sm text-zinc-400">
          {isPublished ? (
            <>
              {t("publishedLive")}{" "}
              <a href={`#/top5/${existing.slug}`} className="font-bold text-saffron hover:underline">
                {t("viewLive")}
              </a>
            </>
          ) : (
            t("draftNote")
          )}
        </p>
      )}

      <form
        className="mt-8 rounded-2xl border border-line bg-panel p-4 sm:p-5"
        onSubmit={(e) => {
          e.preventDefault();
          void save(false);
        }}
      >
        <label className={labelClass} htmlFor="top5-title">
          {t("top5Title")}
        </label>
        <input
          id="top5-title"
          type="text"
          value={title}
          maxLength={120}
          disabled={saving}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder="Top 5 pizza in Fort Wayne"
          className={inputClass}
        />

        <label className={`${labelClass} mt-4`} htmlFor="top5-slug">
          Slug
        </label>
        <input
          id="top5-slug"
          type="text"
          value={slug}
          maxLength={80}
          disabled={saving}
          onChange={(e) => {
            setSlug(e.target.value);
            setSlugTouched(true);
          }}
          placeholder="top-5-pizza-in-fort-wayne"
          className={inputClass}
        />
        <p className="mt-1 text-xs text-zinc-500">The link: #/top5/{slug || "your-slug"}</p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="top5-city">
              {t("top5City")}
            </label>
            <input
              id="top5-city"
              type="text"
              value={city}
              disabled={saving}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Fort Wayne"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="top5-food">
              {t("top5Food")}
            </label>
            <input
              id="top5-food"
              type="text"
              value={foodType}
              disabled={saving}
              onChange={(e) => setFoodType(e.target.value)}
              placeholder="pizza"
              className={inputClass}
            />
          </div>
        </div>

        <label className={`${labelClass} mt-4`} htmlFor="top5-blurb">
          {t("top5Blurb")}
        </label>
        <textarea
          id="top5-blurb"
          value={blurb}
          rows={2}
          disabled={saving}
          onChange={(e) => setBlurb(e.target.value)}
          placeholder="One line about this list."
          className={`${inputClass} resize-y`}
        />

        <span className={`${labelClass} mt-6`}>{t("top5Places")}</span>
        <div className="mt-2 space-y-4">
          {entries.map((entry, i) => (
            <div key={i} className="rounded-xl border border-line bg-panel-2 p-3">
              <div className="flex items-baseline gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-saffron text-sm font-black text-black">
                  {i + 1}
                </span>
                <label className={labelClass} htmlFor={`top5-place-${i}`}>
                  {t("top5PlaceName")}
                </label>
              </div>
              <input
                id={`top5-place-${i}`}
                type="text"
                value={entry.place_name}
                maxLength={120}
                disabled={saving}
                onChange={(e) => setEntry(i, { place_name: e.target.value })}
                placeholder="The name of the place"
                className={inputClass}
              />
              <label className={`${labelClass} mt-3`} htmlFor={`top5-note-${i}`}>
                {t("top5Note")}
              </label>
              <input
                id={`top5-note-${i}`}
                type="text"
                value={entry.note}
                maxLength={500}
                disabled={saving}
                onChange={(e) => setEntry(i, { note: e.target.value })}
                placeholder="Why it made the list"
                className={inputClass}
              />
              <label className={`${labelClass} mt-3`} htmlFor={`top5-review-${i}`}>
                {t("top5LinkedReview")}
              </label>
              <select
                id={`top5-review-${i}`}
                value={entry.review_id ?? ""}
                disabled={saving}
                onChange={(e) => setEntry(i, { review_id: e.target.value || null })}
                className={inputClass}
              >
                <option value="">{t("top5NoLinkedReview")}</option>
                {reviews.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.place_name}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-zinc-500">
          A published list needs all five places named. Drafts can be partial.
        </p>

        {saveError && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-red-500/50 bg-red-950 px-3 py-2 text-sm text-red-200"
          >
            {saveError}
          </p>
        )}
        {saved && !saveError && <p className="mt-4 text-sm text-saffron">{saved}</p>}

        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => void save(false)}
            disabled={saving}
            className="rounded-full border border-line px-6 py-3 text-sm font-black uppercase tracking-wide text-zinc-100 transition-colors hover:border-saffron disabled:opacity-50"
          >
            {saving ? "Saving…" : t("saveDraft")}
          </button>
          <button
            type="button"
            onClick={() => void save(true)}
            disabled={saving}
            className="rounded-full bg-saffron px-6 py-3 text-sm font-black uppercase tracking-wide text-black transition-colors hover:bg-saffron-deep disabled:opacity-50"
          >
            {saving ? "Saving…" : isPublished ? t("saveKeepPublished") : t("publish")}
          </button>
          {isPublished && (
            <button
              type="button"
              onClick={() => void save(false)}
              disabled={saving}
              className="rounded-full border border-line px-6 py-3 text-sm font-black uppercase tracking-wide text-zinc-100 transition-colors hover:border-saffron disabled:opacity-50"
            >
              {t("unpublish")}
            </button>
          )}
        </div>

        {listId && (
          <div className="mt-6 border-t border-line pt-4">
            <button
              type="button"
              onClick={() => void remove()}
              disabled={deleting}
              className="text-sm font-bold text-red-300 hover:underline disabled:opacity-50"
            >
              {confirmDelete ? t("deleteTop5ListConfirm") : t("deleteTop5List")}
            </button>
          </div>
        )}
      </form>

      {!listId && mine.length > 0 && (
        <div className="mt-10">
          <h2 className="text-xl font-black tracking-tight text-white">{t("top5YourLists")}</h2>
          <ul className="mt-4 space-y-2">
            {mine.map((l) => (
              <li
                key={l.id}
                className="flex items-baseline justify-between gap-3 rounded-2xl border border-line bg-panel px-4 py-3"
              >
                <a href={`#/top5/write/${l.id}`} className="font-bold text-zinc-100 hover:text-saffron">
                  {l.title || "(untitled)"}
                </a>
                <span className="shrink-0 text-xs font-bold uppercase tracking-wider text-zinc-500">
                  {l.status === "published" ? t("published") : t("draft")}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
