// Test each method with all supported kinds of arguments

test("Constructor", () => {
	checkRgb(new Color(""), {r:0, g:0, b:0, a:0}, "empty string");
	checkRgb(new Color("f80"), {r:0xff, g:0x88, b:0, a:1}, "unprefixed 3-char hex string");
	checkRgb(new Color("f803"), {r:0xff, g:0x88, b:0, a:0.2}, "unprefixed 4-char hex string");
	checkRgb(new Color("ff8000"), {r:0xff, g:0x80, b:0, a:1}, "unprefixed 6-char hex string");
	checkRgb(Color("ff8000"), {r:0xff, g:0x80, b:0, a:1}, "unprefixed 6-char hex string, without new");
	checkRgb(new Color("ff800030"), {r:0xff, g:0x80, b:0, a:0.19}, "unprefixed 8-char hex string");
	checkRgb(new Color("#f80"), {r:0xff, g:0x88, b:0, a:1}, "prefixed 3-char hex string");
	checkRgb(new Color("#f803"), {r:0xff, g:0x88, b:0, a:0.2}, "prefixed 4-char hex string");
	checkRgb(new Color("#ff8000"), {r:0xff, g:0x80, b:0, a:1}, "prefixed 6-char hex string");
	checkRgb(new Color("#ff800030"), {r:0xff, g:0x80, b:0, a:0.19}, "prefixed 8-char hex string");
	checkRgb(new Color("rgb(1, 2, 3)"), {r:1, g:2, b:3, a:1}, "rgb() string");
	checkRgb(new Color("rgb(1, 2, 3, 0.5)"), {r:1, g:2, b:3, a:0.5}, "rgb() string with alpha");
	checkRgb(new Color("rgba(1, 2, 3, 0.5)"), {r:1, g:2, b:3, a:0.5}, "rgba() string");
	checkRgb(new Color("hsl(180, 100%, 50%)"), {r:0, g:255, b:255, a:1}, "hsl() string");
	checkRgb(new Color("hsl(180, 100%, 50%, 0.5)"), {r:0, g:255, b:255, a:0.5}, "hsl() string with alpha");
	checkRgb(new Color("hsla(180, 100%, 50%, 0.5)"), {r:0, g:255, b:255, a:0.5}, "hsla() string");
	checkRgb(new Color("red"), {r:255, g:0, b:0, a:1}, "string 'red'");
	checkRgb(new Color("transparent"), {r:0, g:0, b:0, a:0}, "string 'transparent'");
	checkRgb(new Color(0xff8000), {r:0xff, g:0x80, b:0, a:1}, "RGB integer");
	checkRgb(new Color(0x30ff8000), {r:0xff, g:0x80, b:0, a:0.188}, "ARGB integer");
	checkRgb(new Color(0xfeff8000), {r:0xff, g:0x80, b:0, a:0.996}, "32-bit ARGB integer");
	checkRgb(new Color(0xffff8000), {r:0xff, g:0x80, b:0, a:1}, "32-bit ARGB integer with alpha 1");
	checkRgb(new Color([1, 2, 3]), {r:1, g:2, b:3, a:1}, "RGB array");
	checkRgb(new Color([1, 2, 3, 0.5]), {r:1, g:2, b:3, a:0.5}, "RGBA array");
	checkRgb(new Color({r:1, g:2, b:3}), {r:1, g:2, b:3, a:1}, "RGB object");
	checkRgb(new Color({r:1, g:2, b:3, a:0.5}), {r:1, g:2, b:3, a:0.5}, "RGBA object");

	let {h, s, l, a} = new Color({h:180, s:1, l:0.5});
	assert.deepEqual({h, s, l, a}, {h:180, s:1, l:0.5, a:1}, "HSL object");
});

test("toString", () => {
	assert.equal(new Color(0xff8000).toString(), 0xffff8000 + "", "integer");
	assert.equal(new Color("#ff8000").toString(), "#ff8000", "HTML string");
	assert.equal(new Color("#ff800030").toString(), "#ff800030", "HTML string with alpha");
	assert.equal(new Color("rgb(1, 2, 3)").toString(), "rgb(1, 2, 3)", "rgb() string");
	assert.equal(new Color("rgba(1, 2, 3, 0.5)").toString(), "rgb(1, 2, 3, 0.5)", "rgba() string");
	assert.equal(new Color("rgba(1, 2, 3, 1)").toString(), "rgb(1, 2, 3)", "rgba() string with alpha 1");
	assert.equal(new Color("hsl(120, 100%, 50%)").toString(), "hsl(120, 100%, 50%)", "hsl() string");
	assert.equal(new Color("hsla(120, 100%, 50%, 0.5)").toString(), "hsl(120, 100%, 50%, 0.5)", "hsla() string");
	assert.equal(new Color(" HSL(120, 100%, 50%)").toString(), "hsl(120, 100%, 50%)", "upper-case string with white-space");
	assert.equal(new Color("hsl(0, 100%, 50%)").lighten(0.5).toString(), "hsl(0, 100%, 75%)", "processed color");
});

describe("Formatting methods", () => {
	test("toArray", () => {
		assert.deepEqual(new Color("#010203").toArray(), [1, 2, 3], "opaque");
		assert.deepEqual(new Color("rgb(0, 255, 0, 0.5)").toArray(), [0, 255, 0, 0.5], "with alpha");
		let array = [1, 2, 3, 0.123];
		assert.deepEqual(new Color(array).toArray(), array, "same as passed to the constructor");
	});

	test("toCSS", () => {
		assert.equal(new Color("#ff0000").toCSS(), "rgb(255, 0, 0)", "opaque");
		assert.equal(new Color("hsl(120, 100%, 50%, 0.5)").toCSS(), "rgb(0, 255, 0, 0.5)", "with alpha");
		assert.equal(new Color("#ff0000").toCSS(true), "rgb(255 0 0)", "space-separated");
		assert.equal(new Color("rgb(1, 2, 3, 0.5)").toCSS(true), "rgb(1 2 3 / 0.5)", "space-separated with alpha");
	});

	test("toCSSHSL", () => {
		assert.equal(new Color("#ff0000").toCSSHSL(), "hsl(0, 100%, 50%)", "opaque");
		assert.equal(new Color("hsl(120, 100%, 50%, 0.5)").toCSSHSL(), "hsl(120, 100%, 50%, 0.5)", "with alpha");
		assert.equal(new Color("#0000ff").toCSSHSL(true), "hsl(240 100% 50%)", "space-separated");
		assert.equal(new Color("rgb(0, 0, 255, 0.5)").toCSSHSL(true), "hsl(240 100% 50% / 0.5)", "space-separated with alpha");
		let color = new Color("red");
		color.toCSSHSL();
		assert.equal(color.h, undefined, "does not add HSL values to the color");
	});

	test("toHTML", () => {
		assert.equal(new Color("rgb(255, 0, 10)").toHTML(), "#ff000a", "opaque");
		assert.equal(new Color("rgb(0, 255, 0, 0.5)").toHTML(), "#00ff0080", "with alpha");
		assert.equal(new Color("rgb(0, 0, 0, 0)").toHTML(), "#00000000", "transparent");
	});

	test("toHTML with a component that is rounded up to two digits", () => {
		// 0.061 * 255 = 15.555
		assert.equal(new Color([255, 0, 0, 0.061]).toHTML(), "#ff000010");
	});

	test("toIntARGB", () => {
		assert.equal(new Color("#ff0000").toIntARGB(), 0xffff0000, "opaque");
		assert.equal(new Color("rgb(0, 255, 0, 0.5)").toIntARGB(), 0x8000ff00, "with alpha");
		assert.equal(new Color("rgb(1, 2, 3, 0)").toIntARGB(), 0x00010203, "transparent");
	});
});

describe("Update methods", () => {
	test("updateHSL", () => {
		let getHSL = value => {
			let {h, s, l} = new Color(value).updateHSL();
			return [h, s, l];
		};
		assert.deepEqual(getHSL([255, 0, 0]), [0, 1, 0.5], "red");
		assert.deepEqual(getHSL([0, 255, 0]), [120, 1, 0.5], "green");
		assert.deepEqual(getHSL([0, 0, 255]), [240, 1, 0.5], "blue");
		assert.deepEqual(getHSL([255, 0, 255]), [300, 1, 0.5], "magenta");
		assert.deepEqual(getHSL([255, 255, 255]), [0, 0, 1], "white");
		assert.deepEqual(getHSL([0, 0, 0]), [0, 0, 0], "black");
		let color = new Color("red");
		assert.equal(color.updateHSL(), color, "returns this");
	});

	test("updateRGB", () => {
		let getColor = (h, s, l) => new Color({h, s, l}).updateRGB();
		checkRgb(getColor(0, 1, 0.5), {r:255, g:0, b:0, a:1}, "red");
		checkRgb(getColor(120, 1, 0.5), {r:0, g:255, b:0, a:1}, "green");
		checkRgb(getColor(240, 1, 0.5), {r:0, g:0, b:255, a:1}, "blue");
		checkRgb(getColor(360, 1, 0.5), {r:255, g:0, b:0, a:1}, "hue 360");
		checkRgb(getColor(50, 0, 1), {r:255, g:255, b:255, a:1}, "white");
		checkRgb(getColor(0, 1, 0.75), {r:255, g:128, b:128, a:1}, "light red");
		let color = new Color({h:0, s:1, l:0.5});
		assert.equal(color.updateRGB(), color, "returns this");
	});
});

describe("Processing methods", () => {
	test("do not change the original color", () => {
		let color = new Color([200, 100, 50, 0.5]);
		let original = JSON.stringify(color);
		color.alpha(1);
		color.blendWith("blue", 0.5, true);
		color.blendWithHSL("blue", 0.5, true);
		color.complement();
		color.darken(0.5);
		color.gray();
		color.invert();
		color.lighten(0.5);
		color.text();
		assert.equal(JSON.stringify(color), original);
	});

	test("do not change the other color", () => {
		let other = new Color("white");
		let original = JSON.stringify(other);
		new Color("red").blendWith(other, 0.5);
		new Color("red").blendWithHSL(other, 0.5);
		assert.equal(JSON.stringify(other), original);
	});

	test("alpha", () => {
		checkRgb(new Color([1, 2, 3]).alpha(0.5), {r:1, g:2, b:3, a:0.5}, "normal value");
		checkRgb(new Color([1, 2, 3]).alpha(2), {r:1, g:2, b:3, a:1}, "too big value");
		checkRgb(new Color([1, 2, 3]).alpha(-1), {r:1, g:2, b:3, a:0}, "negative value");
	});

	test("blendWith", () => {
		let black = new Color("black");
		// The alpha value is unset unless it is included
		let a = undefined;
		checkRgb(black.blendWith("white", 0), {r:0, g:0, b:0, a}, "ratio 0");
		checkRgb(black.blendWith("white", 0.5), {r:128, g:128, b:128, a}, "ratio 0.5");
		checkRgb(black.blendWith("white", 1), {r:255, g:255, b:255, a}, "ratio 1");
		checkRgb(black.blendWith(new Color("red"), 0.25), {r:64, g:0, b:0, a}, "Color instance");
		assert.equal(black.blendWith("white", 0.5).toCSS(), "rgb(128, 128, 128)", "formatted");
		let transparent = new Color([0, 0, 0, 0]);
		checkRgb(transparent.blendWith("white", 0.25), {r:64, g:64, b:64, a}, "without alpha");
		checkRgb(transparent.blendWith("white", 0.25, true), {r:64, g:64, b:64, a:0.25}, "with alpha");
	});

	test("blendWith updates the HSL values only if they were set", () => {
		let color = new Color("red");
		assert.equal(color.blendWith("black", 0.5).h, undefined, "unset");
		color.updateHSL();
		let {h, s} = color.blendWith("black", 0.5);
		assert.deepEqual([h, s], [0, 1], "set");
	});

	test("blendWithHSL", () => {
		let red = new Color("red");
		// The alpha value is unset unless it is included
		let a = undefined;
		checkRgb(red.blendWithHSL("blue", 0), {r:255, g:0, b:0, a}, "ratio 0");
		checkRgb(red.blendWithHSL("blue", 1), {r:0, g:0, b:255, a}, "ratio 1");
		checkRgb(red.blendWithHSL("blue", 0.5), {r:255, g:0, b:255, a}, "short path");
		checkRgb(red.blendWithHSL("blue", 0.5, false, true), {r:0, g:255, b:0, a}, "long path");
		checkRgb(new Color("blue").blendWithHSL("red", 0.5), {r:255, g:0, b:255, a}, "short path reversed");
		checkRgb(new Color("blue").blendWithHSL("red", 0.5, false, true), {r:0, g:255, b:0, a}, "long path reversed");
		checkRgb(new Color("white").blendWithHSL("red", 0.5), {r:255, g:128, b:128, a}, "without saturation");
		checkRgb(new Color([255, 0, 0, 0]).blendWithHSL("red", 0.25, true), {r:255, g:0, b:0, a:0.25}, "with alpha");
		assert.equal(red.blendByHueWith, red.blendWithHSL, "alias");
	});

	test("complement", () => {
		checkRgb(new Color([255, 0, 0, 0.5]).complement(), {r:0, g:255, b:255, a:0.5}, "red");
		checkRgb(new Color("blue").complement(), {r:255, g:255, b:0, a:1}, "blue");
		checkRgb(new Color("white").complement(), {r:255, g:255, b:255, a:1}, "white");
	});

	test("darken", () => {
		checkRgb(new Color("red").darken(0), {r:255, g:0, b:0, a:1}, "factor 0");
		checkRgb(new Color([255, 0, 0, 0.5]).darken(0.5), {r:128, g:0, b:0, a:0.5}, "factor 0.5");
		checkRgb(new Color("red").darken(1), {r:0, g:0, b:0, a:1}, "factor 1");
	});

	test("gray", () => {
		checkRgb(new Color([100, 100, 200, 0.5]).gray(), {r:111, g:111, b:111, a:0.5}, "color");
		checkRgb(new Color("white").gray(), {r:255, g:255, b:255, a:1}, "white");
		assert.equal(Color.prototype.grey, Color.prototype.gray, "alias");
	});

	test("invert", () => {
		checkRgb(new Color([1, 2, 3, 0.5]).invert(), {r:254, g:253, b:252, a:0.5}, "color");
		checkRgb(new Color("black").invert(), {r:255, g:255, b:255, a:1}, "black");
	});

	test("isDark", () => {
		assert.equal(new Color("black").isDark(), true, "black");
		assert.equal(new Color("blue").isDark(), true, "blue");
		assert.equal(new Color("yellow").isDark(), false, "yellow");
		assert.equal(new Color([143, 143, 143]).isDark(), true, "darkest gray below the threshold");
		assert.equal(new Color([144, 144, 144]).isDark(), false, "gray at the threshold");
	});

	test("lighten", () => {
		checkRgb(new Color("red").lighten(0), {r:255, g:0, b:0, a:1}, "factor 0");
		checkRgb(new Color([255, 0, 0, 0.5]).lighten(0.5), {r:255, g:128, b:128, a:0.5}, "factor 0.5");
		checkRgb(new Color("red").lighten(1), {r:255, g:255, b:255, a:1}, "factor 1");
	});

	test("text", () => {
		checkRgb(new Color([0, 0, 255, 0.5]).text(), {r:255, g:255, b:255, a:1}, "dark color");
		checkRgb(new Color("yellow").text(), {r:0, g:0, b:0, a:1}, "light color");
	});
});

describe("description", () => {
	const colors = {
		transparent: "transparent",
		black: "#000000",
		white: "#ffffff",
		red: "#ff0000",
		yellow: "#ffff00",
		green: "#00ff00",
		blue: "#0000ff",
		brown: "#804000",
		"dark green": "#006000",
		"light blue": "#a0a0ff",
		"pale red": "#b06060",
		grey: "#808080"
	};

	test("in English", () => {
		for (let name in colors) {
			assert.equal(new Color(colors[name]).description("en"), name, colors[name]);
		}
		assert.equal(new Color("red").description("xx"), "red", "unsupported language");
	});

	test("in American English", () => {
		assert.equal(new Color("#808080").description("en-US"), "gray", "different name");
		assert.equal(new Color("#ff0000").description("en-US"), "red", "common name");
		assert.equal(new Color("#ff0000").description("en-us"), "red", "common name in lower-case language");
	});

	test("in German", () => {
		assert.equal(new Color("#000000").description("de"), "schwarz", "black");
		assert.equal(new Color("#006000").description("de"), "dunkelgr\u00fcn", "dark green");
	});

	test("in the document language", () => {
		let originalLanguage = document.documentElement.lang;
		try {
			document.documentElement.lang = "de";
			assert.equal(new Color("red").description(), "rot");
		}
		finally {
			document.documentElement.lang = originalLanguage;
		}
	});
});

// Checks the RGB and alpha values of a Color instance.
function checkRgb(color, expected, message) {
	assert.ok(color instanceof Color, message + ", is a Color");
	let {r, g, b, a} = color;
	assert.deepEqual({r, g, b, a}, expected, message);
}
