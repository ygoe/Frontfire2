// Registered plugins cannot be removed again, so each test uses its own plugin names and selectors.

let pluginCount = 0;

// Registers a plugin with a unique name that records the nodes it was applied to.
// Returns an object with the plugin name, a CSS class that is used as selector for the autostart,
// and the array of nodes.
//
// data: (object) Additional registration data. (Optional)
function registerTestPlugin(data) {
	let name = "testPlugin" + ++pluginCount;
	let className = "test-plugin-" + pluginCount;
	let nodes = [];
	F.registerPlugin(
		name,
		function () {
			nodes.push(...this.toArray());
		},
		{ selectors: ["." + className], ...data });
	return { name, className, nodes };
}

describe("Frontfire.registerPlugin", () => {
	test("makes the plugin callable for the selected nodes", ({ container }) => {
		let calls = [];
		F.registerPlugin("testCallable", function (...args) {
			calls.push({ nodes: this.toArray(), args });
			return "result";
		});
		let spans = F("<span></span><span></span>").appendTo(container);
		assert.equal(spans.testCallable(1, "x"), "result", "return value");
		assert.equal(calls.length, 1, "number of calls");
		assert.deepEqual(calls[0].nodes, spans.toArray(), "nodes");
		assert.deepEqual(calls[0].args, [1, "x"], "arguments");
	});

	test("binds methods to the selected nodes", ({ container }) => {
		F.registerPlugin("testMethods", () => {}, {
			methods: {
				describe(prefix) {
					return prefix + this.first.id;
				}
			}
		});
		let first = F("<span id='first'></span>").appendTo(container);
		let second = F("<span id='second'></span>").appendTo(container);
		let firstPlugin = first.testMethods;
		let secondPlugin = second.testMethods;
		assert.equal(firstPlugin.describe("#"), "#first", "stored reference");
		assert.equal(secondPlugin.describe("#"), "#second", "other stored reference");
		let { describe } = firstPlugin;
		assert.equal(describe("#"), "#first", "stored method");
	});

	test("binds properties to the selected nodes", ({ container }) => {
		F.registerPlugin("testProperties", () => {}, {
			methods: {
				name: {
					get() { return this.first.title; },
					set(value) { this.forEach(n => n.title = value); }
				},
				readOnly: {
					get() { return this.length; }
				}
			}
		});
		let spans = F("<span></span><span></span>").appendTo(container);
		spans.testProperties.name = "x";
		assert.deepEqual(spans.toArray().map(n => n.title), ["x", "x"], "setter");
		assert.equal(spans.testProperties.name, "x", "getter");
		assert.equal(spans.testProperties.readOnly, 2, "read-only property");
	});

	test("makes the default options accessible", ({ container }) => {
		let defaultOptions = { a: 1, b: 2 };
		F.registerPlugin("testDefaults", () => {}, { defaultOptions });
		assert.deepEqual(F(container).testDefaults.defaults, { a: 1, b: 2 }, "initial");
		F(container).testDefaults.defaults.a = 3;
		assert.deepEqual(F(container).testDefaults.defaults, { a: 3, b: 2 }, "single option");
		F(container).testDefaults.defaults = { b: 4 };
		assert.deepEqual(F(container).testDefaults.defaults, { a: 3, b: 4 }, "merged options");
		assert.deepEqual(F.initOptions("testDefaults", container), { a: 3, b: 4 }, "used options");
	});

	test("supports the documented plugin pattern", ({ container }) => {
		F.registerPlugin(
			"testPattern",
			function (options) {
				let element = this.first;
				if (!element) return;
				let opt = F.initOptions("testPattern", element, {}, options);
				opt._setState = newState => {
					opt.state = newState;
					element.classList.toggle("on", newState);
				};
				return F(element).testPattern;
			},
			{
				defaultOptions: { state: false },
				methods: {
					state: {
						get() { return F.loadOptions("testPattern", this.first)?.state; },
						set(newState) {
							this.forEach(n => F.loadOptions("testPattern", n)?._setState(newState));
						}
					}
				}
			});
		assert.equal(F(container).testPattern.state, undefined, "before the initialisation");
		let plugin = F(container).testPattern();
		assert.equal(plugin.state, false, "initial state");
		plugin.state = true;
		assert.equal(F(container).testPattern.state, true, "changed state");
		assert.ok(container.classList.contains("on"), "effect");
	});
});

describe("autostart and frontfire", () => {
	test("apply plugins to matching selected nodes and descendants", ({ container }) => {
		for (let method of ["autostart", "frontfire"]) {
			let { className, nodes } = registerTestPlugin();
			let div = F(`<div class="${className}"><p></p><p class="${className}"></p></div>`)
				.appendTo(container);
			assert.equal(div[method](), div, method + " returns this");
			// The order is not defined
			assert.equal(nodes.length, 2, method + ", number of nodes");
			assert.ok(nodes.includes(div.first), method + ", selected node");
			assert.ok(nodes.includes(div.first.lastChild), method + ", descendant");
		}
	});

	test("apply a plugin only once to each node", ({ container }) => {
		let { className, nodes } = registerTestPlugin();
		F(`<div><p class="${className}"></p></div>`).appendTo(container);
		// The paragraph is selected and also a descendant of the selected div
		F(container.querySelectorAll("div, p")).autostart();
		assert.deepEqual(nodes, [container.querySelector("p")]);
	});

	test("apply plugins with more specific selectors first", ({ container }) => {
		let calls = [];
		// Registered in an order that is neither the expected one nor its reverse
		[".test-order", "test-order", "test-order.test-order"].forEach((selector, i) => {
			F.registerPlugin(
				"testOrder" + i,
				function () {
					if (this.length > 0) calls.push(selector);
				},
				{ selectors: [selector] });
		});
		F("<test-order class='test-order'></test-order>").appendTo(container).autostart();
		assert.deepEqual(calls, ["test-order.test-order", ".test-order", "test-order"]);
	});

	test("skip selected nodes that cannot contain elements", ({ container }) => {
		let { className, nodes } = registerTestPlugin();
		F(`<p class="${className}"></p>`).appendTo(container);
		let text = document.createTextNode("x");
		F([window, text, container]).autostart().frontfire();
		assert.equal(nodes.length, 2);
	});

	test("autostart excludes no-frontfire elements and templates", ({ container }) => {
		let { className, nodes } = registerTestPlugin();
		container.innerHTML = `
			<p class="${className}" id="included"></p>
			<p class="${className} no-frontfire"></p>
			<div class="no-frontfire"><p class="${className}"></p></div>
			<template class="${className}"></template>`;
		F(container).autostart();
		assert.deepEqual(nodes.map(n => n.id), ["included"]);
		assert.equal(container.querySelectorAll(".no-frontfire").length, 2, "class is not removed");
	});

	test("frontfire includes and activates no-frontfire elements", ({ container }) => {
		let { className, nodes } = registerTestPlugin();
		container.className = "no-frontfire";
		container.innerHTML = `
			<p class="${className} no-frontfire"></p>
			<div class="no-frontfire"><p class="${className}"></p></div>`;
		F(container).frontfire();
		assert.equal(nodes.length, 2, "number of nodes");
		assert.equal(container.classList.contains("no-frontfire"), false, "selected node");
		assert.equal(container.querySelector(".no-frontfire"), null, "descendants");
	});
});

test("deinit calls the method of each plugin that has one", ({ container }) => {
	let calls = [];
	registerTestPlugin();
	for (let i = 1; i <= 2; i++) {
		registerTestPlugin({
			methods: {
				deinit() { calls.push([i, this.first]); }
			}
		});
	}
	let f = F(container);
	assert.equal(f.deinit(), f, "returns this");
	assert.deepEqual(calls, [[1, container], [2, container]]);
});

describe("Plugin options", () => {
	F.registerPlugin("testOptions", () => {}, {
		defaultOptions: { flag: false, count: 1, longName: "default" }
	});
	const defaults = { flag: false, count: 1, longName: "default" };

	// Returns the options of an element with the specified data-opt attribute.
	function parse(container, value, converters) {
		container.setAttribute("data-opt", value);
		return F.initOptions("testOptions", container, converters);
	}

	test("start with a copy of the defaults", ({ container }) => {
		let options = F.initOptions("testOptions", container);
		assert.deepEqual(options, defaults);
		options.count = 5;
		assert.deepEqual(F(container).testOptions.defaults, defaults, "unchanged defaults");
	});

	test("are stored for the element", ({ container }) => {
		assert.equal(F.loadOptions("testOptions", container), undefined, "before initOptions");
		let options = F.initOptions("testOptions", container);
		assert.equal(F.loadOptions("testOptions", container), options, "after initOptions");
		assert.equal(F.loadOptions("testDefaults", container), undefined, "other plugin");
		F.deleteOptions("testOptions", container);
		assert.equal(F.loadOptions("testOptions", container), undefined, "after deleteOptions");
	});

	test("are read from separate data attributes", ({ container }) => {
		container.setAttribute("data-opt-flag", "true");
		container.setAttribute("data-opt-count", "-2.5");
		container.setAttribute("data-opt-long-name", "some text");
		container.setAttribute("data-opt-unknown", "1");
		assert.deepEqual(
			F.initOptions("testOptions", container),
			{ flag: true, count: -2.5, longName: "some text" });
	});

	test("are read from the combined data attribute", ({ container }) => {
		assert.deepEqual(
			parse(container, " flag : true; count:-2.5 ;long-name: some text ; other: x"),
			{ flag: true, count: -2.5, longName: "some text", other: "x" },
			"dash-style names");
		assert.equal(parse(container, "longName: x;").longName, "x", "camelCase name");
		assert.deepEqual(parse(container, ""), defaults, "empty value");
	});

	test("in quoted strings are not converted", ({ container }) => {
		let options = parse(container, "flag: 'true'; count: \"2\"; long-name: ' a; b: c '");
		assert.deepEqual(options, { flag: "true", count: "2", longName: " a; b: c " });
	});

	test("in quoted strings support escape sequences", ({ container }) => {
		let getName = value => parse(container, "long-name: " + value).longName;
		assert.equal(getName("'A man\\'s shoes; flying'"), "A man's shoes; flying", "single quote");
		assert.equal(getName("\"\\\"\\\\\""), "\"\\", "double quote and backslash");
		assert.equal(getName("'a\\n\\r\\tb'"), "a\n\r\tb", "control characters");
		assert.equal(getName("'\\x41\\u20ac\\u{42}c'"), "A\u20acBc", "character codes");
		assert.equal(getName("'\\u{1F600}'"), "\u{1F600}", "character code above U+FFFF");
		assert.equal(getName("a\\nb"), "a\\nb", "unquoted string");
	});

	test("use the converters for data attributes", ({ container }) => {
		let converters = { count: value => value + "!" };
		container.setAttribute("data-opt-count", "3");
		assert.equal(F.initOptions("testOptions", container, converters).count, "3!", "separate");
		container.removeAttribute("data-opt-count");
		assert.equal(parse(container, "count: 4", converters).count, "4!", "combined");
	});

	test("are overridden in the documented order", ({ container }) => {
		container.setAttribute("data-opt", "flag: true; count: 2; long-name: combined");
		container.setAttribute("data-opt-count", "3");
		container.setAttribute("data-opt-long-name", "separate");
		assert.deepEqual(
			F.initOptions("testOptions", container, {}, { longName: "parameter", other: 1 }),
			{ flag: true, count: 3, longName: "parameter", other: 1 });
	});

	test("are not overridden by undefined parameters", ({ container }) => {
		container.setAttribute("data-opt", "flag: true");
		container.setAttribute("data-opt-count", "3");
		let params = { flag: undefined, count: undefined, longName: undefined };
		assert.deepEqual(
			F.initOptions("testOptions", container, {}, params),
			{ flag: true, count: 3, longName: "default" },
			"undefined");
		params = { flag: false, count: 0, longName: null };
		assert.deepEqual(
			F.initOptions("testOptions", container, {}, params),
			params,
			"other empty values");
	});

	test("with invalid syntax log a single warning", ({ container }) => {
		let warnings = [];
		let originalWarn = console.warn;
		console.warn = message => warnings.push(message);
		try {
			let options = parse(container, "flag: 'true' x y; count: 2");
			assert.equal(options.count, 2, "following option");
		}
		finally {
			console.warn = originalWarn;
		}
		assert.equal(warnings.length, 1, "number of warnings");
	});
});

// This must be the last test because the first call changes how plugins are registered
test("Frontfire.runAutostart applies registered and later added plugins", ({ container }) => {
	let earlyPlugin = registerTestPlugin();
	let lateClassName = "test-plugin-" + (pluginCount + 1);
	let element = F(`<p class="${earlyPlugin.className} ${lateClassName}"></p>`)
		.appendTo(container).first;
	assert.deepEqual(earlyPlugin.nodes, [], "before runAutostart");
	F.runAutostart();
	assert.deepEqual(earlyPlugin.nodes, [element], "after runAutostart");

	let latePlugin = registerTestPlugin();
	assert.equal(latePlugin.className, lateClassName);
	assert.deepEqual(latePlugin.nodes, [element], "registered after runAutostart");
	assert.deepEqual(earlyPlugin.nodes, [element], "other plugins are not applied again");
});
