import { cp, mkdir, rm } from "node:fs/promises";

export const origin = "https://clementou.com";
export const escape = Bun.escapeHTML;

export async function prepare() {
	await rm("dist", { recursive: true, force: true });
	await cp("public", "dist", { recursive: true });
}

export async function page(path: string, html: string) {
	await mkdir("dist" + path, { recursive: true });
	await Bun.write("dist" + path + "index.html", html);
}

// Inline small styles and scripts to avoid blocking the page on extra requests.
export async function bundle(
	entry: string,
	define: Record<string, string> = {}
) {
	const result = await Bun.build({
		entrypoints: ["src/" + entry],
		target: "browser",
		minify: true,
		define,
		loader: { ".glsl": "text" },
		external: ["/fonts/*"],
	});
	if (!result.success || result.outputs.length !== 1)
		throw new Error(result.logs.join("\n"));
	return result.outputs[0];
}
