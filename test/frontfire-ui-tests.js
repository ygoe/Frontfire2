// Returns the number of event handlers that are registered for the window and the document.
// Plugins must remove the handlers that they have added there.
function countGlobalHandlers() {
	return F([window, document]).getEventListeners().length;
}

// Dispatches a pointer event for the primary button to an element.
function dispatchPointerEvent(element, type, pointerId, x, y) {
	element.dispatchEvent(new PointerEvent(type, {
		bubbles: true,
		cancelable: true,
		button: 0,
		pointerId,
		clientX: x,
		clientY: y
	}));
}

function delay(ms) {
	return new Promise(resolve => setTimeout(resolve, ms));
}

// Waits for an event of an element.
function waitForEvent(element, type) {
	return new Promise(resolve => F(element).once(type, resolve));
}

// This Core property is tested here because it needs the Color class
test("effectiveBackgroundColor", ({ container }) => {
	container.innerHTML = `
		<div style="background: #ff0000;">
			<div style="background: rgb(0, 0, 0, 0.5);"><span>x</span></div>
		</div>`;
	let color = F(container.querySelector("span")).effectiveBackgroundColor;
	assert.deepEqual([color.r, color.g, color.b, color.a], [128, 0, 0, 1]);
});

describe("Carousel", () => {
	test("has the height of an auto-height text field", ({ container }) => {
		container.innerHTML = `
			<div class="carousel">
				<div><textarea class="auto-height">1\n2\n3\n4\n5\n6</textarea></div>
			</div>`;
		F(container).frontfire();
		let textareaHeight = container.querySelector("textarea").getBoundingClientRect().height;
		let stageHeight = container.querySelector(".ff-carousel").getBoundingClientRect().height;
		assert.ok(textareaHeight > 100, "text field is enlarged");
		assert.ok(stageHeight >= textareaHeight, `${stageHeight} px for ${textareaHeight} px`);
	});
});

describe("Color picker", () => {
	test("returns the selected color", ({ container }) => {
		let getColor = options => {
			let picker = F("<div></div>").appendTo(container);
			picker.colorPicker(options);
			return picker.colorPicker.color;
		};
		assert.equal(getColor({ color: "#ff8000" }), "#ff8000", "HTML color");
		assert.equal(getColor({ color: "hsl(120, 100%, 50%)" }), "#00ff00", "opaque HSL color");
		assert.equal(getColor({ color: "rgb(1, 2, 3, 0.5)", withAlpha: true }), "rgb(1, 2, 3, 0.5)", "RGB color with alpha");
		assert.equal(getColor({ color: "hsl(120, 100%, 50%, 0.5)", withAlpha: true }), "hsl(120, 100%, 50%, 0.5)", "HSL color with alpha");
	});
});

describe("Draggable", () => {
	// Creates draggable elements at the top left corner of the page.
	function createElements(container, count) {
		let html = `<div style="position: absolute; left: 0; top: 0; width: 50px; height: 50px;"></div>`;
		let elements = F(html.repeat(count)).appendTo(container).toArray();
		elements.forEach(element => {
			// The browser only accepts the IDs of real pointers
			element.setPointerCapture = () => {};
			element.releasePointerCapture = () => {};
		});
		F(elements).draggable();
		return elements;
	}

	test("moves the element and removes its global event handlers", ({ container }) => {
		let [element] = createElements(container, 1);
		let handlerCount = countGlobalHandlers();
		let isEnded = false;
		F(element).on("draggableend", () => isEnded = true);
		dispatchPointerEvent(element, "pointerdown", 1, 10, 10);
		assert.ok(countGlobalHandlers() > handlerCount, "handlers are added");
		dispatchPointerEvent(element, "pointermove", 1, 60, 80);
		dispatchPointerEvent(element, "pointerup", 1, 60, 80);
		let rect = element.getBoundingClientRect();
		assert.deepEqual([rect.left, rect.top], [50, 70], "position");
		assert.ok(isEnded, "draggableend event");
		assert.equal(countGlobalHandlers(), handlerCount, "handlers are removed");
	});

	test("supports dragging multiple elements at the same time", ({ container }) => {
		let [first, second] = createElements(container, 2);
		dispatchPointerEvent(first, "pointerdown", 1, 10, 10);
		dispatchPointerEvent(second, "pointerdown", 2, 10, 10);
		dispatchPointerEvent(first, "pointermove", 1, 60, 10);
		dispatchPointerEvent(second, "pointermove", 2, 60, 10);
		dispatchPointerEvent(first, "pointerup", 1, 60, 10);
		dispatchPointerEvent(second, "pointermove", 2, 110, 10);
		dispatchPointerEvent(second, "pointerup", 2, 110, 10);
		assert.equal(first.getBoundingClientRect().left, 50, "first element");
		assert.equal(second.getBoundingClientRect().left, 100, "second element");
	});
});

describe("Dropdown", () => {
	// The event handler for clicks outside of the dropdown is added with a short delay
	const autoCloseDelayMs = 50;

	// Creates pairs of a target button and a dropdown element.
	function createElements(container, count) {
		let elements = [];
		for (let i = 0; i < count; i++) {
			let [target, dropdown] = F("<button>Target</button><div>Dropdown</div>")
				.appendTo(container);
			elements.push({ target, dropdown });
		}
		return elements;
	}

	// Closes a dropdown and removes its element, which is put back into the document.
	async function closeAndRemove(dropdown) {
		let closed = waitForEvent(dropdown, "closed");
		F(dropdown).dropdown.close();
		await closed;
		dropdown.remove();
	}

	test("closes when clicking outside, also after closing another one", async ({ container }) => {
		let [first, second] = createElements(container, 2);
		let handlerCount = countGlobalHandlers();
		F(first.dropdown).dropdown({ target: first.target });
		F(second.dropdown).dropdown({ target: second.target });
		await delay(autoCloseDelayMs);
		await closeAndRemove(first.dropdown);
		assert.equal(F(second.dropdown).dropdown.isOpen, true, "second dropdown is still open");

		let isClosing = false;
		F(second.dropdown).on("close", () => isClosing = true);
		let closed = waitForEvent(second.dropdown, "closed");
		dispatchPointerEvent(second.dropdown, "pointerdown", 1, 0, 0);
		assert.equal(isClosing, false, "click inside");
		dispatchPointerEvent(document.body, "pointerdown", 1, 0, 0);
		assert.equal(isClosing, true, "click outside");
		await closed;
		second.dropdown.remove();
		assert.equal(countGlobalHandlers(), handlerCount, "handlers are removed");
	});

	test("leaves no event handlers when closed immediately", async ({ container }) => {
		let [{ target, dropdown }] = createElements(container, 1);
		let handlerCount = countGlobalHandlers();
		F(dropdown).dropdown({ target });
		await closeAndRemove(dropdown);
		await delay(autoCloseDelayMs);
		assert.equal(countGlobalHandlers(), handlerCount);
	});

	test("removes its event handlers after trying to open it twice", async ({ container }) => {
		let [{ target, dropdown }] = createElements(container, 1);
		let handlerCount = countGlobalHandlers();
		F(dropdown).dropdown({ target });
		await delay(autoCloseDelayMs);
		F(dropdown).dropdown({ target });
		await closeAndRemove(dropdown);
		assert.equal(countGlobalHandlers(), handlerCount);
	});

	test("uses the default for undefined close options", async ({ container }) => {
		let [{ target, dropdown }] = createElements(container, 1);
		let getHandlerTypes = () => F([window, document]).getEventListeners()
			.filter(l => l.classList.some(c => c.startsWith("dropdown")))
			.map(l => l.type)
			.sort();

		let value = undefined;
		F(dropdown).dropdown({ target, autoClose: value, closeOnResize: value, closeOnHide: value });
		await delay(autoCloseDelayMs);
		assert.deepEqual(getHandlerTypes(), ["pointerdown", "resize", "visibilitychange"], "undefined");
		await closeAndRemove(dropdown);

		container.append(dropdown);
		value = false;
		F(dropdown).dropdown({ target, autoClose: value, closeOnResize: value, closeOnHide: value });
		await delay(autoCloseDelayMs);
		assert.deepEqual(getHandlerTypes(), [], "false");
		await closeAndRemove(dropdown);
	});
});

describe("Modal", () => {
	test("opens with buttons, closes and removes its event handlers", async ({ container }) => {
		let modal = F("<div>Text <div class='buttons'><button>OK</button></div></div>")
			.appendTo(container).first;
		let handlerCount = countGlobalHandlers();
		F(modal).modal();
		assert.equal(F(modal).modal.isOpen, true, "open");
		assert.ok(countGlobalHandlers() > handlerCount, "handlers are added");
		F(modal).modal.close();
		assert.equal(countGlobalHandlers(), handlerCount, "handlers are removed");
		modal.remove();
	});
});

describe("Off-canvas", () => {
	test("closes with the Escape key and removes its event handlers", async ({ container }) => {
		let panel = F("<div><button>Button</button></div>").appendTo(container).first;
		let handlerCount = countGlobalHandlers();
		let opened = waitForEvent(panel, "open");
		F(panel).offCanvas({ transitionTime: 20 });
		await opened;
		assert.equal(F(panel).offCanvas.isOpen, true, "open");

		let closed = waitForEvent(panel, "close");
		F(document).trigger("keydown", { key: "Escape" }, null, KeyboardEvent);
		await closed;
		assert.equal(F(panel).offCanvas.isOpen, false, "closed");
		assert.equal(countGlobalHandlers(), handlerCount, "handlers are removed");
		panel.remove();
	});

	test("keeps another panel closable when closing one", async ({ container }) => {
		let [first, second] = F("<div><button>1</button></div><div><button>2</button></div>")
			.appendTo(container);
		let handlerCount = countGlobalHandlers();
		for (let panel of [first, second]) {
			let opened = waitForEvent(panel, "open");
			F(panel).offCanvas({ transitionTime: 20 });
			await opened;
		}

		let closed = waitForEvent(first, "close");
		F(first).offCanvas.close();
		await closed;
		assert.equal(F(second).offCanvas.isOpen, true, "second panel is still open");

		closed = waitForEvent(second, "close");
		F(document).trigger("keydown", { key: "Escape" }, null, KeyboardEvent);
		await closed;
		assert.equal(countGlobalHandlers(), handlerCount, "handlers are removed");
		first.remove();
		second.remove();
	});

	test("does not fail without focusable elements", async ({ container }) => {
		let [button, panel] = F("<button>Outside</button><div>Text</div>").appendTo(container);
		let opened = waitForEvent(panel, "open");
		F(panel).offCanvas({ transitionTime: 20 });
		await opened;
		F(button).trigger("focusin", { bubbles: true });
		let closed = waitForEvent(panel, "close");
		F(panel).offCanvas.close();
		await closed;
		panel.remove();
	});
});
