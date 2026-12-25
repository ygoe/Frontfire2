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
});

test.todo("toCSS");
test.todo("toCSSHSL");
test.todo("toHTML");
test.todo("toIntARGB");
test.todo("toArray");
test.todo("updateHSL");
test.todo("updateRGB");
test.todo("blendWith");
test.todo("blendByHueWith");
test.todo("invert");
test.todo("complement");
test.todo("lighten");
test.todo("darken");
test.todo("alpha");
test.todo("gray");
test.todo("isDark");
test.todo("text");
test.todo("description");

// Checks the RGB and alpha values of a Color instance.
function checkRgb(color, expected, message) {
	assert.ok(color instanceof Color, message + ", is a Color");
	let {r, g, b, a} = color;
	assert.deepEqual({r, g, b, a}, expected, message);
}
