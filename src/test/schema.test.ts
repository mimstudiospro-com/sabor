import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sql = readFileSync(new URL("../../supabase/schema.sql", import.meta.url), "utf8");
const addSql = readFileSync(new URL("../../supabase/add-sabor-reviews.sql", import.meta.url), "utf8");
const addTop5Sql = readFileSync(new URL("../../supabase/add-top5-lists.sql", import.meta.url), "utf8");

// Strip comment lines and collapse blank-line runs: the three files
// differ in headers and blank lines, never in SQL.
const strip = (text: string): string =>
  text
    .split("\n")
    .filter((line) => !line.trim().startsWith("--"))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

describe("supabase/schema.sql", () => {
  it("is the reviews SQL followed by the Top 5 SQL (bodies identical, headers differ)", () => {
    expect(strip(sql)).toBe(`${strip(addSql)}\n\n${strip(addTop5Sql)}`);
    // No email address may ever appear in any file.
    expect(addSql).not.toMatch(/@/);
    expect(addTop5Sql).not.toMatch(/@/);
    expect(sql).not.toMatch(/@/);
  });

  it("creates the sabor_reviews table — and nothing else", () => {
    expect(sql).toMatch(/create table if not exists public\.sabor_reviews/i);
    expect(sql).not.toMatch(/create table if not exists public\.articles/i);
    expect(sql).not.toMatch(/create table if not exists public\.admins/i);
  });

  it("enforces the review shape: type, half-step rating 1–5, price, slug, one body", () => {
    expect(sql).toMatch(/place_type in \('restaurant', 'experience', 'discovery', 'recommendation'\)/i);
    expect(sql).toMatch(/rating >= 1 and rating <= 5 and rating \* 2 = floor\(rating \* 2\)/i);
    expect(sql).toMatch(/price_range is null or price_range in \('\$', '\$\$', '\$\$\$', '\$\$\$\$'\)/i);
    expect(sql).toMatch(/slug ~ '\^\[a-z0-9\]\+\(-\[a-z0-9\]\+\)\*\$'/i);
    expect(sql).toMatch(/char_length\(btrim\(body_en\)\) > 0/i);
    expect(sql).toMatch(/status in \('draft', 'published'\)/i);
  });

  it("enables RLS: public reads published rows only, writes owner-only via has_role", () => {
    expect(sql).toMatch(/alter table public\.sabor_reviews enable row level security/i);
    expect(sql).toMatch(/create policy "Anyone can read published reviews" on public\.sabor_reviews/i);
    expect(sql).toMatch(/for select to anon, authenticated using \(status = 'published'\)/i);
    expect(sql).toMatch(/create policy "Admins read all reviews" on public\.sabor_reviews/i);
    expect(sql).toMatch(/create policy "Admins write reviews" on public\.sabor_reviews/i);
    expect(sql).toMatch(/create policy "Admins update reviews" on public\.sabor_reviews/i);
    expect(sql).toMatch(/create policy "Admins delete reviews" on public\.sabor_reviews/i);
    expect(sql).toMatch(/for insert to authenticated with check \(public\.has_role\(auth\.uid\(\), 'admin'\)\)/i);
    expect(sql).toMatch(/grant select on public\.sabor_reviews to anon, authenticated/i);
    expect(sql).toMatch(/grant insert, update, delete on public\.sabor_reviews to authenticated/i);
  });

  it("keeps updated_at honest with a trigger", () => {
    expect(sql).toMatch(/create or replace function public\.sabor_set_updated_at\(\)/i);
    expect(sql).toMatch(/create trigger sabor_reviews_updated_at/i);
  });

  it("seeds zero reviews — the table starts empty on purpose", () => {
    expect(sql).not.toMatch(/insert into public\.sabor_reviews/i);
  });

  it("creates the Top 5 tables — lists and ranked entries", () => {
    expect(sql).toMatch(/create table if not exists public\.sabor_top5_lists/i);
    expect(sql).toMatch(/create table if not exists public\.sabor_top5_entries/i);
    expect(sql).toMatch(/list_id uuid not null references public\.sabor_top5_lists \(id\) on delete cascade/i);
    expect(sql).toMatch(/review_id uuid references public\.sabor_reviews \(id\) on delete set null/i);
    expect(sql).toMatch(/position int not null check \(position between 1 and 5\)/i);
    expect(sql).toMatch(/constraint sabor_top5_entries_list_position unique \(list_id, position\)/i);
    expect(sql).toMatch(/status in \('draft', 'published'\)/i);
  });

  it("enables RLS on the Top 5 tables: public reads published lists only, writes owner-only", () => {
    expect(sql).toMatch(/alter table public\.sabor_top5_lists enable row level security/i);
    expect(sql).toMatch(/alter table public\.sabor_top5_entries enable row level security/i);
    expect(sql).toMatch(/create policy "Anyone can read published Top 5 lists" on public\.sabor_top5_lists/i);
    expect(sql).toMatch(
      /create policy "Anyone can read entries of published Top 5 lists" on public\.sabor_top5_entries/i,
    );
    expect(sql).toMatch(/create policy "Admins write Top 5 lists" on public\.sabor_top5_lists/i);
    expect(sql).toMatch(/create policy "Admins write Top 5 entries" on public\.sabor_top5_entries/i);
    expect(sql).toMatch(/create policy "Admins delete Top 5 lists" on public\.sabor_top5_lists/i);
    expect(sql).toMatch(/grant select on public\.sabor_top5_lists to anon, authenticated/i);
    expect(sql).toMatch(/grant select on public\.sabor_top5_entries to anon, authenticated/i);
    expect(sql).toMatch(/grant insert, update, delete on public\.sabor_top5_lists to authenticated/i);
    expect(sql).toMatch(/grant insert, update, delete on public\.sabor_top5_entries to authenticated/i);
  });

  it("seeds zero Top 5 lists or entries — the tables start empty on purpose", () => {
    expect(sql).not.toMatch(/insert into public\.sabor_top5_lists/i);
    expect(sql).not.toMatch(/insert into public\.sabor_top5_entries/i);
  });
});
