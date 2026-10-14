import fragmentSource from "../shaders/sea.frag.glsl?raw";

const vertexSource = `
attribute vec2 a_position;
void main() { gl_Position = vec4(a_position, 0., 1.); }
`;

export function initSea() {
	const canvas = document.querySelector<HTMLCanvasElement>("#sea");
	const hero = document.querySelector<HTMLElement>(".hero");
	if (!canvas || !hero) return;
	const gl = canvas.getContext("webgl", {
		alpha: false,
		antialias: false,
		depth: false,
		powerPreference: "low-power",
	});
	if (!gl) return;

	const motion = matchMedia("(prefers-reduced-motion: reduce)");
	const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
	let program: WebGLProgram | null = null;
	let buffer: WebGLBuffer | null = null;
	let uniforms: Record<string, WebGLUniformLocation | null> = {};
	let paused = motion.matches;
	let visible = false;
	let lost = false;
	let frameId = 0;
	let last = 0;
	let time = 12;
	let scroll = 0;
	let quality = 1;
	let slowFrames = 0;
	let disposed = false;

	function compile(type: number, source: string) {
		const shader = gl!.createShader(type);
		if (!shader) throw new Error("Unable to allocate sea shader");
		gl!.shaderSource(shader, source);
		gl!.compileShader(shader);
		if (!gl!.getShaderParameter(shader, gl!.COMPILE_STATUS)) {
			const message = gl!.getShaderInfoLog(shader);
			gl!.deleteShader(shader);
			throw new Error(message || "Unable to compile sea shader");
		}
		return shader;
	}

	function setup() {
		const shaders: WebGLShader[] = [];
		try {
			shaders.push(compile(gl!.VERTEX_SHADER, vertexSource));
			shaders.push(compile(gl!.FRAGMENT_SHADER, fragmentSource));
			program = gl!.createProgram();
			if (!program) throw new Error("Unable to allocate sea program");
			for (const shader of shaders) gl!.attachShader(program, shader);
			gl!.linkProgram(program);
			if (!gl!.getProgramParameter(program, gl!.LINK_STATUS)) {
				throw new Error(
					gl!.getProgramInfoLog(program) || "Unable to link sea program"
				);
			}
			gl!.useProgram(program);
			buffer = gl!.createBuffer();
			if (!buffer) throw new Error("Unable to allocate sea buffer");
			gl!.bindBuffer(gl!.ARRAY_BUFFER, buffer);
			gl!.bufferData(
				gl!.ARRAY_BUFFER,
				new Float32Array([-1, -1, 3, -1, -1, 3]),
				gl!.STATIC_DRAW
			);
			const position = gl!.getAttribLocation(program, "a_position");
			gl!.enableVertexAttribArray(position);
			gl!.vertexAttribPointer(position, 2, gl!.FLOAT, false, 0, 0);
			uniforms = Object.fromEntries(
				["u_resolution", "u_pointer", "u_time", "u_scroll"].map((name) => [
					name,
					gl!.getUniformLocation(program!, name),
				])
			);
			resize();
			canvas!.dataset.ready = "true";
			return true;
		} catch (error) {
			console.warn("The sea is using its still painting.", error);
			gl!.deleteBuffer(buffer);
			gl!.deleteProgram(program);
			buffer = null;
			program = null;
			canvas!.dataset.ready = "false";
			return false;
		} finally {
			for (const shader of shaders) gl!.deleteShader(shader);
		}
	}

	function draw() {
		if (!program || lost || disposed) return;
		gl!.uniform2f(uniforms.u_resolution, canvas!.width, canvas!.height);
		gl!.uniform2f(uniforms.u_pointer, pointer.x, pointer.y);
		gl!.uniform1f(uniforms.u_time, time);
		gl!.uniform1f(uniforms.u_scroll, scroll);
		gl!.drawArrays(gl!.TRIANGLES, 0, 3);
	}

	function resize() {
		if (lost || disposed) return;
		const { width, height } = hero!.getBoundingClientRect();
		// Soft paint needs fewer pixels than text. Bound GPU work on large screens.
		const scale =
			Math.min(
				devicePixelRatio || 1,
				1.5,
				Math.sqrt(1_100_000 / (width * height))
			) * quality;
		canvas!.width = Math.max(1, Math.round(width * scale));
		canvas!.height = Math.max(1, Math.round(height * scale));
		gl!.viewport(0, 0, canvas!.width, canvas!.height);
		draw();
	}

	function stop() {
		cancelAnimationFrame(frameId);
		frameId = 0;
		last = 0;
	}
	function frame(now: number) {
		frameId = requestAnimationFrame(frame);
		if (!last) last = now;
		const elapsed = now - last;
		if (elapsed < 1000 / 30) return;
		last = now;
		time += Math.min(elapsed, 100) / 1000;
		pointer.x += (pointer.targetX - pointer.x) * 0.045;
		pointer.y += (pointer.targetY - pointer.y) * 0.045;
		if (elapsed > 55) slowFrames++;
		else slowFrames = Math.max(0, slowFrames - 1);
		if (slowFrames > 35 && quality > 0.55) {
			quality *= 0.8;
			slowFrames = 0;
			resize();
		}
		draw();
	}
	function sync() {
		const animate =
			!paused && visible && !document.hidden && !lost && !!program && !disposed;
		if (animate && !frameId) frameId = requestAnimationFrame(frame);
		else if (!animate) stop();
	}
	function onMotion() {
		paused = motion.matches;
		pointer.x = pointer.y = pointer.targetX = pointer.targetY = 0;
		scroll = 0;
		draw();
		sync();
	}
	function onPointer(event: PointerEvent) {
		if (paused || event.pointerType !== "mouse") return;
		const bounds = hero!.getBoundingClientRect();
		pointer.targetX = (event.clientX - bounds.left) / bounds.width - 0.5;
		pointer.targetY = (event.clientY - bounds.top) / bounds.height - 0.5;
	}
	function onLeave() {
		pointer.targetX = pointer.targetY = 0;
	}
	function onScroll() {
		if (!paused && visible)
			scroll = Math.min(
				1,
				Math.max(0, -hero!.getBoundingClientRect().top / hero!.offsetHeight)
			);
	}
	function onLost(event: Event) {
		event.preventDefault();
		lost = true;
		canvas!.dataset.ready = "false";
		sync();
	}
	function onRestored() {
		lost = false;
		setup();
		sync();
	}

	if (!setup()) return;
	sync();
	const intersection = new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		sync();
	});
	intersection.observe(hero);
	const observer = new ResizeObserver(resize);
	observer.observe(hero);
	motion.addEventListener("change", onMotion);
	document.addEventListener("visibilitychange", sync);
	hero.addEventListener("pointermove", onPointer, { passive: true });
	hero.addEventListener("pointerleave", onLeave);
	window.addEventListener("scroll", onScroll, { passive: true });
	canvas.addEventListener("webglcontextlost", onLost);
	canvas.addEventListener("webglcontextrestored", onRestored);

	function dispose() {
		disposed = true;
		document.removeEventListener("astro:before-swap", dispose);
		stop();
		intersection.disconnect();
		observer.disconnect();
		motion.removeEventListener("change", onMotion);
		document.removeEventListener("visibilitychange", sync);
		hero!.removeEventListener("pointermove", onPointer);
		hero!.removeEventListener("pointerleave", onLeave);
		window.removeEventListener("scroll", onScroll);
		canvas!.removeEventListener("webglcontextlost", onLost);
		canvas!.removeEventListener("webglcontextrestored", onRestored);
		gl!.deleteBuffer(buffer);
		gl!.deleteProgram(program);
	}
	document.addEventListener("astro:before-swap", dispose, { once: true });
	if (import.meta.hot) import.meta.hot.dispose(dispose);
}
