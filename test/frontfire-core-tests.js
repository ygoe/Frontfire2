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

	test("childNodes", ({ container }) => {
		let childNodes = F(html).appendTo(container).childNodes;
		assert.equal(childNodes.length, 6, "length");
		assert.equal(childNodes.get(0).textContent, "text1", "index 0");
		assert.equal(childNodes.get(1).textContent, "span1a", "index 1");
		assert.equal(childNodes.get(5).textContent, "span2b", "index 5");
	});

	test("children", ({ container }) => {
		let children = F(html).appendTo(container).children;
		assert.equal(children.length, 4, "length");
		assert.equal(children.get(0).textContent, "span1a", "index 0");
		assert.equal(children.get(3).textContent, "span2b", "index 3");
	});

	test("nodeNameLower", ({ container }) => {
		assert.equal(F(html).appendTo(container).nodeNameLower, "div");
	});
});

describe("Collection management", () => {
	// Creates a collection of a single div element with the text "1".
	function createCollection(container) {
		return F("<div><span>1</span></div>").appendTo(container);
	}

	test("add", ({ container }) => {
		let div = createCollection(container);
		div.add("<span>2</span>");
		assert.equal(div.textContent, "12", "HTML string");
		div.add(F("<span>3</span>").first);
		assert.equal(div.textContent, "123", "Node");
	});

	test("addRange", ({ container }) => {
		let div = createCollection(container);
		div.addRange("<span>2</span><span>3</span>");
		assert.equal(div.textContent, "123", "HTML string");
	});

	test("insert", ({ container }) => {
		let div = createCollection(container);
		div.addRange("<span>2</span><span>3</span>");
		div.insert(2, "<span>4</span>");
		assert.equal(div.textContent, "1243", "HTML string");
		div.insert(3, F("<span>5</span>").first);
		assert.equal(div.textContent, "12453", "Node");
	});

	test("insertRange", ({ container }) => {
		let div = createCollection(container);
		div.addRange("<span>2</span><span>3</span>");
		div.insertRange(2, "<span>4</span><span>5</span>");
		assert.equal(div.textContent, "12453", "HTML string");
	});
});

describe("Node selection", () => {
	test("queryFocusable", ({ container }) => {
		container.innerHTML = `
			<button id="button">x</button>
			<button disabled>x</button>
			<button style="visibility: hidden;">x</button>
			<input id="input">
			<input style="display: none;">
			<fieldset disabled><input></fieldset>
			<fieldset><select id="select"></select></fieldset>
			<a id="link" href="#">x</a>
			<span>x</span>`;
		let ids = F(container).queryFocusable().toArray().map(n => n.id);
		assert.deepEqual(ids, ["button", "input", "select", "link"]);
	});

	test("queryFocusable with tabindex and other focusable elements", ({ container }) => {
		container.innerHTML = `
			<div id="tabindex" tabindex="0">x</div>
			<div tabindex="-1">x</div>
			<button tabindex="-1">x</button>
			<a href="#" tabindex="-1">x</a>
			<a>x</a>
			<a id="anchor" tabindex="0">x</a>
			<div id="editable" contenteditable="true">x</div>
			<div contenteditable="false">x</div>
			<iframe id="iframe"></iframe>`;
		let ids = F(container).queryFocusable().toArray().map(n => n.id);
		assert.deepEqual(ids, ["tabindex", "anchor", "editable", "iframe"]);
	});

	test("queryFocusable with image maps", ({ container }) => {
		container.innerHTML = `
			<img usemap="#test-map" alt="x" style="display: block; width: 20px; height: 20px;">
			<map name="test-map"><area id="used" href="#" shape="default" alt="x"></map>
			<map name="unused-map"><area id="unused" href="#" shape="default" alt="x"></map>`;
		let ids = F(container).queryFocusable().toArray().map(n => n.id);
		assert.deepEqual(ids, ["used"]);
	});
});

describe("DOM manipulation", () => {
	// Creates a div element with the specified content.
	function createDiv(container, html) {
		return F(`<div>${html}</div>`).appendTo(container);
	}

	test("after", ({ container }) => {
		let div = createDiv(container, "<span>1</span>");
		let span = div.firstChild;
		span.F.after("4");
		span.F.after(F("<span>2</span><span>3</span>"));
		assert.equal(div.textContent, "1234");
	});

	test("append", ({ container }) => {
		let div = createDiv(container, "");
		div.append("1");
		div.append("<span>2</span>");
		div.append(F("<span>3</span><span>4</span>"));
		assert.equal(div.textContent, "1234");
	});

	test("appendTo", ({ container }) => {
		let div = createDiv(container, "1");
		F("<span>2</span>").appendTo(div);
		F("<span>3</span><span>4</span>").appendTo(div);
		assert.equal(div.textContent, "1234");
	});

	test("before", ({ container }) => {
		let div = createDiv(container, "<span>4</span>");
		let span = div.firstChild;
		span.F.before("1");
		span.F.before(F("<span>2</span><span>3</span>"));
		assert.equal(div.textContent, "1234");
	});

	test("empty", ({ container }) => {
		let div = createDiv(container, "text<span>span</span>");
		div.empty();
		assert.equal(div.textContent, "");
	});

	test("insertAfter", ({ container }) => {
		let div = createDiv(container, "<span>1</span><span>x</span>");
		let span = div.firstChild;
		let span2 = div.lastChild;
		F("<span>4</span>").insertAfter(span);
		assert.equal(div.textContent, "14x", "single target");
		// Clones the nodes for the second target
		F("<span>2</span><span>3</span>").insertAfter(F([span.first, span2.first]));
		assert.equal(div.textContent, "1234x23", "multiple targets");
	});

	test("insertBefore", ({ container }) => {
		let div = createDiv(container, "<span>4</span>");
		let span = div.firstChild;
		F("<span>1</span>").insertBefore(span);
		F("<span>2</span><span>3</span>").insertBefore(span);
		assert.equal(div.textContent, "1234");
	});

	test("prepend", ({ container }) => {
		let div = createDiv(container, "");
		div.prepend("1");
		div.prepend("<span>3</span><span>2</span>");
		div.prepend(F("<span>5</span><span>4</span>"));
		assert.equal(div.textContent, "54321");
	});

	test("prependTo", ({ container }) => {
		let div = createDiv(container, "4");
		F("<span>3</span>").prependTo(div);
		F("<span>1</span><span>2</span>").prependTo(div);
		assert.equal(div.textContent, "1234");
	});

	test("remove", ({ container }) => {
		let div = createDiv(container, "text<span>span</span>");
		div.first.querySelector("span").F.remove();
		assert.equal(div.textContent, "text");
	});
});
