import { resolve, sep } from "node:path";

const root = resolve("dist");
const server = Bun.serve({
	hostname: "127.0.0.1",
	port: Number(process.env.PORT || 4321),
	async fetch(request) {
		const url = new URL(request.url);
		const path = resolve(root, "." + url.pathname);
		if (path === root || path.startsWith(root + sep)) {
			if (await Bun.file(path + "/index.html").exists()) {
				if (!url.pathname.endsWith("/"))
					return Response.redirect(
						url.origin + url.pathname + "/" + url.search
					);
				return new Response(Bun.file(path + "/index.html"));
			}
			const file = Bun.file(path);
			if (await file.exists()) return new Response(file);
		}
		return new Response("Not found", { status: 404 });
	},
});
console.log(server.url.href);
