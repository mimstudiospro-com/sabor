import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const favicon = readFileSync(new URL("../../public/favicon.svg", import.meta.url), "utf8");
const indexHtml = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../index.css", import.meta.url), "utf8");
const app = readFileSync(new URL("../App.tsx", import.meta.url), "utf8");
const home = readFileSync(new URL("../components/HomePage.tsx", import.meta.url), "utf8");
const reviewCard = readFileSync(new URL("../components/ReviewCard.tsx", import.meta.url), "utf8");
const top5Page = readFileSync(new URL("../components/Top5Page.tsx", import.meta.url), "utf8");

describe("editorial glow-up assets", () => {
  it("favicon is Hiram's saffron flame SVG, not the old S circle", () => {
    expect(favicon).toContain('viewBox="0 0 128 128"');
    expect(favicon).toContain('id="saborGrad"');
    expect(favicon).toContain('id="emberGlow"');
    expect(favicon).not.toContain(">S</text>");
  });

  it("loads Playfair Display for headings and Plus Jakarta Sans for body", () => {
    expect(indexHtml).toContain("Playfair+Display");
    expect(indexHtml).toContain("Plus+Jakarta+Sans");
    expect(css).toContain("--font-display");
    expect(css).toContain("Playfair Display");
    expect(css).toContain("--font-sans");
    expect(css).toContain("Plus Jakarta Sans");
  });

  it("uses the obsidian canvas with warm amber ambient light", () => {
    expect(css).toContain("#0c0a08");
    expect(css).toContain("rgba(245, 158, 11, 0.04)");
    expect(css).toContain("--color-honey: #d97706");
  });

  it("header is sticky with a blurred backdrop and carries the flame mark", () => {
    expect(app).toContain("sticky top-0");
    expect(app).toContain("backdrop-blur-md");
    expect(app).toContain("bg-black/60");
    expect(app).toContain('src="./favicon.svg"');
  });

  it("filter pills glow when active and cards re-rise on filter change", () => {
    expect(home).toContain("shadow-[0_0_24px_rgba(245,158,11,0.45)]");
    expect(home).toContain("key={filter}");
  });

  it("review cards are 16:10 photo-first with a gradient overlay", () => {
    expect(reviewCard).toContain("aspect-[16/10]");
    expect(reviewCard).toContain("from-black/80");
    expect(reviewCard).toContain("group-hover:scale-105");
    expect(reviewCard).toContain("glass-badge");
  });

  it("Top 5 entries use serif gold numerals", () => {
    expect(top5Page).toContain("rank-medal");
    expect(top5Page).toContain('padStart(2, "0")');
    expect(css).toContain(".rank-medal");
  });
});
