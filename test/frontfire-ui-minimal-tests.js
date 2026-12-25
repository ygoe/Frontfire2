// The plugins are the same as in the Complete bundle and are tested there. These tests only check
// that the Minimal bundle contains the right plugins and works without the others.

test("registers all plugins of the minimal profile", () => {
	let names = [
		"autoHeight", "autoSelect", "closableMessage", "confirm", "darkThemeToggle", "draggable",
		"dropdown", "formRowColumnWidths", "imageOverlayText", "menu", "modal", "offCanvas",
		"overflowButtons", "overflowColumns", "repeatButton", "resizable", "selectable", "sortable",
		"spinner", "styleCheckbox", "submitLock", "templateRows", "threeState", "toggleButton"
	];
	assert.deepEqual(names.filter(name => !(name in Frontfire.prototype)), [], "missing plugins");
});

test("does not contain plugins of the complete profile", () => {
	let names = [
		"accordion", "carousel", "colorPicker", "gallery", "progressbar", "slider", "tabs",
		"timePicker", "toggleSwitch", "tree", "wheelScrolling"
	];
	assert.deepEqual(names.filter(name => name in Frontfire.prototype), [], "additional plugins");
});

test("activates its plugins", ({ container }) => {
	container.innerHTML = `
		<input type="checkbox">
		<input type="number">
		<select><option>1</option><option>2</option></select>
		<textarea class="auto-height"></textarea>
		<div class="sortable"><div>1</div><div>2</div></div>`;
	F(container).frontfire();
	["styled checkbox", "spinner", "select", "text field", "sortable"].forEach((name, i) => {
		let selector = [
			"input.ff-checkbox",
			".ff-input-wrapper input[type=number]",
			"select.ff-selectable",
			".ff-textarea-wrapper textarea",
			".ff-sortable"
		][i];
		assert.ok(container.querySelector(selector), name);
	});
});

test("opens and closes a modal", ({ container }) => {
	let modal = F("<div><button>OK</button></div>").appendTo(container).first;
	F(modal).modal();
	assert.equal(F(modal).modal.isOpen, true);
	F(modal).modal.close();
	modal.remove();
});
