# AGENTS.md

This file provides guidance to AI agents when working with code in this repository.

## What this is

Frontfire 2 is a standalone web frontend toolkit (UI widgets, styles, layout utilities). It has **no external dependencies** and **no npm toolchain** — there is no `package.json`. It is written in modern JavaScript (ES2020) and Sass, targeting recent browsers only (no transpilation, no polyfills).

The library comes in two layers:
- **Core** — a jQuery replacement built on the `ArrayList` collection class.
- **UI** — widget plugins built on Core via its plugin mechanism. Shipped as two bundles: *Minimal* and *Complete* (Complete is a superset).

The core philosophy of Frontfire Core is simplified DOM access for one or multiple nodes simultaneously with an API close to DOM (unlike jQuery that invented all new names, albeit sometimes shorter). Most of the time, the same DOM code should still work when wrapped in F(). Notable exceptions are `.on()` and `.off()` that extend `addEventListener`/`removeEventListener`'s behaviour. The shorthand function `F.c("name")` replaces the longer `document.createElement("name")`.

## Building

Builds are produced by **[Mini Web Compiler](https://github.com/ygoe/MiniWebCompiler)** (a Windows GUI app, v2.3.0+), not a CLI/npm script. It orchestrates `sass`, `csso`, `rollup`, and `uglifyjs`. The set of files to build is declared in [miniwebcompiler.json](miniwebcompiler.json). When set up and running in the background, it detects file changes and triggers a build automatically.

- Build outputs land in `src/css/build/` and `src/js/build/` (these dirs are excluded from VS Code search and from `jsconfig.json`).
- [miniwebcompiler.cmd](miniwebcompiler.cmd) is a post-build hook that copies build outputs into other local projects on the developer's machine — irrelevant to library logic.
- [pack.cmd](pack.cmd) (a PowerShell/C# polyglot script) updates the version and year across all source/doc files, creates the release archives in `dist/`, and refreshes file sizes in [README.md](README.md).
- **Building is not required to use the library** — only to produce distribution files.

The single source of truth for the version number is the first `Version X.Y.Z` heading in [doc/changes.html](doc/changes.html); `pack.cmd` propagates it everywhere.

## Tests

Tests run in a real browser, without any dependencies. Each suite in [test/](test/) is an HTML page (`*-tests.html`) that can be opened directly, with its tests in a `.js` file of the same name. The page only calls `runTests(libraryNames, testFiles)` from [test/test-runner.js](test/test-runner.js). There is no CI test step.

- [test/run-tests.cmd](test/run-tests.cmd) runs all suites in a headless browser and sets the exit code. It uses the first installed browser of Edge, Chrome and Firefox; select one with `-Browser firefox` or use every installed one with `-Browser all`. New `*-tests.html` pages are found automatically.
- The script serves the repository on `http://localhost` and the test page sends its results back to it. Pages opened directly from disk (`file://`) cannot use `fetch` on local files and report errors outside of a test function only as "Script error."
- The source files are tested by default. Use `run-tests.cmd -Min` or add `?min` to the page URL to test the minified files.
- Use `-SingleFile` or `?singlefile` to test the `*-singlefile` bundles, also combined with `-Min` or `&min`. These bundles do not use the strict mode, so assignments to undeclared variables raise no error there. The runner reports global variables that were created during the tests instead.
- The UI plugins are always tested from a build bundle (`src/js/build/frontfire-ui-complete.js` by default), because browsers cannot load the source modules directly. Make sure that Mini Web Compiler has updated it after changing a plugin.
- The API is a small subset of `node:test` and `node:assert`: `describe()`, `test()` and `assert` with `deepEqual`, `equal`, `notEqual`, `ok` and `throws`. Test functions can be async.
- Tests that need the DOM should use the `container` element passed to the test function (`test("name", ({ container }) => { ... })`). It is attached to the document and removed after the test.
- Events dispatched by a test are not real user input: they do not cause effects like `:hover` or moving the focus with Tab.

The `test/performance*.html` pages are benchmarks, not tests.

## Architecture

### Entry files and build directives

Each bundle/variant has a thin entry file in `src/js/` and `src/css/` (e.g. [src/js/frontfire-ui-complete.js](src/js/frontfire-ui-complete.js), [src/js/frontfire-core-singlefile.js](src/js/frontfire-core-singlefile.js)). Entry files contain only `import` statements plus special comment directives read by Mini Web Compiler:
- `/* iife-params(...) */` / `/* iife-args(...) */` — IIFE wrapper parameter/argument names.
- `/* build-dir(build) */` — output subdirectory.
- `/* no-bundle-suffix */`, `/* no-iife */` — build flags.

The `*-singlefile.js` entries bundle all dependencies into one file; the non-singlefile entries expect dependencies to be loaded separately.

### Core (`src/js/frontfire-core.js`, `src/js/arraylist.js`)

`Frontfire` is a class that extends `ArrayList` (a custom array-like collection of DOM nodes, not native `Array`). It is exposed as `window.Frontfire` with the short alias `window.F`. DOM elements expose a `.F` accessor returning a Frontfire instance wrapping that element.

Note the convention: `frontfire-core.js` itself never uses `.F` (it may be overwritten by host code); Frontfire UI plugins *do* use `.F` freely.

### Plugin system

UI widgets live in [src/js/plugins/](src/js/plugins/) (one file per widget) with matching styles in [src/css/plugins/](src/css/plugins/). A plugin registers itself with:

```js
F.registerPlugin("pluginName", createFn, {
    defaultOptions: { ... },   // only these keys are read from data-opt-* attributes
    methods: { ... },          // extra methods/getters on the plugin function
    selectors: [ ... ]          // CSS selectors for autostart
});
```

For this self-registration to take effect, a plugin file must be imported in the corresponding entry file. It will not be regarded by the build by its pure existence.

Registration defines `pluginName` as a property getter on the Frontfire prototype, so `element.F.pluginName(options)` invokes the widget.

Beyond that activation call, `pluginName` is a callable function object: `element.F.pluginName.method()` and `element.F.pluginName.property` (getter/setter) reach the plugin's methods and properties. All of these are bound to the calling element(s), so they implicitly know what to operate on. Except for events, this is how all code interacts with Frontfire plugins.

`F.runAutostart()` (called at the end of each UI bundle entry file) applies all registered plugins to `document.body`, matching the registered `selectors`. Elements with the `no-frontfire` CSS class (and their descendants) are skipped. Plugins registered after the first autostart are applied immediately. The UI script is expected to be placed at the end of `<body>`.

Per-instance/per-plugin options are resolved with `F.initOptions(pluginName, element, defaults, options)`, which merges plugin defaults, `data-opt-*` HTML attributes, and passed-in options. These options instances are also used to make internal plugin data and functions available through public plugin methods or properties.

### CSS

Sass sources, with `frontfire-ui-complete.scss` / `frontfire-ui-minimal.scss` as entry points (`@import`, not `@use` — see the note in the scss header about license-comment placement). In v2, nearly all former Sass variables were converted to **CSS custom properties**, so consumers theme the library at runtime from their own stylesheets rather than rebuilding.

## Documentation

Authoritative API docs are the HTML files in [doc/](doc/) (one per module/widget). [doc/changes.html](doc/changes.html) is the change log.

### Writing doc pages

Each doc page is a standalone HTML file that loads the built library from `../src/css/build/` and `../src/js/build/`.

Live examples and their displayed source code are the same element: a `<div class="example no-frontfire">` whose `innerHTML` is extracted by `doc/res/doc.js` and rendered as a syntax-highlighted code block directly below the live demo. Therefore, example HTML and `<script>` blocks must be written exactly as they should appear in the shown source — no separate code snippets. Optional attributes on the example div:
- `data-source-highlight` — regex applied to the extracted source to highlight terms of interest.
- `data-find` / `data-replace` — regex find/replace applied to the displayed source (e.g. reformatting long attribute lists across lines or removing auto-generated live HTML from the sample).

The `no-frontfire` CSS class only prevents automatic activation of widgets when loading the page; first the source code will be extracted for the live view, then widgets will be activated, as this modifies the DOM tree and shall not be visible in the code sample. When activating a plugin through code in a `<script>` block, this cannot be deferred automatically. Therefore, enclode such calls in an `F.onReady` call like following. The `/*hideline*/` comment will exclude this infrastructure line from the code sample. In this case, the target element must not contain the CSS class that would match the plugin's selector to activate it automatically, as it would defeat the late activation.

```js
/*hideline*/F.onReady(() => {
F("#elementId").pluginName(...);
/*hideline*/});
```

TOC entries are generated automatically from the page headings; add `data-aliases="word1 word2"` on a `.member` div to make it findable under alternative terms in the TOC search. Headings with the `no-toc` class are excluded from the TOC. Anchor names for members shall be the same as the member name; only find alternatives when duplicate.

All prose in doc files is written one sentence per line (HTML ignores the line breaks when rendering) to keep diffs readable. Don't use bold text for highlighting words like you're used to do; the headings will do.

When adding multiple buttons in code samples, e.g. for change actions, place them in a `<div class="buttons p">` instead of a regular `<p>` for optimal spacing.

API signatures are written as `<code>method(param)</code> → ReturnType` in a `<ul>` under the member heading; multiple overloads get separate `<li>` items. `→ this` specifically means the calling Frontfire instance is returned (enabling chaining), as distinct from `→ Frontfire` for a new instance.

New public CSS classes must be added as members to `doc/frontfire-ui-classes.html`; new CSS custom properties go into `doc/frontfire-ui-variables.html`. Cross-link related entries with `See also:` lines in both directions. Reference CSS classes inline as `<code class="css-class">name</code>` and custom properties as `<code class="css-var">--name</code>`. Plugin doc pages link to their variables collectively as `<a href="frontfire-ui-variables.html?s=@pluginname">CSS variables</a>` (the `?s=` value pre-fills the search filter).

## JavaScript coding guidelines

- Tabs for indentation, double quotes for strings and a semicolon after each statement. Use a template literal for a string with embedded values.
- Code symbols (functions, variables etc.), log messages and exception messages in English, user-facing strings and input validation messages in German at least, including in the same statement. Consider localisation selection based on the documentElement's `lang` attribute or an option value.
- Braces around a single-line body of an `if` statement are optional, but if any branch needs or has braces around the body, add them to all other branches as well. Always add braces around the body of other statements (loops, try etc.).
- An opening brace stays on the line of its statement. `else`, `catch` and `finally` start a new line after the closing brace.
  ```js
  if (dataObject) {
  	dataObject[key] = newObject[key];
  }
  else {
  	collection.add(newObject);
  }
  ```
- Declare variables with `let`. Use `const` only for values that are constant by meaning, such as limits, sizes and storage keys at module level (`const maxEntries = 150;`), not for every variable that happens not to be reassigned.
- Compare with `===` and `!==`. The only loose comparison is `== null` / `!= null`, which tests for both `null` and `undefined`. Where values of different types have to be compared, such as an ID from an input field with a number, convert one of them explicitly (`+value`) instead of relying on `==`. Use `?.` and `??` for values that may be missing.
- Wrap a conditional expression after `?` and `:`, so that both stay at the line ends like other operators. A chained conditional starts on a new line and puts each condition with its result on one line, with the fallback last.
  ```js
  let delayMs =
  	newLevelMode === custom ? 400 :
  	newLevel == 0 ? 3000 :
  	1500;
  ```
- Name a boolean parameter or local as a statement, usually with `is`, `has` or `use` (`isEnabled`).

## CSS/SCSS coding guidelines

- Tabs for indentation, double quotes for strings.
- An opening brace goes on a line of its own.
- Name CSS classes in kebab-case (`form-content`) and SCSS variables in camelCase (`$smallMenuMaxWidth`).
- Prefer the theme's CSS custom properties for colors (`var(--default-text-color)`). A literal color needs its dark theme counterpart, either with `light-dark()` or in a rule for the dark theme.
- Nest child selectors, parent references (`&`) and media queries inside the rule they modify.
  ```scss
  div.buttons
  {
  	margin-top: 1em;

  	@media (max-height: $smallHeaderMaxHeight)
  	{
  		margin-top: 8px;
  	}
  }
  ```
- SCSS comments use `//`.

## General coding guidelines

- When adding new methods/functions, sections or similar to a set where existing entries are sorted in alphabetical order, also insert new elements in alphabetical order. When renaming elements, move them to maintain the sort order.
- Never use EN-DASH (U+2013), EM-DASH (U+2014) or MINUS (U+2212) in code comments (string literals that need these characters are fine); find other ways to phrase it, e.g. using colon, semicolon or a new sentence and use a regular hyphen for maths or exceptional cases.
- Keep lines within 100 chars, counting a tab as 4 columns. Go past that only where a break would hurt readability or deviate from similar lines nearby, and rarely past 120.
- When wrapping calls, either move all call arguments together on the next line, or move each argument on its own line. Never place more than one argument in a line where all arguments span multiple lines. When wrapping arguments, always wrap the first argument and don't keep it on the line with the method name. Only deviate from this rule for groups of adjacent short arguments that belong together, e.g. coordinates with x and y, or maps with key and value, and where the line length limit is not exceeded.
- Prefer early returns over nested conditions: handle invalid and trivial cases first and keep the main path at the lowest indentation level.
- Files use CRLF line endings unless LF endings are necessary (e.g. for Bash scripts), and `.gitattributes` disables git's line ending normalization, so write new and edited files with CRLF. A tool that can only write LF endings needs a conversion of each file it creates to CRLF, with `unix2dos <file>...` in Git Bash, which keeps UTF-8 without BOM; edits keep a file's existing endings.
- Files use UTF-8 encoding without BOM.
- License header (BSD-style, "Copyright (c) ... Yves Goergen") tops each entry file.

## Comment policy

- Comments in English only.
- Wrap comments at 100 chars, with tab indentation of 4 columns, if the comment is multiple lines long. Single-line comments up to 120 chars are acceptable inside a body. Exceeding that makes side-by-side comparisons harder to read.
- Preserve existing comments verbatim unless your own change makes them incorrect.
- Don't compare with a previous version of the code, only mention what is there now.
- Magic values:
	- A literal a reader cannot name gets its name, not a sentence: `0x58   // RgbColor`. If the value appears in several places, consider giving it (and related values) a named constant instead of a comment.
	- A literal needs a reason only when a reader cannot tell from nearby code whether it is right: a margin or timing threshold, a value that must match something outside this file, or an exception carved out of a range.
	- A size or count whose only job is to fit its content needs neither; if it is wrong, the result shows it.
	- When the non-obvious part is the approach rather than the number, that is a rejected alternative, not a magic value.
- When you find a comment that already disagrees with the code, treat it as a bug to report, not a wording problem to fix silently. Possibly the code is wrong.
- When you find commented-out code that would need to be updated with your changes, report it.
- Do not invent a rationale to fill a comment; if the reason is unknown, state only what is known.

### Comments inside a body

- Only comment code whose purpose isn't obvious from naming.
- One short line per comment; no full sentences, no trailing periods.
- A comment that carries a reason rather than a label may run longer and be written as sentences, with normal punctuation.
- Never restate what the code does ("// increment counter").
- Don't add comments to code that had none, unless the logic is non-obvious.
- A comment explaining an absence has nothing to attach to, so it has to be phrased as a statement about what is there.
- Put three spaces between code and a trailing `//` comment on the same line.

### Function and class header comments

- Open with one short line, phrased so that someone scanning search results can tell whether it is relevant to them:
	- third person without a subject for anything that acts (`Writes the value to the file.`) or defines (`Defines the supported protocols.`)
	- a plain noun phrase for anything that only holds a value (`The unique ID of the dashboard.`)
- Add more only where a reader needs it in order not to break the code, and cannot get it from the code itself or its immediate surroundings (examples below). Having nothing to add is the normal case.
	- an ordering constraint
	- an invariant
	- coupling to something in another file
	- a protocol detail
	- an approach that was tried and does not work
	- why something a reader would expect to find is deliberately absent
- Prefer explaining why over what. The test is whether a reader could recover the sentence at a glance from the body itself; if they could, cut it.
- When adding or changing an exported or public member, give it a comment that at least states what it does. Also describe private members where it provides value and cannot easily be derived from the code. Prefer a more descriptive name over a simple description, e.g. `lastSeenUsers` instead of `users` with a comment stating "the users that were last seen".
- Put a function's header comment as `//` lines directly above the function, not as JSDoc, worded as the comment policy says for header comments. Describe a parameter that needs it on a line of its own as `name: description` or `name: (type) description` (with common types: boolean, number, string, object, array, function, any, or a class name), listing each type where different types are accepted.
  ```js
  // Returns the value of a setting, or undefined if it is not set.
  //
  // key: (string) The setting key.
  function getSettingValue(key) {
  ```

## Test guidelines

How the tests are set up and run is described in the Tests section above.

### Structure and naming

- Group the tests of a method, property or widget in `describe("<name>", ...)`. The test name states the behaviour in lower case and completes a sentence with the group name: `off` > `removes a one-time handler`. The name of a test where something is refused or ignored includes the condition for it (`ignores elements with a negative tabindex`).
- Each test covers exactly one behaviour: what the code must do on one input or event, with all its required effects, which a test may check with several assertions. Parts that depend on conditions of their own, which could each be varied and tested apart, belong into tests of their own.
- Variants of one behaviour are rows of an array that a `for` loop turns into one `test` each, with the variant in the test name.
- Separate arrange, act and assert by blank lines, without comments that name the phases. A sequence of dependent steps, like opening and closing a widget, may stay in one test that checks the state after each step; then separate the steps by blank lines.
- Pure functions with many input combinations, as in ArrayList, Color and DataColor, are tested in compact tables instead: one test per method, with one line per case that contains the input, the call, the expected result and a short description of the case.

### Assertions

- Take expected values from the documentation or compute them independently, never from what the code returns. When the code contradicts the documentation, or a value looks wrong, report it as a suspected bug instead of adopting the value.
- Assert an effect that can be observed from outside, and its content rather than only its presence or number. Assert internal data only where nothing else shows the effect, such as event handlers that a widget must remove from the window or document.
- Use `assert.equal` or `assert.deepEqual` rather than `assert.ok` with a comparison, so that a failure shows the actual value. Add a message to each assertion if a test has several of them.
- Before asserting that something asynchronous did not happen, wait for a later effect of the same input that proves that it would have happened by then, not just for some time.

### Test data and shared state

- Keep the setup to what the behaviour needs. Put setup that several tests share into a helper function, but show the values that the expected result depends on in the test itself.
- A test does not depend on what an earlier test left behind. It creates its own elements in `container`, removes elements that a widget has moved out of it, and restores changed globals (such as `console.warn` or the document language) in `finally`.
- Plugin registrations cannot be undone, so each test registers its own plugin with a unique name and selector. A test with a lasting effect on all others comes last in its file, with a comment that says so.

### When to add tests

- A bugfix comes with a test that fails without the fix.
- New or changed behaviour of a public member comes with tests, including boundary values, empty collections and other input that the documentation mentions.
- After changing a script or a test, run the tests and state the result. Before a release, run them with all combinations of `-Min` and `-SingleFile` in all browsers.
