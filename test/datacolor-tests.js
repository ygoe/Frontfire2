test("getColor", () => {
	assert.equal(DataColor.getColor("red", "f0"), "hsl(5, 85%, 55%)", "light theme by default");
	assert.equal(DataColor.getColor("red", "b0", false), "hsl(5, 85%, 96%)", "light theme");
	assert.equal(DataColor.getColor("red", "b0", true), "hsl(5, 65%, 14%)", "dark theme");
	assert.equal(DataColor.getColor("unknown", "f0"), undefined, "unknown color");
});

test("all colors are defined for all types and themes", () => {
	for (let id of DataColor.getColorIds()) {
		for (let type of ["f0", "f1", "f2", "b0", "b1", "b2"]) {
			for (let isDark of [false, true]) {
				let color = DataColor.getColor(id, type, isDark);
				assert.ok(/^hsl\(\d+, \d+%, \d+%\)$/.test(color), `${id} ${type} ${isDark}: ${color}`);
			}
		}
	}
});

test("getColorIds", () => {
	assert.deepEqual(
		DataColor.getColorIds(),
		["red", "orange", "yellow", "olive", "green", "cyan", "blue", "darkblue", "purple", "pink"]);
});

test("getFreeColor", () => {
	assert.equal(DataColor.getFreeColor(5, "f0"), "hsl(5, 85%, 55%)", "hue of a palette color");
	assert.equal(DataColor.getFreeColor(17.5, "f0"), "hsl(17.5, 90%, 55%)", "between two colors");
	assert.equal(DataColor.getFreeColor(342.5, "f0"), "hsl(342.5, 82.5%, 57.5%)", "after the last color");
	assert.equal(DataColor.getFreeColor(365, "b0", true), "hsl(5, 65%, 14%)", "hue above 360, dark theme");
	assert.equal(DataColor.getFreeColor(-355, "f0"), "hsl(5, 85%, 55%)", "negative hue");
});

test("getFreeHue", () => {
	assert.equal(DataColor.getFreeHue(0), 5, "start");
	assert.equal(DataColor.getFreeHue(0.05), 17.5, "between two colors");
	assert.equal(DataColor.getFreeHue(0.95), 342.5, "after the last color");
	assert.equal(DataColor.getFreeHue(1), 5, "end");
	assert.equal(DataColor.getFreeHue(-1), 5, "invalid value");
});

test("getName", () => {
	assert.equal(DataColor.getName("green", "en"), "Green", "English");
	assert.equal(DataColor.getName("green", "de"), "Gr\u00fcn", "German");
	assert.equal(DataColor.getName("green", "xx"), "Green", "unsupported language");
	let originalLanguage = document.documentElement.lang;
	try {
		document.documentElement.lang = "de";
		assert.equal(DataColor.getName("green"), "Gr\u00fcn", "document language");
	}
	finally {
		document.documentElement.lang = originalLanguage;
	}
	for (let id of DataColor.getColorIds()) {
		assert.ok(DataColor.getName(id, "en") && DataColor.getName(id, "de"), `${id} has all names`);
	}
});

test("isPrimary", () => {
	assert.deepEqual(
		DataColor.getColorIds().filter(id => DataColor.isPrimary(id)),
		["red", "yellow", "green", "blue", "purple"],
		"primary colors");
	assert.equal(DataColor.isPrimary("orange"), false, "other color");
	assert.equal(DataColor.isPrimary("unknown"), undefined, "unknown color");
});

test("parse", () => {
	assert.deepEqual(DataColor.parse("red-1"), ["red", "f1"], "default type prefix");
	assert.deepEqual(DataColor.parse("darkblue-0", "f"), ["darkblue", "f0"], "foreground");
	assert.deepEqual(DataColor.parse("red-2", "b"), ["red", "b2"], "background");
	["", "red", "red-3", "red-", "Red-1", " red-1", "unknown-1", "#ff0000", 1, null, undefined].forEach(value => {
		assert.equal(DataColor.parse(value), null, `invalid value ${JSON.stringify(value)}`);
	});
});

test("parse does not accept names of built-in object members", () => {
	assert.equal(DataColor.parse("constructor-1"), null);
});

test("parseGetColor", () => {
	assert.equal(DataColor.parseGetColor("red-0"), "hsl(5, 85%, 55%)", "foreground by default");
	assert.equal(DataColor.parseGetColor("red-0", "b", true), "hsl(5, 65%, 14%)", "background, dark theme");
	assert.equal(DataColor.parseGetColor("#ff0000"), null, "invalid value");
});
