// Tests of a sequence of user actions check the state after each step. The steps are separated by
// blank lines.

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
test("effectiveBackgroundColor blends all transparent backgrounds", ({ container }) => {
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
	const colorRows = [
		["#ff8000", "#ff8000"],
		["hsl(120, 100%, 50%)", "#00ff00"],
		["rgb(1, 2, 3, 0.5)", "rgb(1, 2, 3, 0.5)"],
		["hsl(120, 100%, 50%, 0.5)", "hsl(120, 100%, 50%, 0.5)"]
	];
	for (let [color, expected] of colorRows) {
		test(`returns ${expected} for the initial color ${color}`, ({ container }) => {
			F(container).colorPicker({ color, withAlpha: true });

			assert.equal(F(container).colorPicker.color, expected);
		});
	}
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

	test("moves the element with the pointer", ({ container }) => {
		let [element] = createElements(container, 1);
		let isEnded = false;
		F(element).on("draggableend", () => isEnded = true);

		dispatchPointerEvent(element, "pointerdown", 1, 10, 10);
		dispatchPointerEvent(element, "pointermove", 1, 60, 80);
		dispatchPointerEvent(element, "pointerup", 1, 60, 80);

		let rect = element.getBoundingClientRect();
		assert.deepEqual([rect.left, rect.top], [50, 70], "position");
		assert.ok(isEnded, "draggableend event");
	});

	test("only has global event handlers while dragging", ({ container }) => {
		let [element] = createElements(container, 1);
		let handlerCount = countGlobalHandlers();

		dispatchPointerEvent(element, "pointerdown", 1, 10, 10);
		assert.ok(countGlobalHandlers() > handlerCount, "while dragging");

		dispatchPointerEvent(element, "pointerup", 1, 10, 10);
		assert.equal(countGlobalHandlers(), handlerCount, "after dragging");
	});

	test("continues dragging an element when dragging another one ends", ({ container }) => {
		let [first, second] = createElements(container, 2);
		dispatchPointerEvent(first, "pointerdown", 1, 10, 10);
		dispatchPointerEvent(second, "pointerdown", 2, 10, 10);
		dispatchPointerEvent(first, "pointermove", 1, 60, 10);
		dispatchPointerEvent(second, "pointermove", 2, 60, 10);

		dispatchPointerEvent(first, "pointerup", 1, 60, 10);
		dispatchPointerEvent(second, "pointermove", 2, 110, 10);

		assert.equal(first.getBoundingClientRect().left, 50, "first element");
		assert.equal(second.getBoundingClientRect().left, 100, "second element");
		dispatchPointerEvent(second, "pointerup", 2, 110, 10);
	});
});

describe("Dropdown", () => {
	// The event handler for clicks outside of the dropdown is added with a short delay
	const autoCloseDelayMs = 50;

	// Creates a target button and a dropdown element.
	function createElements(container) {
		let [target, dropdown] = F("<button>Target</button><div>Dropdown</div>").appendTo(container);
		return { target, dropdown };
	}

	// Closes a dropdown if it is open and removes its element, which is put back into the document.
	async function closeAndRemove(dropdown) {
		if (F(dropdown).dropdown.isOpen) {
			let closed = waitForEvent(dropdown, "closed");
			F(dropdown).dropdown.close();
			await closed;
		}
		dropdown.remove();
	}

	for (let isInside of [true, false]) {
		let title = isInside ? "stays open when clicking inside" : "closes when clicking outside";
		test(title, async ({ container }) => {
			let { target, dropdown } = createElements(container);
			let isClosed = false;
			F(dropdown).on("close", () => isClosed = true);
			F(dropdown).dropdown({ target });
			await delay(autoCloseDelayMs);

			dispatchPointerEvent(isInside ? dropdown : document.body, "pointerdown", 1, 0, 0);

			assert.equal(isClosed, !isInside);
			await closeAndRemove(dropdown);
		});
	}

	test("still closes when clicking outside after closing another one", async ({ container }) => {
		let first = createElements(container);
		let second = createElements(container);
		F(first.dropdown).dropdown({ target: first.target });
		F(second.dropdown).dropdown({ target: second.target });
		await delay(autoCloseDelayMs);
		let isClosed = false;
		F(second.dropdown).on("close", () => isClosed = true);

		await closeAndRemove(first.dropdown);
		assert.equal(isClosed, false, "after closing the first dropdown");

		dispatchPointerEvent(document.body, "pointerdown", 1, 0, 0);
		assert.equal(isClosed, true, "after clicking outside");

		await closeAndRemove(second.dropdown);
	});

	test("removes its global event handlers when closing", async ({ container }) => {
		let { target, dropdown } = createElements(container);
		let handlerCount = countGlobalHandlers();
		F(dropdown).dropdown({ target });
		await delay(autoCloseDelayMs);

		await closeAndRemove(dropdown);

		assert.equal(countGlobalHandlers(), handlerCount);
	});

	test("leaves no event handlers when closed immediately", async ({ container }) => {
		let { target, dropdown } = createElements(container);
		let handlerCount = countGlobalHandlers();
		F(dropdown).dropdown({ target });

		await closeAndRemove(dropdown);

		await delay(autoCloseDelayMs);
		assert.equal(countGlobalHandlers(), handlerCount);
	});

	test("removes its event handlers after trying to open it twice", async ({ container }) => {
		let { target, dropdown } = createElements(container);
		let handlerCount = countGlobalHandlers();
		F(dropdown).dropdown({ target });
		await delay(autoCloseDelayMs);
		F(dropdown).dropdown({ target });

		await closeAndRemove(dropdown);

		assert.equal(countGlobalHandlers(), handlerCount);
	});

	const closeOptionRows = [
		[undefined, ["pointerdown", "resize", "visibilitychange"]],
		[false, []]
	];
	for (let [value, expected] of closeOptionRows) {
		test(`has ${expected.length} close handlers with the options set to ${value}`, async ({ container }) => {
			let { target, dropdown } = createElements(container);
			let options = { target, autoClose: value, closeOnResize: value, closeOnHide: value };

			F(dropdown).dropdown(options);

			await delay(autoCloseDelayMs);
			let types = F([window, document]).getEventListeners()
				.filter(l => l.classList.some(c => c.startsWith("dropdown")))
				.map(l => l.type)
				.sort();
			assert.deepEqual(types, expected);
			await closeAndRemove(dropdown);
		});
	}
});

describe("Modal", () => {
	// Creates a modal element with a button.
	function createModal(container) {
		return F("<div>Text <div class='buttons'><button>OK</button></div></div>")
			.appendTo(container).first;
	}

	test("opens and closes with a button in it", ({ container }) => {
		let modal = createModal(container);

		F(modal).modal();
		assert.equal(F(modal).modal.isOpen, true, "after opening");

		F(modal).modal.close();
		assert.equal(F(modal).modal.isOpen, false, "after closing");

		modal.remove();
	});

	test("only has global event handlers while it is open", ({ container }) => {
		let modal = createModal(container);
		let handlerCount = countGlobalHandlers();

		F(modal).modal();
		assert.ok(countGlobalHandlers() > handlerCount, "after opening");

		F(modal).modal.close();
		assert.equal(countGlobalHandlers(), handlerCount, "after closing");

		modal.remove();
	});
});

describe("Off-canvas", () => {
	// Creates a panel with the HTML content, opens it and waits until it is open.
	async function openPanel(container, html) {
		let panel = F(`<div>${html}</div>`).appendTo(container).first;
		let opened = waitForEvent(panel, "open");
		F(panel).offCanvas({ transitionTime: 20 });
		await opened;
		return panel;
	}

	// Closes a panel and waits until it is closed.
	async function closePanel(panel) {
		let closed = waitForEvent(panel, "close");
		F(panel).offCanvas.close();
		await closed;
	}

	function pressEscape() {
		F(document).trigger("keydown", { key: "Escape" }, null, KeyboardEvent);
	}

	test("closes with the Escape key", async ({ container }) => {
		let panel = await openPanel(container, "<button>Button</button>");
		let closed = waitForEvent(panel, "close");

		pressEscape();

		await closed;
		assert.equal(F(panel).offCanvas.isOpen, false);
		panel.remove();
	});

	test("removes its global event handlers when closing", async ({ container }) => {
		let handlerCount = countGlobalHandlers();
		let panel = await openPanel(container, "<button>Button</button>");

		await closePanel(panel);

		assert.equal(countGlobalHandlers(), handlerCount);
		panel.remove();
	});

	test("still closes with the Escape key after closing another one", async ({ container }) => {
		let first = await openPanel(container, "<button>1</button>");
		let second = await openPanel(container, "<button>2</button>");

		await closePanel(first);
		assert.equal(F(second).offCanvas.isOpen, true, "after closing the first panel");

		let closed = waitForEvent(second, "close");
		pressEscape();
		await closed;
		assert.equal(F(second).offCanvas.isOpen, false, "after pressing Escape");

		first.remove();
		second.remove();
	});

	test("keeps open without focusable elements when the focus moves outside", async ({ container }) => {
		let button = F("<button>Outside</button>").appendTo(container);
		let panel = await openPanel(container, "Text");

		// An error in the event handler lets the test fail
		button.trigger("focusin", { bubbles: true });

		assert.equal(F(panel).offCanvas.isOpen, true);
		await closePanel(panel);
		panel.remove();
	});
});
