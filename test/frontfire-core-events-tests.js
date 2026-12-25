// Custom event types are used where the type is irrelevant, so that the browser cannot trigger them.

describe("on", () => {
	test("calls the handler for each event", ({ container }) => {
		let calls = [];
		let f = F(container);
		assert.equal(f.on("a", event => calls.push(event.type)), f, "returns this");
		container.dispatchEvent(new Event("a"));
		container.dispatchEvent(new Event("a"));
		container.dispatchEvent(new Event("b"));
		assert.deepEqual(calls, ["a", "a"]);
	});

	test("accepts multiple event types", ({ container }) => {
		let calls = [];
		F(container).on("a b", event => calls.push("string " + event.type));
		F(container).on(["a", "b c"], event => calls.push("array " + event.type));
		F(container).trigger("a b c");
		assert.deepEqual(calls, ["string a", "array a", "string b", "array b", "array c"]);
	});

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
		F(container).on("a", handler).on("a", handler).trigger("a");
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
		assert.equal(events.length, 1, "immediate call");
		assert.equal(events[0].type, "a", "type");
		assert.equal(events[0].target, container, "target");
		assert.equal(events[0].currentTarget, container, "currentTarget");
		assert.equal(events[0].isImmediate, true, "isImmediate");
		events[0].preventDefault();
		events[0].stopPropagation();

		F(container).trigger("a");
		assert.equal(events.length, 2, "call by event");
		assert.ok(!events[1].isImmediate, "isImmediate is not set by event");
	});
});

describe("once", () => {
	test("calls the handler only once", ({ container }) => {
		let count = 0;
		let f = F(container);
		assert.equal(f.once("a", () => count++), f, "returns this");
		f.trigger("a");
		f.trigger("a");
		assert.equal(count, 1);
		assert.equal(f.hasEventListeners(), false, "registration is removed");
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
		F(container).once("a", handler).once("a", handler).trigger("a");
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
		let f = F(container).on("a", handler1).on("a", handler2);
		assert.equal(f.off("a", handler1), f, "returns this");
		f.trigger("a");
		assert.deepEqual(calls, [2]);
	});

	test("ignores classes with a specific handler", ({ container }) => {
		let count = 0;
		let handler = () => count++;
		F(container).on("a.x", handler).off("a.y", handler).trigger("a");
		assert.equal(count, 0);
	});

	test("removes a one-time handler", ({ container }) => {
		let count = 0;
		let handler = () => count++;
		F(container).once("a", handler).off("a", handler).trigger("a");
		assert.equal(count, 0);
	});

	test("removes a specific handler that was added with the DOM method", ({ container }) => {
		let count = 0;
		let handler = () => count++;
		container.addEventListener("a", handler);
		F(container).on("a", () => {}).off("a", handler).trigger("a");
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
		F(container).on("a", () => {}).off("a").trigger("a");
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
		let events = spans.trigger("a b");
		assert.deepEqual(targets, spans.toArray());
		assert.ok(events instanceof ArrayList, "returns an ArrayList");
		assert.deepEqual(events.select(e => e.type).toArray(), ["a", "a", "b", "b"], "events");
		assert.ok(events.first instanceof CustomEvent, "default event class");
	});

	test("passes the options to the event", ({ container }) => {
		let bubbled = [];
		let span = F("<span></span>").appendTo(container);
		F(container).on("a b", event => {
			bubbled.push(event.type);
			event.preventDefault();
		});
		assert.equal(span.trigger("a").first.defaultPrevented, false, "without options");
		let event = span.trigger("b", { bubbles: true, cancelable: true }).first;
		assert.equal(event.defaultPrevented, true, "cancelable");
		assert.deepEqual(bubbled, ["b"], "bubbles");
	});

	test("sets additional event properties", ({ container }) => {
		let reason;
		F(container).on("a", event => {
			reason = event.closeReason;
			event.answer = 42;
		});
		let event = F(container).trigger("a", {}, { closeReason: "user" }).first;
		assert.equal(reason, "user", "in the handler");
		assert.equal(event.answer, 42, "set by the handler");
	});

	test("uses the specified event class", ({ container }) => {
		let event = F(container).trigger("keydown", { key: "x" }, null, KeyboardEvent).first;
		assert.ok(event instanceof KeyboardEvent, "class");
		assert.equal(event.key, "x", "options");
	});

	test("only calls handlers that have all specified classes", ({ container }) => {
		let calls = [];
		["a", "a.x", "a.x.y"].forEach(type => F(container).on(type, () => calls.push(type)));
		container.addEventListener("a", () => calls.push("DOM"));
		F(container).trigger("a.x");
		assert.deepEqual(calls, ["a.x", "a.x.y"], "one class");
		calls.length = 0;
		F(container).trigger("a.y.x");
		assert.deepEqual(calls, ["a.x.y"], "two classes");
	});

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

	test("calls all one-time handlers when using classes", ({ container }) => {
		let calls = [];
		[1, 2, 3].forEach(i => F(container).once("a.x", () => calls.push(i)));
		F(container).trigger("a.x");
		assert.deepEqual(calls, [1, 2, 3], "first event");
		F(container).trigger("a.x");
		assert.deepEqual(calls, [1, 2, 3], "second event");
	});
});

describe("getEventListeners and hasEventListeners", () => {
	test("describe the registered listeners", ({ container }) => {
		let handler1 = () => {};
		let handler2 = () => {};
		F(container).on("a.x.y", handler1).once("b", handler2);
		let [first, second, ...others] = F(container).getEventListeners();
		assert.equal(others.length, 0, "number of listeners");

		assert.equal(first.node, container, "node");
		assert.equal(first.type, "a", "type");
		assert.equal(first.capture, false, "capture");
		assert.deepEqual(first.classList, ["x", "y"], "classList");
		assert.equal(first.userHandler, handler1, "userHandler");
		assert.equal(first.realHandler, handler1, "realHandler");
		assert.ok(!first.once, "once");

		assert.equal(second.type, "b", "type of one-time handler");
		assert.equal(second.userHandler, handler2, "userHandler of one-time handler");
		assert.notEqual(second.realHandler, handler2, "realHandler of one-time handler");
		assert.equal(second.once, true, "once of one-time handler");
	});

	test("return nothing without listeners", ({ container }) => {
		container.addEventListener("a", () => {});
		assert.deepEqual(F(container).getEventListeners(), [], "getEventListeners");
		assert.equal(F(container).hasEventListeners(), false, "hasEventListeners");
	});

	test("include the capture phase", ({ container }) => {
		F(container).on(">a", () => {}).on("a", () => {});
		let listeners = F(container).getEventListeners();
		assert.deepEqual(listeners.map(l => [l.type, l.capture]), [["a", true], ["a", false]]);
		assert.equal(F(container).getEventListeners(">a").length, 1, "filter");
	});

	test("filter by type and classes", ({ container }) => {
		F(container).on("a.x", () => {}).on("a.x.y", () => {}).on("b.x", () => {});
		let count = types => F(container).getEventListeners(types).length;
		assert.equal(count("a"), 2, "type");
		assert.equal(count("a.x.y"), 1, "type and classes");
		assert.equal(count(".x"), 3, "class");
		assert.equal(count("b.y"), 0, "no match");
		F(container).on(">a.x", () => {});
		assert.equal(count(">.x"), 1, "class in the capture phase");
		assert.equal(F(container).hasEventListeners("a.y"), true, "hasEventListeners with match");
		assert.equal(F(container).hasEventListeners("b.y"), false, "hasEventListeners without match");
	});

	test("filter by multiple types", ({ container }) => {
		F(container).on("a", () => {}).on("b", () => {}).on("c", () => {});
		let listeners = F(container).getEventListeners("a b");
		assert.deepEqual(listeners.map(l => l.type), ["a", "b"], "getEventListeners");
		assert.equal(F(container).hasEventListeners("a x"), true, "hasEventListeners");
	});
});

describe("Frontfire.findEventTarget", () => {
	// Creates nested elements, triggers an event on the innermost element and returns what
	// findEventTarget() has found for the outermost element, or its ID.
	function findTarget(container, type, selector) {
		F("<div id='outer' class='x'><div id='middle' class='x'><div id='inner' class='x y'>" +
			"</div></div></div>").appendTo(container);
		let outer = container.querySelector("#outer");
		let result;
		F(outer).on(type, event => {
			result = F.findEventTarget(
				event,
				typeof selector === "function" ? selector(container) : selector);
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
		assert.equal(findTarget(container, "a", c => c.querySelector("#middle")), "middle");
	});

	test("excludes the current target", ({ container }) => {
		assert.equal(findTarget(container, "a", "#outer"), null);
	});

	test("returns null without a match", ({ container }) => {
		assert.equal(findTarget(container, ">a", ".z"), null);
	});
});

describe("Event forwarding", () => {
	// Creates a source and a target element in a common parent.
	function createElements(container) {
		return F("<input><input>").appendTo(container).toArray();
	}

	test("forwardUIEvents forwards events to the target", ({ container }) => {
		let [source, target] = createElements(container);
		let events = [];
		F(target).on("click keydown", event => events.push(event));
		F(source).forwardUIEvents(target);
		F(source).trigger("click", { bubbles: true, cancelable: true }, null, MouseEvent);
		F(source).trigger("keydown", { bubbles: true, key: "x" }, null, KeyboardEvent);
		assert.deepEqual(events.map(e => e.type), ["click", "keydown"], "types");
		assert.ok(events[0].defaultPrevented, "forwarded event is cancelled");
		assert.ok(events[1] instanceof KeyboardEvent, "event class");
		assert.equal(events[1].key, "x", "event data");
	});

	test("forwardUIEvents lets ancestors receive each event only once", ({ container }) => {
		let [source, target] = createElements(container);
		let targets = [];
		F(container).on("click input", event => targets.push(event.target));
		F(source).forwardUIEvents(target);
		F(source).trigger("click", { bubbles: true }, null, MouseEvent);
		assert.deepEqual(targets, [source], "click from the source");
		targets.length = 0;
		F(source).trigger("input", { bubbles: true }, null, InputEvent);
		assert.deepEqual(targets, [target], "input from the target");
	});

	test("forwardUIEvents can exclude types and be undone", ({ container }) => {
		let [source, target] = createElements(container);
		let types = [];
		F(target).on("click keydown keyup", event => types.push(event.type));
		let forwarding = F(source).forwardUIEvents(target, "keydown");
		F(source).trigger("click keydown keyup");
		assert.deepEqual(types, ["click", "keyup"], "excluded type");
		types.length = 0;
		forwarding.undo();
		F(source).trigger("click keyup");
		assert.deepEqual(types, [], "after undo");
		assert.equal(F(source).hasEventListeners(), false, "source listeners are removed");
	});

	test("forwardEvent and unforwardEvent", ({ container }) => {
		let [source, target] = createElements(container);
		let target2 = F("<input>").appendTo(container).first;
		let targets = [];
		F([target, target2]).on("a", event => targets.push(event.target));
		F(source).forwardEvent("a", target);
		F(source).forwardEvent("a", F(target2));
		F(source).trigger("a");
		assert.deepEqual(targets, [target, target2], "forwarded");
		targets.length = 0;
		F(source).unforwardEvent("a", target);
		F(source).trigger("a");
		assert.deepEqual(targets, [target2], "after unforwardEvent");
	});

	test("forwardEvent and unforwardEvent return this", ({ container }) => {
		let [source, target] = createElements(container);
		let f = F(source);
		assert.equal(f.forwardEvent("a", target), f, "forwardEvent");
		assert.equal(f.unforwardEvent("a", target), f, "unforwardEvent");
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
	// Creates an element with an opacity transition.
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
		let isCalled = false;
		await new Promise(resolve => {
			F(element).afterTransition(() => {
				isCalled = true;
				resolve();
			});
			assert.equal(isCalled, false, "not called synchronously");
		});
	});

	test("can be cancelled", async ({ container }) => {
		let element = createElement(container, 20);
		let isCalled = false;
		element.style.opacity = "1";
		F(element).afterTransition(() => isCalled = true).cancel();
		await new Promise(resolve => setTimeout(resolve, 200));
		assert.equal(isCalled, false);
	});
});
