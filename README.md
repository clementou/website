# Clement Ou

Run with Bun 1.3.11. No package installation is required.

```sh
bun run dev
```

`bun run build` renders Markdown recipes and builds the static site in `dist/`.
`bun run preview` serves the production build.

## Design

A live, code-drawn blue seascape with painterly texture, Romanticist atmosphere,
and an asymmetric composition. A larger breaking wave sits beneath an opening
in the clouds. Green glazes follow its translucent face; foam forms along the
moving crests. Cormorant and Spectral provide the typography.

- `src/data/site.ts`: profile, experience, and links.
- `src/styles/global.css`: colors, typography, and responsive layout.
- `src/shaders/sea.frag.glsl`: the complete procedural painting. Clouds, wave
  shapes, pigment, and foam are calculated afresh each frame; there are no image
  textures or generated artwork.
- `src/scripts/start-sea.ts`: visibility, motion preferences, and pointer input.
- `src/scripts/sea.worker.ts`: WebGL rendering off the main thread.
- `src/components/sea.html`: an inline SVG drawing for browsers without WebGL
  or JavaScript.

The painting targets 30 fps, caps its rendering resolution at 1.1 million pixels,
and reduces resolution on slower devices. It stops when offscreen or in a hidden
browser tab. Reduced-motion preferences display a still frame. Pointer and
scroll movement subtly shift the composition. No graphics dependencies are needed.

## Recipes

Add a Markdown file in `src/recipes/` using an existing dish as a template.
The filename sets the URL and `order` controls the index. Bun parses YAML
front matter and renders Markdown. The build regenerates the sitemap.

## Hosting

Netlify serves the static build. `netlify.toml` proxies `/fish` and `/restaurants`
to their independently deployed sites; those routes need Netlify to work locally.
The homepage keeps its existing Umami events and social metadata.

## Astro fallback

The original Astro templates, config and `bun.lockb` remain available.
To reproduce that build in a separate checkout, copy `package.astro.json` to
`package.json`, run `bun install --frozen-lockfile`, then `bun run astro build`.
The default Bun build uses none of those packages.
