import { experience, links, site } from "../data/site";
import { bundle, escape as e, origin, page } from "./build";

function experienceRow(xp: (typeof experience)[number]) {
	const org = xp.href
		? `<a href="${e(xp.href)}" target="_blank" rel="noopener">${e(xp.org)}</a>`
		: e(xp.org);
	const projects = xp.more
		?.map((m) => {
			const title = m.href
				? `<a class="t" href="${e(
						m.href
				  )}" target="_blank" rel="noopener" data-umami-event="${e(
						m.event
				  )}">${e(m.title)}</a>`
				: `<span class="t">${e(m.title)}</span>`;
			return `<li>${title}<p>${e(m.note)}</p></li>`;
		})
		.join("");
	return `<li class="xp-row">
    <span class="xp-org">${org}<span class="xp-role">${e(xp.role)}</span></span>
    ${xp.note ? `<span class="xp-note">${e(xp.note)}</span>` : ""}
    ${
			projects
				? `<div class="xp-note"><details class="xp-more">
      <summary>Selected school work<span class="chev" aria-hidden="true">›</span></summary>
      <ul class="xp-more-list">${projects}</ul>
    </details></div>`
				: ""
		}
  </li>`;
}

export async function buildHome() {
	const styles = await (await bundle("styles/home.css")).text();
	const worker = await bundle("scripts/sea.worker.ts");
	const workerPath = "/assets/sea.worker-" + worker.hash + ".js";
	await Bun.write("dist" + workerPath, worker);
	const script = await bundle("scripts/start-sea.ts", {
		SEA_WORKER_URL: JSON.stringify(workerPath),
	});
	const sea = await Bun.file("src/components/sea.html").text();
	const contacts = links
		.map(
			(link) =>
				`<a href="${e(link.href)}" data-umami-event="${e(link.event)}"${
					link.href.startsWith("http") ? ' target="_blank" rel="noopener"' : ""
				}>${e(link.label)}</a>`
		)
		.join("");
	await page(
		"/",
		`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="preload" href="/fonts/cormorant-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
  <style>${styles}</style>
  <title>${e(site.title)}</title>
  <meta name="description" content="${e(site.description)}">
  <link rel="canonical" href="${origin}/">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <meta name="theme-color" content="#081625">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${origin}/">
  <meta property="og:title" content="${e(site.title)}">
  <meta property="og:description" content="${e(site.description)}">
  <meta property="og:image" content="${origin}/og.png">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${e(site.title)}">
  <meta name="twitter:description" content="${e(site.description)}">
  <meta name="twitter:image" content="${origin}/og.png">
  <script type="module">${await script.text()}</script>
  <script defer fetchpriority="low" src="https://cloud.umami.is/script.js" data-website-id="67537075-58dc-4bbd-9432-5583e2152b0e"></script>
</head>
<body>
  <a class="skip-link" href="#experience">Skip to experience</a>
  <main>
    <section class="hero" aria-labelledby="hero-name">
      ${sea}
      <div class="hero-inner">
        <div class="name-row rise" style="--d: 0.15s"><h1 class="hero-name" id="hero-name">${e(
					site.name
				)}</h1></div>
        <p class="hero-pron rise" style="--d: 0.3s">${e(
					site.pronunciation
				)}<span class="sep">·</span>${e(
			site.chineseName
		)}<span class="sep">·</span>${e(site.pronouns)}</p>
        <div class="hero-role rise" style="--d: 0.5s"><p class="role-main">Agent Engineer at <a href="https://sierra.ai" target="_blank" rel="noopener">Sierra</a>.</p></div>
      </div>
      <div class="hero-bottom wrap"><a class="explore-link" href="#experience">Experience <span aria-hidden="true">↓</span></a></div>
    </section>
    <section class="section wrap" id="experience" aria-labelledby="experience-title">
      <h2 id="experience-title">Experience</h2>
      <ul class="xp-list">${experience.map(experienceRow).join("")}</ul>
    </section>
    <footer class="site-footer wrap">
      <div class="footer-main">
        <nav class="footer-links" aria-label="Contact links">${contacts}</nav>
        <nav class="footer-projects" aria-label="Personal projects">
          <span class="footer-projects-label">On the side</span>
          <a href="/fish/" data-umami-event="project-click-fish">Fish</a><span aria-hidden="true">·</span>
          <a href="/restaurants/" data-umami-event="project-click-restaurants">Restaurants</a><span aria-hidden="true">·</span>
          <a href="/recipes/" data-umami-event="project-click-recipes">Recipes</a>
        </nav>
      </div>
      <p class="footer-close">${e(
				site.location
			)} · ${new Date().getFullYear()}</p>
    </footer>
  </main>
</body>
</html>`
	);
}
