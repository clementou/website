import { origin, prepare } from "./src/lib/build";
import { buildHome } from "./src/lib/home";
import { buildRecipes } from "./src/lib/render-recipes";

await prepare();
await buildHome();
const paths = ["/", "/fish/", "/restaurants/", ...(await buildRecipes())];
await Bun.write(
	"dist/sitemap.xml",
	`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((path) => `  <url><loc>${origin + path}</loc></url>`).join("\n")}
</urlset>
`
);
if (process.argv.includes("--serve")) await import("./preview");
