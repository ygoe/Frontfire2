// Custom event types are used where the type is irrelevant, so that the browser cannot trigger them.

describe("on", () => {
	test("calls the handler for each event of the type", ({ container }) => {
		let calls = [];
		F(container).on("a", event => calls.push(event.type));

		container.dispatchEvent(new Event("a"));
		container.dispatchEvent(new Event("a"));
		container.dispatchEvent(new Event("b"));

		assert.deepEqual(calls, ["a", "a"]);
	});

	test("returns this", ({ container }) => {
		let f = F(container);

		assert.equal(f.on("a", () => {}), f);
	});

	for (let types of ["a b c", ["a", "b c"]]) {
		test(`accepts multiple event types as ${JSON.stringify(types)}`, ({ container }) => {
			let calls = [];
			F(container).on(types, event => calls.push(event.type));

			F(container).trigger("a b c d");

			assert.deepEqual(calls, ["a", "b", "c"]);
		});
	}

	test("adds the handler to all selected nodes", ({ container }) => {
		let targets = [];
		let spans = F("<span></span><span></span>").appendTo(container);
		spans.on("a", event => targets.push(event.currentTarget));

		spans.trigger("a");

		assert.deepEqual(targets, spans.toArray());
	});

	test("adds the same handler only once", ({ container }) => {
		let count = 0;
		let handler = () => count++;
		F(container).on("a", handler).on("a", handler);

		F(container).trigger("a");

		assert.equal(count, 1);
	});

	test("changes a one-time handler to a permanent handler", ({ container }) => {
		let count = 0;
		let handler = () => count++;
		F(container).once("a", handler).on("a", handler);

		F(container).trigger("a");
		F(container).trigger("a");

		assert.equal(count, 2);
	});

	test("registers for the capture phase with >", ({ container }) => {
		let calls = [];
		let span = F("<span></span>").appendTo(container);
		span.on("a", () => calls.push("target"));
		F(container).on("a", () => calls.push("bubble"));
		F(container).on(">a", () => calls.push("capture"));

		span.trigger("a", { bubbles: true });

		assert.deepEqual(calls, ["capture", "target", "bubble"]);
	});

	test("calls the handler immediately with !", ({ container }) => {
		let events = [];

		F(container).on("a!.name", event => events.push(event));

		assert.equal(events.length, 1, "number of calls");
		assert.equal(events[0].type, "a", "type");
		assert.equal(events[0].target, container, "target");
		assert.equal(events[0].currentTarget, container, "currentTarget");
		assert.equal(events[0].isImmediate, true, "isImmediate");
		// Must be available
		events[0].preventDefault();
		events[0].stopPropagation();
	});

	test("also calls the handler for later events with !", ({ container }) => {
		let events = [];
		F(container).on("a!", event => events.push(event));

		F(container).trigger("a");

		assert.equal(events.length, 2, "number of calls");
		assert.ok(!events[1].isImmediate, "isImmediate is not set");
	});
});

describe("once", () => {
	test("calls the handler only for the first event", ({ container }) => {
		let count = 0;
		F(container).once("a", () => count++);

		F(container).trigger("a");
		F(container).trigger("a");

		assert.equal(count, 1);
	});

	test("removes the registration after the first event", ({ container }) => {
		F(container).once("a", () => {});

		F(container).trigger("a");

		assert.equal(F(container).hasEventListeners(), false);
	});

	test("returns this", ({ container }) => {
		let f = F(container);

		assert.equal(f.once("a", () => {}), f);
	});

	test("calls the handler once for each type and node", ({ container }) => {
		let calls = [];
		let spans = F("<span id='x'></span><span id='y'></span>").appendTo(container);
		spans.once("a b", event => calls.push(event.type + event.currentTarget.id));

		spans.trigger("a b a b");

		assert.deepEqual(calls, ["ax", "ay", "bx", "by"]);
	});

	test("adds the same handler only once", ({ container }) => {
		let count = 0;
		let handler = () => count++;
		F(container).once("a", handler).once("a", handler);

		F(container).trigger("a");

		assert.equal(count, 1);
	});

	test("changes a permanent handler to a one-time handler", ({ container }) => {
		let count = 0;
		let handler = () => count++;
		F(container).on("a", handler).once("a", handler);

		F(container).trigger("a");
		F(container).trigger("a");

		assert.equal(count, 1);
	});

	test("registers for the capture phase with >", ({ container }) => {
		let calls = [];
		let span = F("<span></span>").appendTo(container);
		span.on("a", () => calls.push("target"));
		F(container).once(">a", () => calls.push("capture"));

		span.trigger("a", { bubbles: true });
		span.trigger("a", { bubbles: true });

		assert.deepEqual(calls, ["capture", "target", "target"]);
	});
});

describe("off", () => {
	// Adds a handler for each type to the node. Returns a function that triggers an event type and
	// returns the types, including class names, of the handlers that were called.
	function addHandlers(node, types) {
		let calls = [];
		types.forEach(type => F(node).on(type, () => calls.push(type)));
		return type => {
			calls.length = 0;
			F(node).trigger(type);
			return calls.concat();
		};
	}

	test("removes a specific handler", ({ container }) => {
		let calls = [];
		let handler1 = () => calls.push(1);
		let handler2 = () => calls.push(2);
		F(container).on("a", handler1).on("a", handler2);

		F(container).off("a", handler1);

		F(container).trigger("a");
		assert.deepEqual(calls, [2]);
	});

	test("returns this", ({ container }) => {
		let f = F(container);

		assert.equal(f.off("a"), f);
	});

	test("ignores classes with a specific handler", ({ container }) => {
		let count = 0;
		let handler = () => count++;
		F(container).on("a.x", handler);

		F(container).off("a.y", handler);

		F(container).trigger("a");
		assert.equal(count, 0);
	});

	test("removes a one-time handler", ({ container }) => {
		let count = 0;
		let handler = () => count++;
		F(container).once("a", handler);

		F(container).off("a", handler);

		F(container).trigger("a");
		assert.equal(count, 0);
	});

	test("removes a specific handler that was added with the DOM method", ({ container }) => {
		let count = 0;
		let handler = () => count++;
		container.addEventListener("a", handler);
		F(container).on("a", () => {});

		F(container).off("a", handler);

		F(container).trigger("a");
		assert.equal(count, 0);
	});

	test("removes all handlers of a type", ({ container }) => {
		let trigger = addHandlers(container, ["a", "a.x", "a.y", "b"]);

		F(container).off("a");

		assert.deepEqual(trigger("a"), [], "removed type");
		assert.deepEqual(trigger("b"), ["b"], "other type");
	});

	test("keeps handlers that were added with the DOM method", ({ container }) => {
		let count = 0;
		container.addEventListener("a", () => count++);
		F(container).on("a", () => {});

		F(container).off("a");

		F(container).trigger("a");
		assert.equal(count, 1);
	});

	test("removes the handlers that have all specified classes", ({ container }) => {
		let trigger = addHandlers(container, ["a", "a.x", "a.y", "a.x.y", "a.y.x.z"]);

		F(container).off("a.x.y");

		assert.deepEqual(trigger("a"), ["a", "a.x", "a.y"]);
	});

	test("removes handlers of all types by class only", ({ container }) => {
		let trigger = addHandlers(container, ["a", "a.x", "b.x", "b.y"]);

		F(container).off(".x");

		assert.deepEqual(trigger("a"), ["a"], "type a");
		assert.deepEqual(trigger("b"), ["b.y"], "type b");
	});

	test("removes capture handlers of all types by class only", ({ container }) => {
		let trigger = addHandlers(container, [">a.x", ">b.x", ">b.y", "b.x"]);

		F(container).off(">.x");

		assert.deepEqual(trigger("a"), [], "type a");
		assert.deepEqual(trigger("b"), [">b.y", "b.x"], "type b");
	});

	test("distinguishes the capture phase", ({ container }) => {
		let trigger = addHandlers(container, [">a", "a"]);

		F(container).off(">a");

		assert.deepEqual(trigger("a"), ["a"]);
	});
});

describe("trigger", () => {
	test("dispatches native events to all selected nodes", ({ container }) => {
		let targets = [];
		let spans = F("<span></span><span></span>").appendTo(container);
		spans.forEach(n => n.addEventListener("a", event => targets.push(event.target)));

		spans.trigger("a");

		assert.deepEqual(targets, spans.toArray());
	});

	test("returns all dispatched events", ({ container }) => {
		let spans = F("<span></span><span></span>").appendTo(container);

		let events = spans.trigger("a b");

		assert.ok(events instanceof ArrayList, "returns an ArrayList");
		assert.deepEqual(events.toArray().map(e => e.type), ["a", "a", "b", "b"], "events");
		assert.ok(events.first instanceof CustomEvent, "default event class");
	});

	test("does not bubble and cannot be cancelled by default", ({ container }) => {
		let isBubbled = false;
		let span = F("<span></span>").appendTo(container);
		span.on("a", event => event.preventDefault());
		F(container).on("a", () => isBubbled = true);

		let event = span.trigger("a").first;

		assert.equal(isBubbled, false, "bubbles");
		assert.equal(event.defaultPrevented, false, "cancelable");
	});

	test("passes the options to the event", ({ container }) => {
		let isBubbled = false;
		let span = F("<span></span>").appendTo(container);
		span.on("a", event => event.preventDefault());
		F(container).on("a", () => isBubbled = true);

		let event = span.trigger("a", { bubbles: true, cancelable: true }).first;

		assert.equal(isBubbled, true, "bubbles");
		assert.equal(event.defaultPrevented, true, "cancelable");
	});

	test("sets additional event properties for the handlers", ({ container }) => {
		let reason;
		F(container).on("a", event => reason = event.closeReason);

		F(container).trigger("a", {}, { closeReason: "user" });

		assert.equal(reason, "user");
	});

	test("returns the properties that were set by the handlers", ({ container }) => {
		F(container).on("a", event => event.answer = 42);

		let event = F(container).trigger("a").first;

		assert.equal(event.answer, 42);
	});

	test("uses the specified event class", ({ container }) => {
		let event = F(container).trigger("keydown", { key: "x" }, null, KeyboardEvent).first;

		assert.ok(event instanceof KeyboardEvent, "class");
		assert.equal(event.key, "x", "options");
	});

	const classRows = [
		["a.x", ["a.x", "a.x.y"]],
		["a.y.x", ["a.x.y"]],
		["a.z", []]
	];
	for (let [type, expected] of classRows) {
		test(`only calls handlers that have all classes of ${type}`, ({ container }) => {
			let calls = [];
			["a", "a.x", "a.x.y"].forEach(type => F(container).on(type, () => calls.push(type)));
			container.addEventListener("a", () => calls.push("DOM"));

			F(container).trigger(type);

			assert.deepEqual(calls, expected);
		});
	}

	test("passes an event copy when using classes", ({ container }) => {
		let handlerEvent;
		F(container).on("a.x", event => handlerEvent = event);

		let events = F(container).trigger("a.x", {}, { value: 1 });

		assert.equal(events.length, 1, "number of events");
		assert.equal(events.first, handlerEvent, "returned event");
		assert.equal(handlerEvent.type, "a", "type");
		assert.equal(handlerEvent.target, container, "target");
		assert.equal(handlerEvent.currentTarget, container, "currentTarget");
		assert.equal(handlerEvent.value, 1, "additional property");
	});

	test("calls all one-time handlers exactly once when using classes", ({ container }) => {
		let calls = [];
		[1, 2, 3].forEach(i => F(container).once("a.x", () => calls.push(i)));

		F(container).trigger("a.x");
		F(container).trigger("a.x");

		assert.deepEqual(calls, [1, 2, 3]);
	});
});

describe("getEventListeners", () => {
	test("describes a permanent handler", ({ container }) => {
		let handler = () => {};
		F(container).on("a.x.y", handler);

		let listeners = F(container).getEventListeners();

		assert.equal(listeners.length, 1, "number of listeners");
		let [listener] = listeners;
		assert.equal(listener.node, container, "node");
		assert.equal(listener.type, "a", "type");
		assert.equal(listener.capture, false, "capture");
		assert.deepEqual(listener.classList, ["x", "y"], "classList");
		assert.equal(listener.userHandler, handler, "userHandler");
		assert.equal(listener.realHandler, handler, "realHandler");
		assert.ok(!listener.once, "once");
	});

	test("describes a one-time handler", ({ container }) => {
		let handler = () => {};
		F(container).once("b", handler);

		let [listener] = F(container).getEventListeners();

		assert.equal(listener.type, "b", "type");
		assert.equal(listener.userHandler, handler, "userHandler");
		assert.notEqual(listener.realHandler, handler, "realHandler");
		assert.equal(listener.once, true, "once");
	});

	test("ignores handlers that were added with the DOM method", ({ container }) => {
		container.addEventListener("a", () => {});

		assert.deepEqual(F(container).getEventListeners(), []);
	});

	test("includes handlers for the capture phase", ({ container }) => {
		F(container).on(">a", () => {}).on("a", () => {});

		let listeners = F(container).getEventListeners();

		assert.deepEqual(listeners.map(l => [l.type, l.capture]), [["a", true], ["a", false]]);
	});

	const filterRows = [
		["a", ["a.x", "a.x.y"]],
		[">a", [">a.x"]],
		["a.x.y", ["a.x.y"]],
		[".x", ["a.x", "a.x.y", "b.x", ">a.x"]],
		[">.x", [">a.x"]],
		["a b", ["a.x", "a.x.y", "b.x"]],
		["b.y", []]
	];
	for (let [filter, expected] of filterRows) {
		test(`filters the handlers by ${filter}`, ({ container }) => {
			F(container).on("a.x", () => {}).on("a.x.y", () => {}).on("b.x", () => {}).on(">a.x", () => {});

			let listeners = F(container).getEventListeners(filter);

			let types = listeners.map(l => (l.capture ? ">" : "") + [l.type, ...l.classList].join("."));
			assert.deepEqual(types, expected);
		});
	}
});

describe("hasEventListeners", () => {
	test("ignores handlers that were added with the DOM method", ({ container }) => {
		container.addEventListener("a", () => {});

		assert.equal(F(container).hasEventListeners(), false);
	});

	for (let [filter, expected] of [["a.x", true], ["b.x", false], ["a b", true]]) {
		test(`returns ${expected} for the filter ${filter}`, ({ container }) => {
			F(container).on("a.x", () => {}).on("b", () => {});

			assert.equal(F(container).hasEventListeners(filter), expected);
		});
	}
});

describe("Frontfire.findEventTarget", () => {
	// Creates nested elements, triggers an event on the innermost element and returns the ID of the
	// element that findEventTarget() has found for the outermost element, or its return value if it
	// is no element.
	//
	// type: (string) The event type to add the handler for.
	// selector: (string) The CSS selector to find.
	//   (function) A function that returns the node to find.
	function findTarget(container, type, selector) {
		F("<div id='outer' class='x'><div id='middle' class='x'><div id='inner' class='x y'>" +
			"</div></div></div>").appendTo(container);
		let outer = container.querySelector("#outer");
		let result;
		F(outer).on(type, event => {
			result = F.findEventTarget(
				event,
				typeof selector === "function" ? selector() : selector);
		});
		F(container.querySelector("#inner")).trigger("a", { bubbles: true });
		return result?.id ?? result;
	}

	test("finds the innermost match when bubbling", ({ container }) => {
		assert.equal(findTarget(container, "a", ".x"), "inner");
	});

	test("finds the outermost match when capturing", ({ container }) => {
		assert.equal(findTarget(container, ">a", ".x"), "middle");
	});

	test("finds a specific node", ({ container }) => {
		let id = findTarget(container, "a", () => container.querySelector("#middle"));

		assert.equal(id, "middle");
	});

	test("excludes the current target", ({ container }) => {
		assert.equal(findTarget(container, "a", "#outer"), null);
	});

	test("returns null without a match", ({ container }) => {
		assert.equal(findTarget(container, ">a", ".z"), null);
	});
});

// Creates a source and a target element in a common parent.
function createForwardingElements(container) {
	return F("<input><input>").appendTo(container).toArray();
}

describe("forwardUIEvents", () => {
	test("forwards an event with its class and data to the target", ({ container }) => {
		let [source, target] = createForwardingElements(container);
		let events = [];
		F(target).on("keydown", event => events.push(event));
		F(source).forwardUIEvents(target);

		F(source).trigger("keydown", { bubbles: true, key: "x" }, null, KeyboardEvent);

		assert.equal(events.length, 1, "number of events");
		assert.ok(events[0] instanceof KeyboardEvent, "event class");
		assert.equal(events[0].key, "x", "event data");
	});

	test("cancels the event on the target but not on the source", ({ container }) => {
		let [source, target] = createForwardingElements(container);
		let targetEvent;
		F(target).on("click", event => targetEvent = event);
		F(source).forwardUIEvents(target);

		let options = { bubbles: true, cancelable: true };
		let sourceEvent = F(source).trigger("click", options, null, MouseEvent).first;

		assert.equal(targetEvent.defaultPrevented, true, "target");
		assert.equal(sourceEvent.defaultPrevented, false, "source");
	});

	test("lets ancestors receive a click only from the source", ({ container }) => {
		let [source, target] = createForwardingElements(container);
		let targets = [];
		F(container).on("click", event => targets.push(event.target));
		F(source).forwardUIEvents(target);

		F(source).trigger("click", { bubbles: true }, null, MouseEvent);

		assert.deepEqual(targets, [source]);
	});

	test("lets ancestors receive an input event only from the target", ({ container }) => {
		let [source, target] = createForwardingElements(container);
		let targets = [];
		F(container).on("input", event => targets.push(event.target));
		F(source).forwardUIEvents(target);

		F(source).trigger("input", { bubbles: true }, null, InputEvent);

		assert.deepEqual(targets, [target]);
	});

	test("does not forward excluded types", ({ container }) => {
		let [source, target] = createForwardingElements(container);
		let types = [];
		F(target).on("click keydown keyup", event => types.push(event.type));
		F(source).forwardUIEvents(target, "keydown");

		F(source).trigger("click keydown keyup");

		assert.deepEqual(types, ["click", "keyup"]);
	});

	test("stops forwarding with undo", ({ container }) => {
		let [source, target] = createForwardingElements(container);
		let types = [];
		F(target).on("click keyup", event => types.push(event.type));
		let forwarding = F(source).forwardUIEvents(target);

		forwarding.undo();

		F(source).trigger("click keyup");
		assert.deepEqual(types, [], "events");
		assert.equal(F(source).hasEventListeners(), false, "source listeners are removed");
	});
});

describe("forwardEvent", () => {
	test("forwards the event to all targets", ({ container }) => {
		let [source, target] = createForwardingElements(container);
		let target2 = F("<input>").appendTo(container).first;
		let targets = [];
		F([target, target2]).on("a", event => targets.push(event.target));
		F(source).forwardEvent("a", target);
		F(source).forwardEvent("a", F(target2));

		F(source).trigger("a");

		assert.deepEqual(targets, [target, target2]);
	});

	test("returns this", ({ container }) => {
		let [source, target] = createForwardingElements(container);
		let f = F(source);

		assert.equal(f.forwardEvent("a", target), f);
	});
});

describe("unforwardEvent", () => {
	test("only stops forwarding to the specified target", ({ container }) => {
		let [source, target] = createForwardingElements(container);
		let target2 = F("<input>").appendTo(container).first;
		let targets = [];
		F([target, target2]).on("a", event => targets.push(event.target));
		F(source).forwardEvent("a", target).forwardEvent("a", target2);

		F(source).unforwardEvent("a", target);

		F(source).trigger("a");
		assert.deepEqual(targets, [target2]);
	});

	test("returns this", ({ container }) => {
		let [source, target] = createForwardingElements(container);
		let f = F(source);

		assert.equal(f.unforwardEvent("a", target), f);
	});
});

test("Frontfire.onReady calls the handler when the document is already loaded", async () => {
	if (document.readyState === "loading") {
		await new Promise(resolve => document.addEventListener("DOMContentLoaded", resolve));
	}
	let isCalled = false;

	F.onReady(() => isCalled = true);

	assert.ok(isCalled);
});

describe("afterTransition", () => {
	// Creates a transparent element with an opacity transition.
	function createElement(container, durationMs) {
		let element = F(`<div style="opacity: 0; transition: opacity ${durationMs}ms linear;">x</div>`)
			.appendTo(container).first;
		// Computing the style makes the following change start a transition
		getComputedStyle(element).opacity;
		return element;
	}

	test("waits for the final value", async ({ container }) => {
		let element = createElement(container, 100);
		element.style.opacity = "1";

		let opacity = await new Promise(resolve => {
			F(element).afterTransition("opacity", () => resolve(getComputedStyle(element).opacity));
		});

		assert.equal(opacity, "1");
	});

	test("calls the handler asynchronously without a transition", async ({ container }) => {
		let element = createElement(container, 0);
		let calls = [];

		await new Promise(resolve => {
			F(element).afterTransition(() => {
				calls.push("handler");
				resolve();
			});
			calls.push("returned");
		});

		assert.deepEqual(calls, ["returned", "handler"]);
	});

	test("does not call the handler after it was cancelled", async ({ container }) => {
		let element = createElement(container, 20);
		let calls = [];
		element.style.opacity = "1";

		F(element).afterTransition(() => calls.push("cancelled")).cancel();

		// The second handler waits for the same transition, so the first would have been called
		await new Promise(resolve => {
			F(element).afterTransition(() => {
				calls.push("active");
				resolve();
			});
		});
		await new Promise(resolve => setTimeout(resolve, 0));
		assert.deepEqual(calls, ["active"]);
	});
});
