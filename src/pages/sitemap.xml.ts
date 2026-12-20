import type { APIRoute } from "astro";
import { recipes } from "../lib/recipes";

export const GET: APIRoute = ({ site }) => {
	const paths = ["/", "/fish/", "/restaurants/", "/recipes/", ...recipes.map(({ slug }) => `/recipes/${encodeURIComponent(slug)}/`)];
	const entries = paths.map((path) => `  <url><loc>${new URL(path, site)}</loc></url>`);
	return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join("\n")}
</urlset>
`, { headers: { "Content-Type": "application/xml" } });
};
