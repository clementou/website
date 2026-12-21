import { readdir } from "node:fs/promises";
import { ingredientAmount, type Ingredient } from "./quantities";
import { bundle, escape as e, origin, page } from "./build";

type Recipe = {
	title: string;
	order: number;
	summary: string;
	yield?: string;
	prep: string;
	cook: string;
	ingredients: Ingredient[];
	scale?: {
		label: string;
		base: number;
		default?: number;
		step: number;
		note?: string;
	};
};

async function readRecipe(file: string) {
	const source = await Bun.file("src/recipes/" + file).text();
	const match = /^---\r?\n([\s\S]+?)\r?\n---\r?\n([\s\S]*)$/.exec(source);
	if (!match || !/^[a-z0-9-]+\.md$/.test(file))
		throw new Error("Invalid recipe: " + file);
	const recipe = Bun.YAML.parse(match[1]) as Recipe;
	if (
		!recipe.title ||
		!recipe.ingredients?.length ||
		!Number.isFinite(recipe.order)
	)
		throw new Error("Missing recipe fields: " + file);
	return {
		...recipe,
		path: "/recipes/" + file.slice(0, -3) + "/",
		method: Bun.markdown.html(match[2]),
	};
}

export async function buildRecipes() {
	const files = (await readdir("src/recipes")).filter((file) =>
		file.endsWith(".md")
	);
	const recipes = (await Promise.all(files.map(readRecipe))).sort(
		(a, b) => a.order - b.order
	);
	const script = await (await bundle("scripts/scale.ts")).text();
	const styles = await (await bundle("styles/cookbook.css")).text();
	const indexStyles = await Bun.file("src/styles/recipe-index.css").text();

	function layout(path: string, title: string, summary: string, body: string) {
		const index = path === "/recipes/";
		return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${e(summary)}">
  <link rel="canonical" href="${origin + path}">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <style>${styles}</style>
  ${
		index
			? `<style>${indexStyles}</style>`
			: `<script type="module">${script}</script>`
	}
  <title>${e(title)}</title>
</head>
<body>
  <header><div class="mast">${
		index
			? '<h1 class="brand">Clement’s recipes</h1>'
			: '<a class="brand" href="/recipes/">Clement’s recipes</a>'
	}<a class="home" href="/">Clement Ou ↗</a></div></header>
  ${body}
</body>
</html>`;
	}

	await page(
		"/recipes/",
		layout(
			"/recipes/",
			"Clement’s recipes",
			"Browse Clement Ou’s recipes, with ingredients, cooking times and step-by-step instructions for each dish.",
			`<main>${recipes
				.map(
					(r) =>
						`<section><h2><a href="${r.path}">${e(r.title)}</a></h2><p>${e(
							r.summary
						)}</p></section>`
				)
				.join("")}</main>`
		)
	);

	for (const recipe of recipes) {
		const { scale, title, path } = recipe;
		const quantity = scale?.default ?? scale?.base;
		const factor = scale && quantity ? quantity / scale.base : 1;
		const facts = scale
			? `<dt><label for="quantity">${e(scale.label)}</label></dt>
      <dd class="scale"><input id="quantity" type="number" min="${
				scale.step
			}" step="${scale.step}"
        value="${quantity}" data-base="${scale.base}" required readonly>
        ${scale.note ? `<span>${e(scale.note)}</span>` : ""}</dd>`
			: `<dt>Yield</dt><dd>${e(recipe.yield ?? "")}</dd>`;
		const ingredients = recipe.ingredients
			.map(
				(item) =>
					`<li><b data-ingredient="${e(JSON.stringify(item))}">${e(
						ingredientAmount(item, factor)
					)}</b><span>${e(item.at(-1))}</span></li>`
			)
			.join("");
		const links = recipes
			.map(
				(r) =>
					`<a href="${r.path}"${r === recipe ? ' aria-current="page"' : ""}>${e(
						r.title
					)}</a>`
			)
			.join("");
		await page(
			path,
			layout(
				path,
				title + " · Clement’s recipes",
				recipe.summary,
				`
    <div class="book">
      <nav aria-label="Recipe index"><h2>Recipe index</h2>${links}</nav>
      <main>
        <h1 class="recipe-title">${e(title)}</h1>
        <dl class="facts"><div>${facts}</div>
          <div><dt>Prep</dt><dd>${e(recipe.prep)}</dd></div>
          <div><dt>Cook</dt><dd>${e(recipe.cook)}</dd></div>
        </dl>
        <div class="recipe-body">
          <section><h2>Ingredients</h2><ul>${ingredients}</ul></section>
          <section class="method"><h2>Method</h2>${recipe.method}</section>
        </div>
      </main>
    </div>`
			)
		);
	}
	return ["/recipes/", ...recipes.map((r) => r.path)];
}
