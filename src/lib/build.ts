import { relative } from "node:path";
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

// Fingerprint browser assets so immutable caches never mix releases.
export async function asset(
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
		naming: "assets/[name]-[hash].[ext]",
		outdir: "dist",
	});
	if (!result.success || result.outputs.length !== 1)
		throw new Error(result.logs.join("\n"));
	return "/" + relative("dist", result.outputs[0].path);
}
