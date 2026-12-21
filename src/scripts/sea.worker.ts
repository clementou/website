import type { SeaMessage } from "./start-sea";
import fragmentSource from "../shaders/sea.frag.glsl";

const vertexSource = `
attribute vec2 a_position;
void main() { gl_Position = vec4(a_position, 0., 1.); }
`;

self.onmessage = ({ data }: MessageEvent<SeaMessage>) => {
	if (data.type === "init") start(data.canvas);
};

function start(canvas: OffscreenCanvas) {
	const gl = canvas.getContext("webgl", {
		alpha: false,
		antialias: false,
		depth: false,
		powerPreference: "low-power",
	});
	if (!gl) return;

	let width = 0,
		height = 0;
	const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
	let program: WebGLProgram | null = null;
	let buffer: WebGLBuffer | null = null;
	let uniforms: Record<string, WebGLUniformLocation | null> = {};

	let visible = false;
	let lost = false;
	let frameId = 0;
	let last = 0;
	let time = 12;
	let scroll = 0;
	let quality = 1;
	let slowFrames = 0;

	function compile(type: number, source: string) {
		const shader = gl!.createShader(type);
		if (!shader) throw new Error("Unable to allocate sea shader");
		gl!.shaderSource(shader, source);
		gl!.compileShader(shader);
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
			return true;
		} catch (error) {
			console.warn("The sea is using its still painting.", error);
			gl!.deleteBuffer(buffer);
			gl!.deleteProgram(program);
			buffer = null;
			program = null;
			self.postMessage(false);
			return false;
		} finally {
			for (const shader of shaders) gl!.deleteShader(shader);
		}
	}

	function draw() {
		if (!program || lost) return;
		gl!.uniform2f(uniforms.u_resolution, canvas.width, canvas.height);
		gl!.uniform2f(uniforms.u_pointer, pointer.x, pointer.y);
		gl!.uniform1f(uniforms.u_time, time);
		gl!.uniform1f(uniforms.u_scroll, scroll);
		gl!.drawArrays(gl!.TRIANGLES, 0, 3);
	}

	function resize() {
		if (lost || !program || !width || !height) return;

		// Soft paint needs fewer pixels than text. Bound GPU work on large screens.
		const scale =
			Math.min(1, Math.sqrt(1_100_000 / (width * height))) * quality;
		canvas.width = Math.max(1, Math.round(width * scale));
		canvas.height = Math.max(1, Math.round(height * scale));
		gl!.viewport(0, 0, canvas.width, canvas.height);
		draw();
		self.postMessage(true);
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
			return;
		}
		draw();
	}
	function sync() {
		const animate = visible && !lost && !!program;
		if (animate && !frameId) frameId = requestAnimationFrame(frame);
		else if (!animate) stop();
	}

	canvas.addEventListener("webglcontextlost", (event) => {
		event.preventDefault();
		lost = true;
		self.postMessage(false);
		sync();
	});
	canvas.addEventListener("webglcontextrestored", () => {
		lost = false;
		setup();
		sync();
	});

	if (!setup()) return;
	self.onmessage = ({ data }: MessageEvent<SeaMessage>) => {
		switch (data.type) {
			case "size":
				width = data.width;
				height = data.height;
				resize();
				break;
			case "visible":
				visible = data.value;
				sync();
				break;
			case "pointer":
				pointer.targetX = data.x;
				pointer.targetY = data.y;
				break;
			case "scroll":
				scroll = data.value;
				break;
		}
	};
}
