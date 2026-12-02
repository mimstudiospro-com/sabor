import { supabase, supabaseConfigured } from "./supabase";
import { slugify } from "./reviews";
import type { ReviewRow } from "./reviews";

/**
 * A Top 5 list: five places, ranked, in one city, for one kind of
 * food — "Top 5 pizza in Fort Wayne". The hub Hiram wants Sabor to
 * grow into: the place you go when visiting a city to find the top 5
 * of something, by a curated reviewer. Lists are English-only, like
 * the reviews.
 */
export type Top5ListRow = {
  id: string;
  slug: string;
  city: string;
  food_type: string;
  title: string;
  blurb: string;
  status: string;
  author_id: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Top5EntryRow = {
  id: string;
  list_id: string;
  position: number;
  place_name: string;
  review_id: string | null;
  note: string;
  created_at: string;
  updated_at: string;
};

/** An entry with its linked review resolved (null when unlinked, or
 * when the linked review is not published). */
export type Top5EntryWithReview = Top5EntryRow & {
  review: Pick<ReviewRow, "slug" | "place_name"> | null;
};

export type Top5ListWithEntries = Top5ListRow & {
  entries: Top5EntryWithReview[];
};

export const MAX_TOP5_FIELD_LENGTH = 120;
export const MAX_TOP5_NOTE_LENGTH = 500;
export const TOP5_SIZE = 5;

export interface Top5EntryInput {
  place_name: string;
  /** Null for no linked review. */
  review_id: string | null;
  note: string;
}

export interface Top5FormValues {
  slug: string;
  city: string;
  food_type: string;
  title: string;
  blurb: string;
  entries: Top5EntryInput[];
}

/** Five empty entry rows, positions 1–5. */
export function blankTop5Entries(): Top5EntryInput[] {
  return Array.from({ length: TOP5_SIZE }, () => ({ place_name: "", review_id: null, note: "" }));
}

/** Entries sorted by position, 1 first. Never mutates the input. */
export function sortTop5Entries<T extends { position: number }>(entries: T[]): T[] {
  return [...entries].sort((a, b) => a.position - b.position);
}

/** Entries with a place name, re-numbered 1..n in their given order. */
export function keptTop5Entries(entries: Top5EntryInput[]): (Top5EntryInput & { position: number })[] {
  return entries
    .filter((e) => e.place_name.trim().length > 0)
    .map((e, i) => ({ ...e, place_name: e.place_name.trim(), note: e.note.trim(), position: i + 1 }));
}

/**
 * Validate list fields against the `sabor_top5_lists` constraints.
 * Returns a dictionary key for the first problem, or null.
 */
export function validateTop5List(values: Top5FormValues): string | null {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(values.slug) || values.slug.length > 80) {
    return "errorTop5Slug";
  }
  const city = values.city.trim();
  if (city.length < 1 || city.length > MAX_TOP5_FIELD_LENGTH) return "errorTop5City";
  const food = values.food_type.trim();
  if (food.length < 1 || food.length > MAX_TOP5_FIELD_LENGTH) return "errorTop5Food";
  const title = values.title.trim();
  if (title.length < 1 || title.length > MAX_TOP5_FIELD_LENGTH) return "errorTop5Title";
  return null;
}

/**
 * Validate the entry rows. `requireFull` is true when publishing: a
 * published list needs all five places named. Drafts may be partial.
 * Returns a dictionary key for the first problem, or null.
 */
export function validateTop5Entries(entries: Top5EntryInput[], requireFull: boolean): string | null {
  const kept = keptTop5Entries(entries);
  if (requireFull && kept.length < TOP5_SIZE) return "errorTop5NeedFive";
  for (const entry of kept) {
    if (entry.place_name.length > MAX_TOP5_FIELD_LENGTH) return "errorTop5Place";
    if (entry.note.length > MAX_TOP5_NOTE_LENGTH) return "errorTop5Note";
    if (entry.review_id !== null && entry.review_id.trim().length === 0) return "errorTop5Review";
  }
  return null;
}

/** Validation messages, in English. */
export const TOP5_VALIDATION_MESSAGES: Record<string, string> = {
  errorTop5Slug: "Use lowercase letters, numbers, and hyphens for the slug.",
  errorTop5City: "Give it a city (up to 120 characters).",
  errorTop5Food: "Give it a food (up to 120 characters).",
  errorTop5Title: "Give the list a title (up to 120 characters).",
  errorTop5Place: "Place names are up to 120 characters.",
  errorTop5Note: "Notes are up to 500 characters.",
  errorTop5Review: "Pick a linked review, or leave it unlinked.",
  errorTop5NeedFive: "A published list needs all five places named.",
};

export function top5ValidationMessage(key: string): string {
  return TOP5_VALIDATION_MESSAGES[key] ?? key;
}

/** Suggested slug for a list: "Top 5 pizza in Fort Wayne" → "top-5-pizza-in-fort-wayne". */
export function top5Slugify(title: string): string {
  return slugify(title);
}

function requireClient() {
  if (!supabaseConfigured || !supabase) {
    throw new Error("Top 5 lists are not connected yet");
  }
  return supabase;
}

/**
 * Published Top 5 lists, newest first. Public read.
 *
 * Defensive by design: when the Top 5 tables do not exist yet (the
 * SQL has not been run), the query fails and this returns [] — the
 * home page shows the empty state instead of crashing.
 */
export async function fetchPublishedTop5Lists(): Promise<Top5ListRow[]> {
  let client;
  try {
    client = requireClient();
  } catch {
    return [];
  }
  const { data, error } = await client
    .from("sabor_top5_lists")
    .select("*")
    .eq("status", "published")
    .order("published_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });
  if (error) {
    console.warn("Top 5 lists unavailable:", error.message);
    return [];
  }
  return (data ?? []) as Top5ListRow[];
}

/** One published list by slug, with its ranked entries. Public read.
 * Returns null when the list does not exist, is not published, or
 * the Top 5 tables do not exist yet. */
export async function fetchPublishedTop5List(slug: string): Promise<Top5ListWithEntries | null> {
  let client;
  try {
    client = requireClient();
  } catch {
    return null;
  }
  const { data: list, error: listError } = await client
    .from("sabor_top5_lists")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (listError || !list) {
    if (listError) console.warn("Top 5 list unavailable:", listError.message);
    return null;
  }
  const { data: entries, error: entriesError } = await client
    .from("sabor_top5_entries")
    .select("*")
    .eq("list_id", list.id)
    .order("position", { ascending: true });
  if (entriesError) {
    console.warn("Top 5 entries unavailable:", entriesError.message);
    return { ...(list as Top5ListRow), entries: [] };
  }
  const rows = sortTop5Entries((entries ?? []) as Top5EntryRow[]);
  // Resolve linked reviews to their public slugs, so entries can
  // link to the full review. Only published reviews resolve.
  const reviewIds = [...new Set(rows.map((e) => e.review_id).filter((id): id is string => Boolean(id)))];
  const byId = new Map<string, Pick<ReviewRow, "slug" | "place_name">>();
  for (const id of reviewIds) {
    try {
      const review = await fetchPublishedReviewById(id);
      if (review) byId.set(id, { slug: review.slug, place_name: review.place_name });
    } catch {
      // A missing review just leaves the entry unlinked.
    }
  }
  return {
    ...(list as Top5ListRow),
    entries: rows.map((entry) => ({ ...entry, review: byId.get(entry.review_id ?? "") ?? null })),
  };
}

/** One published review by id, or null. Used to resolve entry links. */
async function fetchPublishedReviewById(id: string): Promise<ReviewRow | null> {
  const client = requireClient();
  const { data, error } = await client
    .from("sabor_reviews")
    .select("*")
    .eq("id", id)
    .eq("status", "published")
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data ?? null) as ReviewRow | null;
}

/** Every list, drafts included, newest-edited first. Admin only —
 * the RLS policy rejects anyone else. */
export async function fetchAdminTop5Lists(): Promise<Top5ListRow[]> {
  const client = requireClient();
  const { data, error } = await client
    .from("sabor_top5_lists")
    .select("*")
    .order("updated_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Top5ListRow[];
}

/** One list by id, draft or published, with its entries. Admin only. */
export async function fetchAdminTop5List(id: string): Promise<Top5ListWithEntries | null> {
  const client = requireClient();
  const { data: list, error: listError } = await client
    .from("sabor_top5_lists")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (listError) throw new Error(listError.message);
  if (!list) return null;
  const { data: entries, error: entriesError } = await client
    .from("sabor_top5_entries")
    .select("*")
    .eq("list_id", id)
    .order("position", { ascending: true });
  if (entriesError) throw new Error(entriesError.message);
  const rows = sortTop5Entries((entries ?? []) as Top5EntryRow[]);
  return {
    ...(list as Top5ListRow),
    entries: rows.map((entry) => ({ ...entry, review: null })),
  };
}

export interface SaveTop5ListInput extends Top5FormValues {
  /** Null for a new list; set when editing. */
  id: string | null;
  /** True when publishing now; false saves as draft. */
  publish: boolean;
}

/**
 * Insert or update a list and its entries. Entries are replaced
 * wholesale on every save (delete + insert in position order).
 * Publishing sets published_at (first publish only); unpublishing
 * clears it. RLS rejects non-admins.
 */
export async function saveTop5List(input: SaveTop5ListInput, authorId: string): Promise<Top5ListRow> {
  const client = requireClient();
  const kept = keptTop5Entries(input.entries);
  const values = {
    slug: input.slug.trim(),
    city: input.city.trim(),
    food_type: input.food_type.trim(),
    title: input.title.trim(),
    blurb: input.blurb.trim(),
    status: input.publish ? "published" : "draft",
    author_id: authorId,
    published_at: null as string | null,
  };
  if (input.publish) {
    if (input.id) {
      // Keep the original publish date when re-publishing an edit.
      const existing = await fetchAdminTop5List(input.id);
      values.published_at = existing?.published_at ?? new Date().toISOString();
    } else {
      values.published_at = new Date().toISOString();
    }
  }
  let row: Top5ListRow;
  if (input.id) {
    const { data, error } = await client
      .from("sabor_top5_lists")
      .update(values)
      .eq("id", input.id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    row = data as Top5ListRow;
  } else {
    const { data, error } = await client.from("sabor_top5_lists").insert(values).select("*").single();
    if (error) throw new Error(error.message);
    row = data as Top5ListRow;
  }
  // Replace the entries wholesale.
  const { error: deleteError } = await client.from("sabor_top5_entries").delete().eq("list_id", row.id);
  if (deleteError) throw new Error(deleteError.message);
  if (kept.length > 0) {
    const { error: insertError } = await client.from("sabor_top5_entries").insert(
      kept.map((entry) => ({
        list_id: row.id,
        position: entry.position,
        place_name: entry.place_name,
        review_id: entry.review_id,
        note: entry.note,
      })),
    );
    if (insertError) throw new Error(insertError.message);
  }
  return row;
}

/** Delete a list. Its entries go with it (ON DELETE CASCADE). Admin only. */
export async function deleteTop5List(id: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.from("sabor_top5_lists").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
