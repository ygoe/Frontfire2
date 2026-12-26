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

		let result = spans.testCallable(1, "x");

		assert.equal(result, "result", "return value");
		assert.deepEqual(calls, [{ nodes: spans.toArray(), args: [1, "x"] }], "calls");
	});

	test("binds methods to the selected nodes when they are stored", ({ container }) => {
		let { name } = registerTestPlugin({
			methods: {
				getId() { return this.first.id; }
			}
		});
		let first = F("<span id='first'></span>").appendTo(container);
		let second = F("<span id='second'></span>").appendTo(container);

		let firstPlugin = first[name];
		let secondPlugin = second[name];
		let { getId } = firstPlugin;

		assert.equal(firstPlugin.getId(), "first", "plugin");
		assert.equal(secondPlugin.getId(), "second", "other plugin");
		assert.equal(getId(), "first", "method");
	});

	test("binds property getters to the selected nodes", ({ container }) => {
		let { name } = registerTestPlugin({
			methods: {
				count: { get() { return this.length; } }
			}
		});
		let spans = F("<span></span><span></span>").appendTo(container);

		assert.equal(spans[name].count, 2);
	});

	test("binds property setters to the selected nodes", ({ container }) => {
		let { name } = registerTestPlugin({
			methods: {
				title: { set(value) { this.forEach(n => n.title = value); } }
			}
		});
		let spans = F("<span></span><span></span>").appendTo(container);

		spans[name].title = "x";

		assert.deepEqual(spans.toArray().map(n => n.title), ["x", "x"]);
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

describe("Plugin defaults", () => {
	// Registers a plugin with default options and returns its name.
	function registerPluginWithDefaults(defaultOptions) {
		return registerTestPlugin({ defaultOptions }).name;
	}

	test("return the default options", ({ container }) => {
		let name = registerPluginWithDefaults({ a: 1, b: 2 });

		assert.deepEqual(F(container)[name].defaults, { a: 1, b: 2 });
	});

	test("can be changed individually", ({ container }) => {
		let name = registerPluginWithDefaults({ a: 1, b: 2 });

		F(container)[name].defaults.a = 3;

		assert.deepEqual(F.initOptions(name, container), { a: 3, b: 2 });
	});

	test("are merged with an assigned object", ({ container }) => {
		let name = registerPluginWithDefaults({ a: 1, b: 2 });

		F(container)[name].defaults = { b: 4 };

		assert.deepEqual(F.initOptions(name, container), { a: 1, b: 4 });
	});
});

describe("autostart and frontfire", () => {
	for (let method of ["autostart", "frontfire"]) {
		test(`${method} applies plugins to selected nodes and descendants`, ({ container }) => {
			let { className, nodes } = registerTestPlugin();
			let div = F(`<div class="${className}"><p></p><p class="${className}"></p></div>`)
				.appendTo(container).first;

			F(div)[method]();

			// The order is not defined
			assert.equal(nodes.length, 2, "number of nodes");
			assert.ok(nodes.includes(div), "selected node");
			assert.ok(nodes.includes(div.lastChild), "descendant");
		});

		test(`${method} skips selected nodes that cannot contain elements`, ({ container }) => {
			let { className, nodes } = registerTestPlugin();
			container.innerHTML = `<p class="${className}"></p>`;
			let text = document.createTextNode("x");

			F([window, text, container])[method]();

			assert.deepEqual(nodes, [container.firstChild]);
		});

		test(`${method} returns this`, ({ container }) => {
			let f = F(container);

			assert.equal(f[method](), f);
		});
	}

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
		container.innerHTML = "<test-order class='test-order'></test-order>";

		F(container).autostart();

		assert.deepEqual(calls, ["test-order.test-order", ".test-order", "test-order"]);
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

		assert.deepEqual(nodes, Array.from(container.querySelectorAll("p")), "nodes");
		assert.equal(container.classList.contains("no-frontfire"), false, "selected node");
		assert.equal(container.querySelector(".no-frontfire"), null, "descendants");
	});
});

describe("deinit", () => {
	test("calls the method of each plugin that has one", ({ container }) => {
		let calls = [];
		registerTestPlugin();
		for (let i = 1; i <= 2; i++) {
			registerTestPlugin({
				methods: {
					deinit() { calls.push([i, this.first]); }
				}
			});
		}

		F(container).deinit();

		assert.deepEqual(calls, [[1, container], [2, container]]);
	});

	test("returns this", ({ container }) => {
		let f = F(container);

		assert.equal(f.deinit(), f);
	});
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

	test("start with the defaults", ({ container }) => {
		let options = F.initOptions("testOptions", container);

		assert.deepEqual(options, defaults);
	});

	test("do not change the defaults when they are changed", ({ container }) => {
		let options = F.initOptions("testOptions", container);

		options.count = 5;

		assert.deepEqual(F(container).testOptions.defaults, defaults);
	});

	test("are stored for the element and plugin", ({ container }) => {
		let { name: otherName } = registerTestPlugin();

		let options = F.initOptions("testOptions", container);

		assert.equal(F.loadOptions("testOptions", container), options, "same plugin");
		assert.equal(F.loadOptions(otherName, container), undefined, "other plugin");
	});

	test("are undefined before they are initialised", ({ container }) => {
		assert.equal(F.loadOptions("testOptions", container), undefined);
	});

	test("are undefined after they were deleted", ({ container }) => {
		F.initOptions("testOptions", container);

		F.deleteOptions("testOptions", container);

		assert.equal(F.loadOptions("testOptions", container), undefined);
	});

	test("are read from separate data attributes", ({ container }) => {
		container.setAttribute("data-opt-flag", "true");
		container.setAttribute("data-opt-count", "-2.5");
		container.setAttribute("data-opt-long-name", "some text");
		container.setAttribute("data-opt-unknown", "1");

		let options = F.initOptions("testOptions", container);

		assert.deepEqual(options, { flag: true, count: -2.5, longName: "some text" });
	});

	test("are read from the combined data attribute", ({ container }) => {
		let options = parse(container, " flag : true; count:-2.5 ;long-name: some text ; other: x");

		assert.deepEqual(options, { flag: true, count: -2.5, longName: "some text", other: "x" });
	});

	test("can have camelCase names in the combined data attribute", ({ container }) => {
		let options = parse(container, "longName: x;");

		assert.equal(options.longName, "x");
	});

	test("keep the defaults with an empty combined data attribute", ({ container }) => {
		let options = parse(container, "");

		assert.deepEqual(options, defaults);
	});

	test("in quoted strings are not converted", ({ container }) => {
		let options = parse(container, "flag: 'true'; count: \"2\"; long-name: ' a; b: c '");

		assert.deepEqual(options, { flag: "true", count: "2", longName: " a; b: c " });
	});

	const escapeRows = [
		["an escaped single quote", "'A man\\'s shoes; flying'", "A man's shoes; flying"],
		["an escaped double quote and backslash", "\"\\\"\\\\\"", "\"\\"],
		["escaped control characters", "'a\\n\\r\\tb'", "a\n\r\tb"],
		["character codes", "'\\x41\\u20ac\\u{42}c'", "A\u20acBc"],
		["a character code above U+FFFF", "'\\u{1F600}'", "\u{1F600}"],
		["no escape sequences in an unquoted string", "a\\nb", "a\\nb"]
	];
	for (let [name, value, expected] of escapeRows) {
		test(`support ${name}`, ({ container }) => {
			let options = parse(container, "long-name: " + value);

			assert.equal(options.longName, expected);
		});
	}

	test("use the converters for separate data attributes", ({ container }) => {
		container.setAttribute("data-opt-count", "3");

		let options = F.initOptions("testOptions", container, { count: value => value + "!" });

		assert.equal(options.count, "3!");
	});

	test("use the converters for the combined data attribute", ({ container }) => {
		let options = parse(container, "count: 4", { count: value => value + "!" });

		assert.equal(options.count, "4!");
	});

	test("are overridden in the documented order", ({ container }) => {
		container.setAttribute("data-opt", "flag: true; count: 2; long-name: combined");
		container.setAttribute("data-opt-count", "3");
		container.setAttribute("data-opt-long-name", "separate");
		let params = { longName: "parameter", other: 1 };

		let options = F.initOptions("testOptions", container, {}, params);

		assert.deepEqual(options, { flag: true, count: 3, longName: "parameter", other: 1 });
	});

	test("are not overridden by undefined parameters", ({ container }) => {
		container.setAttribute("data-opt", "flag: true");
		container.setAttribute("data-opt-count", "3");
		let params = { flag: undefined, count: undefined, longName: undefined };

		let options = F.initOptions("testOptions", container, {}, params);

		assert.deepEqual(options, { flag: true, count: 3, longName: "default" });
	});

	test("are overridden by other empty parameters", ({ container }) => {
		container.setAttribute("data-opt", "flag: true");
		container.setAttribute("data-opt-count", "3");
		let params = { flag: false, count: 0, longName: null };

		let options = F.initOptions("testOptions", container, {}, params);

		assert.deepEqual(options, { flag: false, count: 0, longName: null });
	});

	test("with invalid syntax log a single warning", ({ container }) => {
		let warnings = [];
		let originalWarn = console.warn;
		console.warn = message => warnings.push(message);
		let options;

		try {
			options = parse(container, "flag: 'true' x y; count: 2");
		}
		finally {
			console.warn = originalWarn;
		}

		assert.equal(warnings.length, 1, "number of warnings");
		assert.equal(options.count, 2, "following option");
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
