// Test each method with all supported kinds of arguments (except thisArg)

// TODO:
// test case results:
// - string
// - number
// - bool
// - Node
// - Nodes
// - this
// - browser-specific info (no evaluation, just display)
// document changes:
// - added/removed/moved/cloned Nodes
// - changed styles
// - changed classes
// - changed attributes
// - events

describe("Node properties", () => {
	const html =
		"<div>text1<span>span1a</span><span>span1b</span></div>" +
		"<div>text2<span>span2a</span><span>span2b</span></div>";

	test("childNodes returns the child nodes of all selected nodes", ({ container }) => {
		let divs = F(html).appendTo(container);

		let childNodes = divs.childNodes;

		assert.deepEqual(
			childNodes.toArray().map(n => n.textContent),
			["text1", "span1a", "span1b", "text2", "span2a", "span2b"]);
	});

	test("children returns the child elements of all selected nodes", ({ container }) => {
		let divs = F(html).appendTo(container);

		let children = divs.children;

		assert.deepEqual(
			children.toArray().map(n => n.textContent),
			["span1a", "span1b", "span2a", "span2b"]);
	});

	test("nodeNameLower returns the name in lower case", ({ container }) => {
		let divs = F(html).appendTo(container);

		assert.equal(divs.nodeNameLower, "div");
	});
});

describe("Collection management", () => {
	// Creates a collection of three nodes with the texts "1", "2" and "3".
	function createCollection() {
		return F("<span>1</span><span>2</span><span>3</span>");
	}

	test("add appends a node from an HTML string", () => {
		let collection = createCollection();

		collection.add("<span>4</span>");

		assert.equal(collection.textContent, "1234");
	});

	test("add appends a Node", () => {
		let collection = createCollection();
		let node = F("<span>4</span>").first;

		collection.add(node);

		assert.equal(collection.textContent, "1234");
		assert.equal(collection.last, node, "same node");
	});

	test("addRange appends all nodes from an HTML string", () => {
		let collection = createCollection();

		collection.addRange("<span>4</span><span>5</span>");

		assert.equal(collection.textContent, "12345");
	});

	test("insert adds a node from an HTML string at the index", () => {
		let collection = createCollection();

		collection.insert(2, "<span>4</span>");

		assert.equal(collection.textContent, "1243");
	});

	test("insert adds a Node at the index", () => {
		let collection = createCollection();
		let node = F("<span>4</span>").first;

		collection.insert(2, node);

		assert.equal(collection.textContent, "1243");
		assert.equal(collection.get(2), node, "same node");
	});

	test("insertRange adds all nodes from an HTML string at the index", () => {
		let collection = createCollection();

		collection.insertRange(2, "<span>4</span><span>5</span>");

		assert.equal(collection.textContent, "12453");
	});
});

describe("queryFocusable", () => {
	// Returns the IDs of the focusable elements in the HTML code.
	function getFocusableIds(container, html) {
		container.innerHTML = html;
		return F(container).queryFocusable().toArray().map(n => n.id);
	}

	test("finds enabled and visible form controls and links", ({ container }) => {
		let ids = getFocusableIds(container, `
			<button id="button">x</button>
			<button disabled>x</button>
			<button style="visibility: hidden;">x</button>
			<input id="input">
			<input style="display: none;">
			<fieldset disabled><input></fieldset>
			<fieldset><select id="select"></select></fieldset>
			<a id="link" href="#">x</a>
			<span>x</span>`);

		assert.deepEqual(ids, ["button", "input", "select", "link"]);
	});

	test("finds elements that are focusable through an attribute", ({ container }) => {
		let ids = getFocusableIds(container, `
			<div id="tabindex" tabindex="0">x</div>
			<a>x</a>
			<a id="anchor" tabindex="0">x</a>
			<div id="editable" contenteditable="true">x</div>
			<div contenteditable="false">x</div>`);

		assert.deepEqual(ids, ["tabindex", "anchor", "editable"]);
	});

	test("finds iframes", ({ container }) => {
		let ids = getFocusableIds(container, `<iframe id="iframe"></iframe>`);

		assert.deepEqual(ids, ["iframe"]);
	});

	test("ignores elements with a negative tabindex", ({ container }) => {
		let ids = getFocusableIds(container, `
			<div tabindex="-1">x</div>
			<button tabindex="-1">x</button>
			<a href="#" tabindex="-1">x</a>`);

		assert.deepEqual(ids, []);
	});

	test("finds the areas of image maps that are used", ({ container }) => {
		let ids = getFocusableIds(container, `
			<img usemap="#test-map" alt="x" style="display: block; width: 20px; height: 20px;">
			<map name="test-map"><area id="used" href="#" shape="default" alt="x"></map>
			<map name="unused-map"><area id="unused" href="#" shape="default" alt="x"></map>`);

		assert.deepEqual(ids, ["used"]);
	});
});

describe("DOM manipulation", () => {
	// Creates a div element that contains a span element with the text "x".
	function createElements(container) {
		let div = F("<div><span>x</span></div>").appendTo(container);
		return { div, span: div.firstChild };
	}

	const contents = [
		["text", () => "12"],
		["HTML code", () => "<span>1</span><span>2</span>"],
		["a collection", () => F("<span>1</span><span>2</span>")]
	];
	for (let [name, createContent] of contents) {
		test(`after inserts ${name} after the node`, ({ container }) => {
			let { div, span } = createElements(container);

			span.after(createContent());

			assert.equal(div.textContent, "x12");
		});

		test(`append inserts ${name} at the end of the node`, ({ container }) => {
			let { div } = createElements(container);

			div.append(createContent());

			assert.equal(div.textContent, "x12");
		});

		test(`before inserts ${name} before the node`, ({ container }) => {
			let { div, span } = createElements(container);

			span.before(createContent());

			assert.equal(div.textContent, "12x");
		});

		test(`prepend inserts ${name} at the beginning of the node`, ({ container }) => {
			let { div } = createElements(container);

			div.prepend(createContent());

			assert.equal(div.textContent, "12x");
		});
	}

	const collections = [
		["a single node", "<span>1</span>", "1"],
		["multiple nodes in their order", "<span>1</span><span>2</span>", "12"]
	];
	for (let [name, html, text] of collections) {
		test(`appendTo moves ${name} to the end of the target`, ({ container }) => {
			let { div } = createElements(container);

			F(html).appendTo(div);

			assert.equal(div.textContent, "x" + text);
		});

		test(`insertAfter moves ${name} after the target`, ({ container }) => {
			let { div, span } = createElements(container);

			F(html).insertAfter(span);

			assert.equal(div.textContent, "x" + text);
		});

		test(`insertBefore moves ${name} before the target`, ({ container }) => {
			let { div, span } = createElements(container);

			F(html).insertBefore(span);

			assert.equal(div.textContent, text + "x");
		});

		test(`prependTo moves ${name} to the beginning of the target`, ({ container }) => {
			let { div } = createElements(container);

			F(html).prependTo(div);

			assert.equal(div.textContent, text + "x");
		});
	}

	test("insertAfter clones the nodes for additional targets", ({ container }) => {
		container.innerHTML = "<span>x</span><span>y</span>";

		F("<span>1</span><span>2</span>").insertAfter(F(Array.from(container.children)));

		assert.equal(container.textContent, "x12y12");
	});

	test("empty removes all child nodes", ({ container }) => {
		container.innerHTML = "text<span>span</span>";

		F(container).empty();

		assert.equal(container.childNodes.length, 0);
	});

	test("remove removes the node from its parent", ({ container }) => {
		container.innerHTML = "text<span>span</span>";

		container.querySelector("span").F.remove();

		assert.equal(container.innerHTML, "text");
	});
});
