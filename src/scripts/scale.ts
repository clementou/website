import { ingredientAmount, type Ingredient } from "../lib/quantities.ts";

const input = document.querySelector<HTMLInputElement>("#quantity");
if (input) {
	const base = Number(input.dataset.base);
	const ingredients = Array.from(
		document.querySelectorAll<HTMLElement>("[data-ingredient]"),
		(element) => ({
			element,
			ingredient: JSON.parse(element.dataset.ingredient!) as Ingredient,
		})
	);
	let lastValid = Number(input.defaultValue);
	function update(control: HTMLInputElement) {
		if (!control.validity.valid) return;
		lastValid = control.valueAsNumber;
		for (const { element, ingredient } of ingredients) {
			element.textContent = ingredientAmount(ingredient, lastValid / base);
		}
	}
	input.readOnly = false;
	update(input);
	input.addEventListener("input", () => update(input));
	input.addEventListener("blur", () => {
		if (!input.validity.valid) input.value = String(lastValid);
	});
}
