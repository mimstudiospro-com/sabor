import { describe, expect, it } from "vitest";
import {
  blankTop5Entries,
  keptTop5Entries,
  sortTop5Entries,
  top5Slugify,
  top5ValidationMessage,
  validateTop5Entries,
  validateTop5List,
} from "../lib/top5";
import type { Top5EntryInput, Top5FormValues } from "../lib/top5";

function values(partial: Partial<Top5FormValues>): Top5FormValues {
  return {
    slug: "top-5-pizza-in-fort-wayne",
    city: "Fort Wayne",
    food_type: "pizza",
    title: "Top 5 pizza in Fort Wayne",
    blurb: "Five slices worth the drive.",
    entries: blankTop5Entries(),
    ...partial,
  };
}

function entries(names: string[]): Top5EntryInput[] {
  const rows = blankTop5Entries();
  names.forEach((name, i) => {
    rows[i] = { place_name: name, review_id: null, note: "" };
  });
  return rows;
}

describe("top5Slugify", () => {
  it("slugs a list title the same way reviews slug place names", () => {
    expect(top5Slugify("Top 5 pizza in Fort Wayne")).toBe("top-5-pizza-in-fort-wayne");
    expect(top5Slugify("Top 5 tacos")).toBe("top-5-tacos");
  });
});

describe("validateTop5List", () => {
  it("accepts a complete list", () => {
    expect(validateTop5List(values({}))).toBeNull();
  });

  it("rejects a bad slug and empty city, food, or title", () => {
    expect(validateTop5List(values({ slug: "Top 5 Pizza" }))).toBe("errorTop5Slug");
    expect(validateTop5List(values({ city: "   " }))).toBe("errorTop5City");
    expect(validateTop5List(values({ food_type: "" }))).toBe("errorTop5Food");
    expect(validateTop5List(values({ title: "" }))).toBe("errorTop5Title");
  });

  it("explains each problem in English", () => {
    expect(top5ValidationMessage("errorTop5Slug")).toMatch(/lowercase letters/);
    expect(top5ValidationMessage("errorTop5City")).toMatch(/city/);
    expect(top5ValidationMessage("no-such-key")).toBe("no-such-key");
  });
});

describe("validateTop5Entries", () => {
  it("publishing needs all five places; drafts can be partial", () => {
    expect(validateTop5Entries(entries(["A", "B", "C", "D", "E"]), true)).toBeNull();
    expect(validateTop5Entries(entries(["A", "B"]), true)).toBe("errorTop5NeedFive");
    expect(validateTop5Entries(entries(["A", "B"]), false)).toBeNull();
    expect(validateTop5Entries(entries([]), false)).toBeNull();
  });

  it("rejects an over-long place name or note", () => {
    expect(validateTop5Entries(entries(["A".repeat(121), "B", "C", "D", "E"]), true)).toBe(
      "errorTop5Place",
    );
    const rows = entries(["A", "B", "C", "D", "E"]);
    rows[0].note = "x".repeat(501);
    expect(validateTop5Entries(rows, true)).toBe("errorTop5Note");
  });
});

describe("keptTop5Entries", () => {
  it("drops empty rows and re-numbers the rest 1..n in order", () => {
    const kept = keptTop5Entries(entries(["First", "", "Third"]));
    expect(kept.map((e) => [e.position, e.place_name])).toEqual([
      [1, "First"],
      [2, "Third"],
    ]);
  });

  it("trims names and notes", () => {
    const rows = entries(["  Spaced  "]);
    rows[0].note = "  why  ";
    const kept = keptTop5Entries(rows);
    expect(kept[0].place_name).toBe("Spaced");
    expect(kept[0].note).toBe("why");
  });
});

describe("sortTop5Entries", () => {
  it("orders by position, 1 first, without mutating", () => {
    const rows = [
      { position: 3, place_name: "C" },
      { position: 1, place_name: "A" },
      { position: 2, place_name: "B" },
    ];
    const sorted = sortTop5Entries(rows);
    expect(sorted.map((r) => r.place_name)).toEqual(["A", "B", "C"]);
    expect(rows[0].position).toBe(3);
  });
});

describe("blankTop5Entries", () => {
  it("gives five empty rows", () => {
    const rows = blankTop5Entries();
    expect(rows).toHaveLength(5);
    expect(rows.every((r) => r.place_name === "" && r.review_id === null && r.note === "")).toBe(
      true,
    );
  });
});
