declare const SEA_WORKER_URL: string;
export type SeaMessage =
	| { type: "init"; canvas: OffscreenCanvas }
	| { type: "size"; width: number; height: number }
	| { type: "visible"; value: boolean }
	| { type: "pointer"; x: number; y: number }
	| { type: "scroll"; value: number };

function initSea() {
	const canvas = document.querySelector<HTMLCanvasElement>("#sea");
	const hero = document.querySelector<HTMLElement>(".hero");
	if (!canvas?.transferControlToOffscreen || !hero || !window.Worker) return;

	// Keep the inline painting until the worker has drawn the first frame.
	const motion = matchMedia("(prefers-reduced-motion: reduce)");
	let worker: Worker | undefined;
	let visible = false;
	const send = (message: SeaMessage) => worker?.postMessage(message);
	const resize = () => {
		const scale = Math.min(devicePixelRatio || 1, 1.5);
		send({
			type: "size",
			width: hero.clientWidth * scale,
			height: hero.clientHeight * scale,
		});
	};
	const sync = () => {
		const active = visible && !document.hidden && !motion.matches;
		if (visible && !document.hidden && !worker) {
			worker = new Worker(SEA_WORKER_URL, {
				type: "module",
			});
			worker.onmessage = ({ data }) => {
				canvas.dataset.ready = String(data);
			};
			worker.onerror = () => {
				canvas.dataset.ready = "false";
			};
			const surface = canvas.transferControlToOffscreen();
			worker.postMessage({ type: "init", canvas: surface }, [surface]);
			resize();
		}
		send({ type: "visible", value: active });
	};
	const intersection = new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		sync();
	});
	intersection.observe(hero);
	const observer = new ResizeObserver(resize);
	observer.observe(hero);
	const options = { passive: true };
	motion.addEventListener("change", sync, options);
	document.addEventListener("visibilitychange", sync, options);
	hero.addEventListener(
		"pointermove",
		(event) => {
			if (!visible || motion.matches || event.pointerType !== "mouse") return;
			const rect = hero.getBoundingClientRect();
			send({
				type: "pointer",
				x: (event.clientX - rect.left) / rect.width - 0.5,
				y: (event.clientY - rect.top) / rect.height - 0.5,
			});
		},
		options
	);
	hero.addEventListener(
		"pointerleave",
		() => send({ type: "pointer", x: 0, y: 0 }),
		options
	);
	window.addEventListener(
		"scroll",
		() => {
			if (!visible || motion.matches) return;
			const rect = hero.getBoundingClientRect();
			send({
				type: "scroll",
				value: Math.min(1, Math.max(0, -rect.top / rect.height)),
			});
		},
		options
	);
}

initSea();
