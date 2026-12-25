// Small test runner for the browser. The API is modelled on Node's "node:test" and "node:assert".
//
// A test page loads this file and calls runTests(). The test files register their tests with
// test(), optionally grouped with describe(). The source files are tested by default. Add these
// parameters to the page URL to test other files:
// - min: The minified files.
// - singlefile: The bundle that includes all dependencies. Can be combined with min.

(function () {
	"use strict";

	const testTimeoutMs = 5000;
	const pageParams = new URLSearchParams(location.search);
	const useMinified = pageParams.has("min");
	const useSingleFile = pageParams.has("singlefile");
	// Set by run-tests.cmd to receive the results through its web server
	const reportId = pageParams.get("report");

	// All registered tests in the order of their execution
	let tests = [];
	// The titles of the currently open describe() calls
	let groupTitles = [];
	// Errors that occurred outside of a test, like a file that could not be loaded
	let globalErrors = [];
	// The test that is currently running, if any
	let currentTest;

	// ==================== Test registration ====================

	// Groups all tests that are registered by a function under a common title.
	function describe(title, fn) {
		groupTitles.push(title);
		try {
			fn();
		}
		finally {
			groupTitles.pop();
		}
	}

	// Registers a test. It fails if the function throws an error or returns a rejected Promise.
	//
	// fn: (function) The test function. Its argument is an object with the property "container",
	//   an empty element in the document that is removed after the test.
	function test(title, fn) {
		tests.push({ group: groupTitles.join(" > "), title, fn, errors: [] });
	}

	// ==================== Assertions ====================

	class AssertionError extends Error {
		constructor(message, details) {
			super(message ? message + ": " + details : details);
			this.name = "AssertionError";
		}
	}

	const assert = {
		// Checks that both values have the same structure and content. Objects must have the same
		// prototype, Map and Set entries the same order. DOM nodes are only equal to themselves.
		deepEqual(actual, expected, message) {
			if (!isDeepEqual(actual, expected)) {
				throw new AssertionError(
					message,
					`expected ${formatValue(expected)}, got ${formatValue(actual)}`);
			}
		},

		// Checks that both values are the same, without type conversion.
		equal(actual, expected, message) {
			if (!Object.is(actual, expected)) {
				throw new AssertionError(
					message,
					`expected ${formatValue(expected)}, got ${formatValue(actual)}`);
			}
		},

		// Checks that both values are not the same.
		notEqual(actual, expected, message) {
			if (Object.is(actual, expected)) {
				throw new AssertionError(message, `expected not to get ${formatValue(actual)}`);
			}
		},

		// Checks that the value is truthy.
		ok(value, message) {
			if (!value) {
				throw new AssertionError(message, `expected a truthy value, got ${formatValue(value)}`);
			}
		},

		// Checks that the function throws an error.
		//
		// pattern: (RegExp) A pattern that the error message must match. (Optional)
		throws(fn, pattern, message) {
			let error;
			try {
				fn();
			}
			catch (e) {
				error = e;
			}
			if (error === undefined) {
				throw new AssertionError(message, "expected an error to be thrown");
			}
			if (pattern && !pattern.test(error.message)) {
				throw new AssertionError(
					message,
					`expected an error matching ${pattern}, got ${formatValue(error)}`);
			}
		}
	};

	// Determines whether two values have the same structure and content.
	function isDeepEqual(a, b) {
		if (Object.is(a, b)) return true;
		if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
		if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
		if (a instanceof Node) return false;
		if (a instanceof Date) return Object.is(a.getTime(), b.getTime());
		if (a instanceof Map || a instanceof Set) return isDeepEqual([...a], [...b]);

		let aKeys = Object.keys(a);
		return a.length === b.length &&
			aKeys.length === Object.keys(b).length &&
			aKeys.every(key => Object.hasOwn(b, key) && isDeepEqual(a[key], b[key]));
	}

	// Returns a readable representation of any value for an error message.
	function formatValue(value) {
		if (value instanceof Element) return value.outerHTML;
		if (value instanceof Error) return String(value);
		if (value instanceof Map || value instanceof Set) {
			return value.constructor.name + " " + formatValue([...value]);
		}
		if (Object.is(value, -0)) return "-0";
		if (typeof value === "object" || typeof value === "string") {
			try {
				return JSON.stringify(value, (_, v) => v instanceof Element ? v.outerHTML : v);
			}
			catch {
				// Circular structure, use the fallback
			}
		}
		return String(value);
	}

	// ==================== Execution ====================

	// Loads the library and test files, runs all registered tests and shows the results.
	//
	// libraryNames: (array) The names of the library files in src/js, in loading order.
	// testFiles: (array) The names of the test files in the directory of the page.
	async function runTests(libraryNames, testFiles) {
		window.addEventListener("error", event => {
			reportError(event.error ?? new Error(event.message));
		});
		window.addEventListener("unhandledrejection", event => {
			reportError(event.reason);
		});

		try {
			for (let url of getLibraryUrls(libraryNames)) {
				await loadScript(url);
			}
			for (let file of testFiles) {
				await loadScript(file);
			}
			let globalNames = Object.keys(window);
			for (let item of tests) {
				await runTest(item);
			}

			// The single-file bundles do not use the strict mode, so an assignment to an undeclared
			// variable creates a global variable there instead of raising an error
			let newNames = Object.keys(window).filter(name => !globalNames.includes(name));
			if (newNames.length > 0) {
				reportError(new Error(`Global variables were created: ${newNames.join(", ")}`));
			}
		}
		catch (error) {
			reportError(error);
		}

		// An empty test run must never look like a success
		if (tests.length === 0) {
			reportError(new Error("No tests were run."));
		}
		showResults();
	}

	// Returns the URLs of the library files to load for the current mode.
	function getLibraryUrls(names) {
		let extension = useMinified ? ".min.js" : ".js";
		if (useSingleFile) {
			// The last file depends on all others. ArrayList and Color have no bundle of their own but
			// are included in the largest one.
			let name = names.at(-1);
			if (!name.startsWith("frontfire-")) {
				name = "frontfire-ui-complete";
			}
			return [`../src/js/build/${name}-singlefile${extension}`];
		}
		return names.map(name => {
			// The UI source files are modules that the browser cannot load without bundling
			let isBuildFile = useMinified ||name.startsWith("frontfire-ui-");
			return `../src/js/${isBuildFile ? "build/" : ""}${name}${extension}`;
		});
	}

	// Loads a script file and waits until it was executed.
	function loadScript(url) {
		return new Promise((resolve, reject) => {
			let script = document.createElement("script");
			script.src = url;
			script.onload = resolve;
			script.onerror = () => reject(new Error(`File could not be loaded: ${url}`));
			document.head.append(script);
		});
	}

	// Runs a single test and records its errors.
	async function runTest(item) {
		let container = document.createElement("div");
		document.body.append(container);
		currentTest = item;
		let timeout;
		try {
			await Promise.race([
				item.fn({ container }),
				new Promise((_, reject) => {
					timeout = setTimeout(
						() => reject(new Error(`Test did not finish within ${testTimeoutMs} ms.`)),
						testTimeoutMs);
				})
			]);
		}
		catch (error) {
			reportError(error);
		}
		finally {
			clearTimeout(timeout);
			currentTest = undefined;
			container.remove();
		}
	}

	// Records an error for the current test, or for the entire run if no test is running.
	function reportError(error) {
		console.error(error);
		(currentTest?.errors ?? globalErrors).push(String(error));
	}

	// ==================== Results ====================

	// Shows the results in the page and sends them to run-tests.cmd if it has opened the page.
	function showResults() {
		let failed = tests.filter(t => t.errors.length > 0);
		let isPassed = failed.length === 0 && globalErrors.length === 0;
		let summary = [
			`${tests.length - failed.length} passed`,
			`${failed.length} failed`
		].join(", ");

		let style = document.createElement("style");
		style.textContent = `
			:root { color-scheme: light dark; }
			body { font: 15px/1.5 sans-serif; margin: 1em; }
			h1 { font-size: 1.5em; line-height: 1.5; margin-top: 0; }
			h2 { font-size: 1.1em; line-height: 1.5; margin: 1.2em 0 0.2em; }
			a { color: light-dark(#0066cc, #66aaff); }
			ul { list-style: none; margin: 0; padding: 0; }
			pre { margin: 0 0 0.5em 1.5em; white-space: pre-wrap; }
			.passed { color: light-dark(#187a18, #6fcf6f); }
			.failed { color: light-dark(#c01818, #ff8080); }`;
		document.head.append(style);

		let modes = document.createElement("p");
		modes.append("Tested files:");
		[
			["Source", "", !useMinified && !useSingleFile],
			["Minified", "?min", useMinified && !useSingleFile],
			["Single file", "?singlefile", !useMinified && useSingleFile],
			["Single file minified", "?singlefile&min", useMinified && useSingleFile]
		].forEach(([title, query, isCurrent]) => {
			let link = createElement(isCurrent ? "strong" : "a", "", title);
			if (!isCurrent) {
				link.href = location.pathname + query;
			}
			modes.append(" \u00a0 ", link);
		});

		document.body.append(
			createElement("h1", isPassed ? "passed" : "failed", document.title + ": " + summary),
			modes,
			...globalErrors.map(e => createElement("pre", "failed", e)));

		let lastGroup = "";
		let list;
		for (let item of tests) {
			if (!list || item.group !== lastGroup) {
				if (item.group) {
					document.body.append(createElement("h2", "", item.group));
				}
				list = document.createElement("ul");
				document.body.append(list);
				lastGroup = item.group;
			}
			let state = item.errors.length > 0 ? "failed" : "passed";
			let symbol = { passed: "✅", failed: "❌" }[state];
			let entry = createElement("li", state, `${symbol} ${item.title}`);
			entry.append(...item.errors.map(e => createElement("pre", "", e)));
			list.append(entry);
		}

		if (reportId) {
			let result = {
				isPassed,
				summary,
				errors: [
					...globalErrors,
					...failed.flatMap(t =>
						t.errors.map(e => [t.group, t.title, e].filter(s => s).join(" > ")))
				]
			};
			fetch("/test-result/" + reportId, { method: "POST", body: JSON.stringify(result) });
		}
	}

	// Creates an element with a class name and text content.
	function createElement(name, className, text) {
		let element = document.createElement(name);
		if (className) {
			element.className = className;
		}
		element.textContent = text;
		return element;
	}

	Object.assign(window, { assert, describe, runTests, test });
})();
