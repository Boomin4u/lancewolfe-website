import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const outputRoot = new URL("../dist/client/", import.meta.url);

async function renderedPage(path) {
  return readFile(new URL(path, outputRoot), "utf8");
}

test("homepage renders current proof, reviews, and opportunity messaging", async () => {
  const html = await renderedPage("index.html");

  assert.match(html, /Event producer specializing in talent buying &amp; marketing with hands-on experience in operations, staffing, and premium hospitality/);
  assert.match(html, /355/);
  assert.match(html, /Selected Google reviews/);
  assert.match(html, /Let’s build the next event/);
  assert.match(html, /lancemtwolfe@gmail.com/);
  assert.match(html, /mailto:lancemtwolfe@gmail\.com/);
  assert.match(html, /Contact Lance/);
  assert.match(html, /Explore Career/);
  assert.match(html, /Open to nationwide opportunities/);
  assert.doesNotMatch(html, /View Lance’s career/);
});

test("career page renders positioning, resumes, and current proof total", async () => {
  const html = await renderedPage("career/index.html");

  assert.match(html, /Best-fit work/);
  assert.match(html, /Talent buying &amp; marketing/);
  assert.match(html, /Staffing \/ Staffing Management/);
  assert.match(html, /Staffing \/ Staffing Management.{0,60}count\\":24/);
  assert.match(html, /355/);
  assert.match(html, /Connect on LinkedIn/);
  assert.match(html, /See staffing management credits/);
  assert.match(html, /role=Staffing%20%2F%20Staffing%20Management/);
});

test("timeline includes documented year-end event in the career credits", async () => {
  const html = await renderedPage("career/timeline/index.html");

  assert.match(html, /Aftershock/);
  assert.match(html, /Seven Stars/);
  assert.match(html, /JACKPOT NYE/);
  assert.match(html, /December 26-27, 2026/);
  const jackpot = (html.match(/<tr\b[^>]*>[\s\S]*?<\/tr>/g) ?? []).filter((row) => row.includes("JACKPOT NYE"));
  assert.equal(jackpot.length, 1);
  assert.doesNotMatch(jackpot[0], /Confirmed year-end booking/);
  assert.match(html, /355/);
  assert.match(html, /Employer/);
  assert.match(html, /Role/);
  assert.match(html, /timeline-filter-year/);
  assert.match(html, /timeline-filter-query/);
  assert.match(html, /timeline-filter-role/);
  assert.match(html, /timeline-filter-employer/);
  assert.match(html, /timeline-filter-state/);
  assert.match(html, /Expand all/);
  assert.match(html, /Collapse all/);
  assert.match(html, /timeline-column-date/);
  assert.doesNotMatch(html, /Reset column order/);
  assert.equal(html.match(/<thead/g)?.length, 1, "timeline should render one shared table header");
  assert.ok(html.length < 900_000, `timeline HTML is unexpectedly large: ${html.length} characters`);
});

test("2026 timeline includes all five newly reconciled event credits and corrected details", async () => {
  const html = await renderedPage("career/timeline/index.html");
  const rows = (html.match(/<tr\b[^>]*>[\s\S]*?<\/tr>/g) ?? []).filter((row) => /2026<\/td>/.test(row));
  assert.equal(rows.length, 31);
  assert.match(rows[0], /JACKPOT NYE/);
  assert.doesNotMatch(rows[0], /Confirmed year-end booking/);
  assert.match(rows[0], /December 26-27, 2026/);
  assert.match(rows[1], /Santa Monica Holiday Market/);
  assert.match(rows[1], /November–December 2026/);
  for (const event of ["Ultra Music Festival", "NASCAR Sonoma", "Vans Warped Tour Orlando", "Formula 1 Las Vegas Grand Prix", "Santa Monica Holiday Market"]) {
    assert.equal(rows.filter((row) => row.includes(event)).length, 1);
  }
  assert.match(rows.find((row) => row.includes("NHL Stadium Series")) ?? "", /February 1, 2026/);
  assert.match(rows.find((row) => row.includes("James Hardie")) ?? "", /Boca Raton, FL/);
  assert.match(rows.find((row) => row.includes("American Century Championship")) ?? "", /Stateline, NV/);
  const louderThanLife = rows.find((row) => row.includes("Louder Than Life")) ?? "";
  assert.match(louderThanLife, /SoHo \/ Danny Wimmer Presents/);
  assert.match(louderThanLife, /Bartender \/ Signage/);
  assert.equal(rows.filter((row) => row.includes("Louder Than Life")).length, 1);
  assert.equal(rows.filter((row) => row.includes("JACKPOT")).length, 1);
});

test("Chronicles index exposes publication dates", async () => {
  const html = await renderedPage("chronicles/index.html");

  assert.match(html, /Published/);
  assert.match(html, /From Consumer to Producer/);
});

test("career hub stays indexable while legacy pointers remain navigable and out of the sitemap", async () => {
  const sitemap = await renderedPage("sitemap.xml");
  const hub = await renderedPage("career/index.html");
  const robots = (html) => [...html.matchAll(/<meta name="robots" content="([^"]+)"/g)].map((match) => match[1]);

  assert.ok(sitemap.includes("<loc>https://lancewolfe.com/career/</loc>"));
  assert.ok(sitemap.includes("<loc>https://lancewolfe.com/career/timeline/</loc>"));
  assert.deepEqual(robots(hub), ["index, follow"]);
  assert.ok(hub.includes('<link rel="canonical" href="https://lancewolfe.com/career/"'));

  for (const slug of ["events", "operations", "staffing"]) {
    const html = await renderedPage(`career/${slug}/index.html`);
    assert.ok(!sitemap.includes(`/career/${slug}/`), slug);
    assert.deepEqual(robots(html), ["noindex, follow"], slug);
    assert.match(html, /<a\b[^>]*href="\/career\/"[^>]*>Open career hub<\/a>/);
    assert.match(html, /<a\b[^>]*href="\/career\/timeline\/"[^>]*>View timeline<\/a>/);
  }
});

// Guard the hiring routes and the distinction between leading and supporting teams.
test("career connects supported staffing proof to role-specific resumes", async () => {
  const html = await renderedPage("career/index.html");
  assert.match(html, /Independently leads 100\+ staff and supports deployments of 200–800 workers/);
  assert.match(html, /doubled from 40 to 80/);
  assert.match(html, /href="\/resumes\/staffing-resume.pdf"/);
  assert.match(html, /href="\/resumes\/bar-ops-resume.pdf"/);
  assert.match(html, /Staffing%20%2F%20Staffing%20Management/);
  assert.match(html, /aria-controls=/);
  assert.match(html, /lancemtwolfe@gmail.com<\/p>/);
});

test("homepage keeps detailed hiring content on Career", async () => {
  const html = await renderedPage("index.html");
  assert.doesNotMatch(html, /Where I can help|Staffing in practice|doubled from 40 to 80/);
  assert.match(html, /href="\/career\/"/);
  assert.match(html, /Event producer specializing in talent buying &amp; marketing with hands-on experience in operations, staffing, and premium hospitality/);
});

test("Texas Formula 1 roles match the confirmed career history", async () => {
  const html = await renderedPage("career/timeline/index.html");
  const rows = html.match(/<tr\b[^>]*>[\s\S]*?<\/tr>/g) ?? [];
  for (const [year, role] of [[2022, "Bartender"], [2024, "Zone Manager"], [2025, "Bartender"]]) {
    const row = rows.find((row) => row.includes(`, ${year}`) && row.includes("Formula 1 United States Grand Prix") && row.includes("Austin, TX"));
    assert.ok(row, `Missing Austin Formula 1 row for ${year}`);
    assert.match(row, new RegExp(`>${role}</td>`));
  }
});

test("Las Vegas F1 chronicle is linked, rendered, and indexed", async () => {
  const index = await renderedPage("chronicles/index.html");
  const article = await renderedPage("chronicles/behind-the-bar-at-f1-las-vegas/index.html");
  const sitemap = await renderedPage("sitemap.xml");

  assert.ok(index.includes('href="/chronicles/behind-the-bar-at-f1-las-vegas/"'));
  assert.match(article, /Behind the Bar at F1 Las Vegas/);
  assert.match(article, /quizzing myself on glassware/);
  assert.ok(sitemap.includes("https://lancewolfe.com/chronicles/behind-the-bar-at-f1-las-vegas/"));
});

test("retired Chronicle is unavailable and no longer linked", async () => {
  const index = await renderedPage("chronicles/index.html");
  const sitemap = await renderedPage("sitemap.xml");
  const retired = await renderedPage("chronicles/the-power-of-restraint/index.html");

  assert.doesNotMatch(index, /the-power-of-restraint|The Power of Restraint/);
  assert.doesNotMatch(sitemap, /the-power-of-restraint/);
  assert.match(retired, /name="robots" content="noindex"/);
  assert.match(retired, /This story has been removed/);
  assert.doesNotMatch(retired, /The Power of Restraint|Iowa cornfield/);
  await assert.rejects(access(new URL("chronicles-power-of-restraint.jpg", outputRoot)), { code: "ENOENT" });
});

test("the exported error document offers navigation and stays out of search results", async () => {
  const html = await renderedPage("404.html");
  assert.match(html, /name="robots" content="noindex"/);
  assert.match(html, /Page not found/);
  assert.match(html, /<a\b[^>]*href="\/"[^>]*>Back home/);
  assert.match(html, /href="\/career\/"/);
  assert.match(html, /href="\/chronicles\/"/);
});
