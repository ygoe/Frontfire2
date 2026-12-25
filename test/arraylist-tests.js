// Test each method with all supported kinds of arguments (except thisArg)

test("ArrayList.range", () => {
	checkJson(ArrayList.range(1, 5).array, "[1,2,3,4,5]", "without step");
	checkJson(ArrayList.range(2, 3, 2).array, "[2,4,6]", "with step");
	checkJson(ArrayList.range(10, 5, -2).array, "[10,8,6,4,2]", "with negative step");
});

test("Constructor and array property", () => {
	checkJson(ArrayList().array, "[]", "without argument");
	checkJson(ArrayList([1, 2]).array, "[1,2]", "with argument");
	let list = new ArrayList(3);
	checkJson(list.array, "[null,null,null]", "with integer argument, content");
	assert.equal(list.array.length, 3, "with integer argument, length");
	let nodeList = document.childNodes;
	list = new ArrayList(nodeList);
	assert.notEqual(list.array, nodeList, "with iterable argument");
});

describe("Properties", () => {
	test("length", () => {
		check([], a => a.L.length, 0, "empty array");
		check([1, 2], a => a.L.length, 2, "non-empty array");
	});

	test("first", () => {
		check([], a => a.L.first, undefined, "empty array");
		check([1, 2], a => a.L.first, 1, "non-empty array");
		check([], a => a.L.first = 4, 4, [4], "setter with empty array");
		check([1, 2], a => a.L.first = 4, 4, [4, 2], "setter with non-empty array");
	});

	test("second", () => {
		check([], a => a.L.second, undefined, "empty array");
		check([1, 2, 3], a => a.L.second, 2, "non-empty array");
		check([], a => a.L.second = 4, 4, [null, 4], "setter with empty array");
		check([1, 2], a => a.L.second = 4, 4, [1, 4], "setter with non-empty array");
	});

	test("last", () => {
		check([], a => a.L.last, undefined, "empty array");
		check([1, 2], a => a.L.last, 2, "non-empty array");
		check([1, 2, 3], a => a.L.last = 4, 4, [1, 2, 4], "setter with non-empty array");
	});
});

describe("Item retrieval methods", () => {
	test("aggregate", () => {
		check([], a => a.L.aggregate((a, b) => 2 * a + b), undefined, "empty array without initialValue");
		check([1, 2, 3], a => a.L.aggregate((a, b) => 2 * a + b), 11, "non-empty array without initialValue");
		check([], a => a.L.aggregate(0, (a, b) => 2 * a + b), 0, "empty array with initialValue");
		check([1, 2, 3], a => a.L.aggregate(10, (a, b) => 2 * a + b), 91, "non-empty array with initialValue");
	});

	test("aggregateReversed", () => {
		check([], a => a.L.aggregateReversed((a, b) => 2 * a + b), undefined, "empty array without initialValue");
		check([1, 2, 3], a => a.L.aggregateReversed((a, b) => 2 * a + b), 17, "non-empty array without initialValue");
		check([], a => a.L.aggregateReversed(0, (a, b) => 2 * a + b), 0, "empty array with initialValue");
		check([1, 2, 3], a => a.L.aggregateReversed(10, (a, b) => 2 * a + b), 97, "non-empty array with initialValue");
	});

	test("all", () => {
		check([], a => a.L.all(i => i > 0), true, "empty array");
		check([1, 2], a => a.L.all(i => i > 0), true, "positive items");
		check([-1, -2], a => a.L.all(i => i > 0), false, "negative items");
		check([1, -2], a => a.L.all(i => i > 0), false, "mixed items");
	});

	test("any", () => {
		check([], a => a.L.any(), false, "empty array without predicate");
		check([1], a => a.L.any(), true, "items without predicate");
		check([], a => a.L.any(i => i > 0), false, "empty array");
		check([1, 2], a => a.L.any(i => i > 0), true, "positive items");
		check([-1, -2], a => a.L.any(i => i > 0), false, "negative items");
		check([1, -2], a => a.L.any(i => i > 0), true, "mixed items");
	});

	test("average", () => {
		check([], a => a.L.average(), undefined, "empty array");
		check([1, 2, 3, 4], a => a.L.average(), 2.5, "without selector");
		check([1, 2, 3, 4], a => a.L.average(i => -i), -2.5, "with selector");
	});

	test("binarySearch", () => {
		check([], a => a.L.binarySearch(2), ~0, "empty array");
		check([1, 2, 5, 7], a => a.L.binarySearch(2), 1, "existing item (1)");
		check([1, 2, 5, 7], a => a.L.binarySearch(-2), ~0, "small non-existing item");
		check([1, 2, 5, 7], a => a.L.binarySearch(10), ~4, "big non-existing item");
		check([1, 2, 5, 7], a => a.L.binarySearch(4), ~2, "middle non-existing item");
		check([1, 2, 5, 7, 8], a => a.L.binarySearch(2), 1, "existing item (2)");
		check([1, 2, 5, 7, 8, 9], a => a.L.binarySearch(2), 1, "existing item (3)");
		check([1, 2, 5, 7, 8, 9, 10], a => a.L.binarySearch(2), 1, "existing item (4)");
		check([1, 2, 5, 7, 8], a => a.L.binarySearch(5), 2, "existing item (5)");
		check([1, 2, 5, 7, 8, 9], a => a.L.binarySearch(5), 2, "existing item (6)");
		check([1, 2, 5, 7, 8, 9, 10], a => a.L.binarySearch(5), 2, "existing item (7)");
		check([{a: 1}, {a: 2}, {a: 5}, {a: 7}], a => a.L.binarySearch({a: 5}, (a, b) => a.a - b.a), 2, "existing item with comparer");
		check([{a: 1}, {a: 2}, {a: 5}, {a: 7}], a => a.L.binarySearch({a: 4}, (a, b) => a.a - b.a), ~2, "middle non-existing item with comparer");
	});

	test("contains", () => {
		check([], a => a.L.contains(0), false, "empty array");
		check([1, 2, 3, 4], a => a.L.contains(3), true, "existing item");
		check([1, 2, 3, 4], a => a.L.contains(0), false, "non-existing item");
		check([1, 2, 3, 4], a => a.L.contains(2, 1), true, "existing item after startIndex");
		check([1, 2, 3, 4], a => a.L.contains(2, 3), false, "non-existing item after startIndex");
	});

	test("count", () => {
		check([], a => a.L.count(), 0, "empty array without predicate");
		check([], a => a.L.count(i => i >= 0), 0, "empty array with predicate");
		check([2, 3, 4], a => a.L.count(), 3, "without predicate");
		check([2, 3, 4], a => a.L.count(i => i > 3), 1, "with predicate");
	});

	test("equals", () => {
		check([], a => a.L.equals([]), true, "empty arrays");
		check([1], a => a.L.equals([]), false, "different lengths");
		check([1], a => a.L.equals([1]), true, "same content");
		check([1, 2], a => a.L.equals([1, "2"]), false, "different types");
		check([1, 2], a => a.L.equals([2, 1]), false, "different order");
		check([2, 1], a => a.L.equals([2, 1].L), true, "same content (as ArrayList)");
	});

	test("find", () => {
		check([], a => a.L.find(i => i >= 2), undefined, "empty array");
		check([1, 2, 3, 2], a => a.L.find(i => i >= 2), 2, "existing item");
		check([1, 2, 3, 2], a => a.L.find(i => i < 0), undefined, "non-existing item");
	});

	test("findIndex", () => {
		check([], a => a.L.findIndex(i => i >= 2), -1, "empty array");
		check([1, 2, 3, 2], a => a.L.findIndex(i => i >= 2), 1, "existing item");
		check([1, 2, 3, 2], a => a.L.findIndex(i => i < 0), -1, "non-existing item");
	});

	test("findLast", () => {
		check([], a => a.L.findLast(i => i >= 2), undefined, "empty array");
		check([1, 2, 3, 2], a => a.L.findLast(i => i >= 2), 2, "existing item");
		check([1, 2, 3, 2], a => a.L.findLast(i => i < 0), undefined, "non-existing item");
	});

	test("findLastIndex", () => {
		check([], a => a.L.findLastIndex(i => i >= 2), -1, "empty array");
		check([1, 2, 3, 2], a => a.L.findLastIndex(i => i >= 2), 3, "existing item");
		check([1, 2, 3, 2], a => a.L.findLastIndex(i => i < 0), -1, "non-existing item");
	});

	test("get", () => {
		check([1, 2, 3], a => a.L.get(1), 2, "positive index");
		check([1, 2, 3, 4], a => a.L.get(-2), 3, "negative index");
	});

	test("indexOf", () => {
		check([], a => a.L.indexOf(2), -1, "empty array");
		check([1, 2, 3, 2], a => a.L.indexOf(2), 1, "existing item");
		check([1, 2, 3, 2], a => a.L.indexOf(-2), -1, "non-existing item");
	});

	test("join", () => {
		check([], a => a.L.join(), "", "empty array");
		check([1], a => a.L.join(), "1", "single item");
		check([1, 2], a => a.L.join(), "1,2", "multiple items");
		check([], a => a.L.join("--"), "", "empty array with separator");
		check([1], a => a.L.join("--"), "1", "single item with separator");
		check([1, 2, 3], a => a.L.join("--"), "1--2--3", "multiple items with separator");
		check([1, 2, 3], a => a.L.join(""), "123", "multiple items with empty separator");
	});

	test("lastIndexOf", () => {
		check([], a => a.L.lastIndexOf(2), -1, "empty array");
		check([1, 2, 3, 2], a => a.L.lastIndexOf(2), 3, "existing item");
		check([1, 2, 3, 2], a => a.L.lastIndexOf(-2), -1, "non-existing item");
	});

	test("max", () => {
		check([], a => a.L.max(), undefined, "empty array");
		check([1, 4, 2], a => a.L.max(), 4, "without selector");
		check([1, 4, 2], a => a.L.max(i => -i), -1, "with selector");
	});

	test("maxBy", () => {
		check([], a => a.L.maxBy(i => i), undefined, "empty array");
		let items = [{x: 1}, {x: 4, first: true}, {x: 4}, {x: 2}];
		check(items, a => a.L.maxBy(i => i.x), items[1], "first item with the maximum value");
		check(items, a => a.L.maxBy(i => -i.x), items[0], "negative values");
		check(["b", "c", "a"], a => a.L.maxBy(i => i), "c", "string values");
	});

	test("min", () => {
		check([], a => a.L.min(), undefined, "empty array");
		check([1, 4, 2], a => a.L.min(), 1, "without selector");
		check([1, 4, 2], a => a.L.min(i => -i), -4, "with selector");
	});

	test("minBy", () => {
		check([], a => a.L.minBy(i => i), undefined, "empty array");
		let items = [{x: 4}, {x: 1, first: true}, {x: 1}, {x: 2}];
		check(items, a => a.L.minBy(i => i.x), items[1], "first item with the minimum value");
		check(items, a => a.L.minBy(i => -i.x), items[0], "negative values");
		check(["b", "c", "a"], a => a.L.minBy(i => i), "a", "string values");
	});

	test("sum", () => {
		check([], a => a.L.sum(), 0, "empty array");
		check([1, 2, 3, 4], a => a.L.sum(), 10, "without selector");
		check([1, 2, 3, 4], a => a.L.sum(i => -i), -10, "with selector");
	});
});

describe("Manipulation methods", () => {
	test("add", () => {
		check([], a => a.L.add(3), "this", [3], "empty array");
		check([1, 2], a => a.L.add(3), "this", [1, 2, 3], "non-empty array");
	});

	test("addRange", () => {
		check([], a => a.L.addRange([]), "this", [], "empty array without new items");
		check([1, 2], a => a.L.addRange([]), "this", [1, 2], "non-empty array without new items");
		check([], a => a.L.addRange([3, 4]), "this", [3, 4], "empty array with new items");
		check([1, 2], a => a.L.addRange([3, 4]), "this", [1, 2, 3, 4], "non-empty array with new items");
		check([1, 2], a => a.L.addRange([3, 4].L), "this", [1, 2, 3, 4], "non-empty array with new items (as ArrayList)");
	});

	test("clear", () => {
		check([], a => a.L.clear(), "this", [], "empty array");
		check([1, 2], a => a.L.clear(), "this", [], "non-empty array");
	});

	test("fill", () => {
		check([], a => a.L.fill(3), "this", [], "empty array");
		check([1, 2], a => a.L.fill(3), "this", [3, 3], "non-empty array");
		check([1, 2, 3, 4, 5], a => a.L.fill(9, 3), "this", [1, 2, 3, 9, 9], "start value");
		check([1, 2, 3, 4, 5], a => a.L.fill(9, -1), "this", [1, 2, 3, 4, 9], "negative start value");
		check([1, 2, 3, 4, 5], a => a.L.fill(9, 2, 2), "this", [1, 2, 9, 9, 5], "start value with count");
		check([1, 2, 3, 4, 5], a => a.L.fill(9, -2, 1), "this", [1, 2, 3, 9, 5], "negative start value with count");
		check([1, 2, 3, 4, 5], a => a.L.fill(9, 2, -2), "this", [1, 2, 9, 4, 5], "start value with negative count");
	});

	test("insert", () => {
		check([], a => a.L.insert(0, 3), "this", [3], "empty array");
		check([1, 2], a => a.L.insert(0, 3), "this", [3, 1, 2], "at beginning");
		check([1, 2], a => a.L.insert(1, 3), "this", [1, 3, 2], "in middle");
		check([1, 2], a => a.L.insert(2, 3), "this", [1, 2, 3], "at end");
		check([1, 2], a => a.L.insert(3, 3), "this", [1, 2, 3], "after end");
		check([1, 2], a => a.L.insert(-1, 3), "this", [1, 3, 2], "negative index");
		check([1, 2], a => a.L.insert(-10, 3), "this", [3, 1, 2], "negative index before start");
	});

	test("insertRange", () => {
		check([], a => a.L.insertRange(0, [3, 4]), "this", [3, 4], "empty array");
		check([1, 2], a => a.L.insertRange(0, [3, 4]), "this", [3, 4, 1, 2], "at beginning");
		check([1, 2], a => a.L.insertRange(1, [3, 4]), "this", [1, 3, 4, 2], "in middle");
		check([1, 2], a => a.L.insertRange(2, [3, 4]), "this", [1, 2, 3, 4], "at end");
		check([1, 2], a => a.L.insertRange(3, [3, 4]), "this", [1, 2, 3, 4], "after end");
		check([1, 2], a => a.L.insertRange(-1, [3, 4]), "this", [1, 3, 4, 2], "negative index");
		check([1, 2], a => a.L.insertRange(-10, [3, 4]), "this", [3, 4, 1, 2], "negative index before start");
	});

	test("remove", () => {
		check([], a => a.L.remove(2), false, [], "empty array");
		check([1, 2], a => a.L.remove(2), true, [1], "existing item");
		check([1, 2], a => a.L.remove(3), false, [1, 2], "non-existing item");
	});

	test("removeAll", () => {
		check([], a => a.L.removeAll(), [], [], "empty array without predicate");
		check([1, 2], a => a.L.removeAll(), [1, 2], [], "non-empty array without predicate");
		check([], a => a.L.removeAll(i => i > 2), [], [], "empty array with predicate");
		check([1, 2, 3, 4], a => a.L.removeAll(i => i > 2), [3, 4], [1, 2], "matching predicate");
		check([1, 2, 3, 4], a => a.L.removeAll(i => i > 10), [], [1, 2, 3, 4], "non-matching predicate");
	});

	test("removeAt", () => {
		check([], a => a.L.removeAt(0), undefined, [], "empty array");
		check([1, 2, 3], a => a.L.removeAt(0), 1, [2, 3], "at beginning");
		check([1, 2, 3], a => a.L.removeAt(2), 3, [1, 2], "at end");
		check([1, 2, 3], a => a.L.removeAt(3), undefined, [1, 2, 3], "after end");
		check([1, 2, 3], a => a.L.removeAt(-1), 3, [1, 2], "negative index");
		check([1, 2, 3], a => a.L.removeAt(-10), 1, [2, 3], "negative index before start");
	});

	test("removeFirst", () => {
		check([], a => a.L.removeFirst(), undefined, [], "empty array");
		check([1, 2, 3], a => a.L.removeFirst(), 1, [2, 3], "non-empty array");
	});

	test("removeLast", () => {
		check([], a => a.L.removeLast(), undefined, [], "empty array");
		check([1, 2, 3], a => a.L.removeLast(), 3, [1, 2], "non-empty array");
	});

	test("removeRange", () => {
		check([], a => a.L.removeRange(0, 2), [], [], "empty array");
		check([1, 2, 3], a => a.L.removeRange(0, 2), [1, 2], [3], "positive count");
		check([1, 2, 3], a => a.L.removeRange(1, 2), [2, 3], [1], "positive start with positive count");
		check([1, 2, 3], a => a.L.removeRange(0, -2), [1], [2, 3], "negative count");
		check([1, 2, 3], a => a.L.removeRange(1, -1), [2], [1, 3], "positive start with negative count");
		check([1, 2, 3], a => a.L.removeRange(-2, 1), [2], [1, 3], "negative start with positive count");
		check([1, 2, 3], a => a.L.removeRange(-2, -1), [2], [1, 3], "negative start with negative count");
		check([1, 2, 3], a => a.L.removeRange(1), [2, 3], [1], "without count");
		check([1, 2, 3, 4], a => a.L.removeRange([1, 3]), [1, 3], [2, 4], "items to remove");
		check([1, 2, 3, 4], a => a.L.removeRange([1, 3].L), [1, 3], [2, 4], "items to remove (as ArrayList)");
	});

	test("replace", () => {
		check([], a => a.L.replace(1, 5), false, [], "empty array");
		check([1, 2, 3], a => a.L.replace(1, 5), true, [5, 2, 3], "existing item");
		check([1, 2, 3], a => a.L.replace(5, 6), false, [1, 2, 3], "non-existing item");
	});

	test("reverse", () => {
		check([], a => a.L.reverse(), "this", [], "empty array");
		check([1, 2, 3], a => a.L.reverse(), "this", [3, 2, 1], "odd length");
		check([1, 2, 3, 4], a => a.L.reverse(), "this", [4, 3, 2, 1], "even length");
	});

	test("set", () => {
		check([], a => a.L.set(0, 1), "this", [1], "empty array");
		check([1, 2], a => a.L.set(0, 9), "this", [9, 2], "non-empty array");
		check([1], a => a.L.set(2, 9), "this", [1, null, 9], "after end");
		check([1, 2], a => a.L.set(-1, 9), "this", [1, 9], "negative index");
		check([1], a => a.L.set(-10, 9), "this", [1], "negative index before start");
	});

	test("shuffle", () => {
		let arr = [1,2,3,4,5,6,7,8,9];
		let orders = new Set();
		for (let i = 0; i < 50; i++) {
			let shuffled = arr.concat().L.shuffle();
			orders.add(JSON.stringify(shuffled.array));
			checkJson(shuffled.sort().array, "[1,2,3,4,5,6,7,8,9]", "items must not change");
		}
		// A few repeated orders are possible by chance
		assert.ok(orders.size > 40, "order must be different each time");
	});

	test("sort", () => {
		check([], a => a.L.sort(), "this", [], "empty array");
		check([1, 3, 14, -2], a => a.L.sort(), "this", [-2, 1, 14, 3], "without comparer");
		check([1, 3, 14, -2], a => a.L.sort((a, b) => Math.abs(a) - Math.abs(b)), "this", [1, -2, 3, 14], "with comparer");
	});

	test("sortBy", () => {
		check([], a => a.L.sortBy(x => x), "this", [], "empty array");
		check([1, 3, 14, -2], a => a.L.sortBy(x => x), "this", [-2, 1, 3, 14], "non-empty array");
		let arr = [{a: 1, b: 5}, {a: 3}, {a: 14}, {a: -2}];
		arr.L.sortBy(x => x.a);
		checkJson(arr, '[{"a":-2},{"a":1,"b":5},{"a":3},{"a":14}]', "key selector");
		arr = [{a: 1, b: 5}, {a: 1, b: 3}, {a: 14, b: 0}, {a: -2}];
		arr.L.sortBy(x => x.a, x => x.b);
		checkJson(arr, '[{"a":-2},{"a":1,"b":3},{"a":1,"b":5},{"a":14,"b":0}]', "multiple key selectors");
		arr = [{a: 1, b: 5}, {a: 1, b: 3}, {a: 1, b: 10}, {a: -2}];
		arr.L.sortBy(x => x.a, -1, x => x.b);
		checkJson(arr, '[{"a":-2},{"a":1,"b":10},{"a":1,"b":5},{"a":1,"b":3}]', "multiple key selectors and switched direction");
	});

	test("sortByDescending", () => {
		check([], a => a.L.sortByDescending(x => x), "this", [], "empty array");
		check([1, 3, 14, -2], a => a.L.sortByDescending(x => x), "this", [14, 3, 1, -2], "non-empty array");
	});

	test("sortByDescendingUseLocale", () => {
		check([], a => a.L.sortByDescendingUseLocale(x => x), "this", [], "empty array");
		check(["a", "\u00e9", "B", "z"], a => a.L.sortByDescendingUseLocale(x => x), "this", ["z", "\u00e9", "B", "a"], "strings");
		check([1, 3, 14, -2], a => a.L.sortByDescendingUseLocale(x => x), "this", [14, 3, 1, -2], "numbers");
		check(["a", null, "b"], a => a.L.sortByDescendingUseLocale(x => x), "this", ["b", "a", null], "null");
	});

	test("sortByUseLocale", () => {
		check([], a => a.L.sortByUseLocale(x => x), "this", [], "empty array");
		check(["z", "\u00e9", "B", "a"], a => a.L.sortByUseLocale(x => x), "this", ["a", "B", "\u00e9", "z"], "strings");
		check([1, 3, 14, -2], a => a.L.sortByUseLocale(x => x), "this", [-2, 1, 3, 14], "numbers");
		check(["b", null, "a"], a => a.L.sortByUseLocale(x => x), "this", ["a", "b", null], "null");
		let arr = [{a: "B", b: 1}, {a: "a", b: 1}, {a: "B", b: 2}];
		arr.L.sortByUseLocale(x => x.a, -1, x => x.b);
		checkJson(arr, '[{"a":"a","b":1},{"a":"B","b":2},{"a":"B","b":1}]', "multiple key selectors and switched direction");
	});

	test("sortNumeric", () => {
		check([], a => a.L.sortNumeric(), "this", [], "empty array");
		check([1, 3, 14, -2], a => a.L.sortNumeric(), "this", [-2, 1, 3, 14], "non-empty array");
	});
});

describe("Copy methods", () => {
	test("chunk", () => {
		check([], a => a.L.chunk(3), [], "empty array");
		check([1, 2, 3, 4, 5, 6], a => a.L.chunk(3), [[1, 2, 3], [4, 5, 6]], "aligned array");
		check([1, 2, 3, 4], a => a.L.chunk(3), [[1, 2, 3], [4]], "unaligned array");
		check([1, 2, 3, 4, 5, 6], a => a.L.chunk(3, "a"), [[1, 2, 3], [4, 5, 6]], "aligned array with pad");
		check([1, 2, 3, 4], a => a.L.chunk(3, "a"), [[1, 2, 3], [4, "a", "a"]], "unaligned array with pad");
		let chunks = [1, 2].L.chunk(1);
		assert.ok(chunks.first instanceof ArrayList, "inner array is an ArrayList");
	});

	test("concat", () => {
		check([], a => a.L.concat(), [], "empty array without second array");
		check([], a => a.L.concat([]), [], "empty array with empty second array");
		check([], a => a.L.concat([1, 2]), [1, 2], "empty array with non-empty second array");
		check([1, 2], a => a.L.concat(), [1, 2], "non-empty array without second array");
		check([1, 2], a => a.L.concat([]), [1, 2], "non-empty array with empty second array");
		check([1, 2], a => a.L.concat([3, 4]), [1, 2, 3, 4], "non-empty array with non-empty second array");
		check([1, 2], a => a.L.concat([3, 4].L), [1, 2, 3, 4], "non-empty array with non-empty second array (as ArrayList)");
		check([1, 2], a => a.L.concat([3, 4], []), [1, 2, 3, 4], "non-empty array with empty third array");
		check([1, 2], a => a.L.concat([3, 4], [5, 6]), [1, 2, 3, 4, 5, 6], "non-empty array with non-empty third array");
		check([1, 2], a => a.L.concat([3, 4], [5, 6].L), [1, 2, 3, 4, 5, 6], "non-empty array with non-empty third array (as ArrayList)");
	});

	test("clone", () => {
		check([], a => a.L.clone(), [], "empty array");
		check([1, 2], a => a.L.clone(), [1, 2], "non-empty array");
	});

	test("cycle", () => {
		check([], a => a.L.cycle(0), [], "empty array");
		check([], a => a.L.cycle(10), [], "empty array with count");
		check([1, 2, 3], a => a.L.cycle(0), [], "count 0");
		check([1, 2, 3], a => a.L.cycle(2), [1, 2], "count less than length");
		check([1, 2, 3], a => a.L.cycle(3), [1, 2, 3], "count equal to length");
		check([1, 2, 3], a => a.L.cycle(10), [1, 2, 3, 1, 2, 3, 1, 2, 3, 1], "count greater than length");
		check([1, 2, 3], a => a.L.cycle(-2), [], "negative count");
	});

	test("flat", () => {
		check([], a => a.L.flat(), [], "empty array");
		check([1, 2], a => a.L.flat(), [1, 2], "flat array");
		check([1, [2, 3]], a => a.L.flat(), [1, 2, 3], "1-nested array");
		check([1, [2, [3, 4]]], a => a.L.flat(), [1, 2, [3, 4]], "2-nested array");
		check([1, [2, [3, 4]]], a => a.L.flat(2), [1, 2, 3, 4], "2-nested array and depth 2");
		check([1, [2, [3, [4, 5]]]], a => a.L.flat(2), [1, 2, 3, [4, 5]], "3-nested array and depth 2");
	});

	test("getRange", () => {
		check([], a => a.L.getRange(0), [], "empty array with positive start without count");
		check([1, 2, 3], a => a.L.getRange(1), [2, 3], "non-empty array with positive start without count");
		check([], a => a.L.getRange(0, 2), [], "empty array with positive start with positive count");
		check([1, 2, 3, 4], a => a.L.getRange(1, 2), [2, 3], "non-empty array with positive start with positive count");
		check([], a => a.L.getRange(-2), [], "empty array with negative start without count");
		check([1, 2, 3, 4], a => a.L.getRange(-2), [3, 4], "non-empty array with negative start without count");
		check([], a => a.L.getRange(-2, 2), [], "empty array with negative start with positive count");
		check([1, 2, 3, 4], a => a.L.getRange(-3, 2), [2, 3], "non-empty array with negative start with positive count");
		check([], a => a.L.getRange(-2, -2), [], "empty array with negative start with negative count");
		check([1, 2, 3, 4], a => a.L.getRange(-3, -2), [2], "non-empty array with negative start with negative count");
	});

	test("groupBy", () => {
		let arr = [1,2,3,4,5,6,7];
		let groups = arr.L.groupBy(i => i % 2);
		assert.ok(groups instanceof Map, "result is a Map");
		assert.equal(groups.size, 2, "number of entries");
		assert.ok(groups.get(0) instanceof ArrayList, "key 0 is an ArrayList");
		assert.ok(groups.get(1) instanceof ArrayList, "key 1 is an ArrayList");
		checkJson(groups.get(0), "[2,4,6]", "key 0");
		checkJson(groups.get(1), "[1,3,5,7]", "key 1");
		checkJson(arr, "[1,2,3,4,5,6,7]", "source array must not change");
		groups = arr.L.groupBy(i => i % 2, i => -i);
		checkJson(groups.get(0), "[-2,-4,-6]", "element selector, key 0");
		checkJson(groups.get(1), "[-1,-3,-5,-7]", "element selector, key 1");
	});

	test("innerJoin", () => {
		check(
			[],
			a => a.L.innerJoin(
				[{id2: 1, y: "11"}, {id2: 2, y: "22"}, {id2: 3, y: "33"}],
				(a, b) => a.id === b.id2),
			[],
			"empty array");
		check(
			[{id: 1, b: "1"}, {id: 2, b: "2"}, {id: 3, b: "3"}],
			a => a.L.innerJoin(
				[{id2: 1, y: "11"}, {id2: 2, y: "22"}, {id2: 3, y: "33"}],
				(a, b) => a.id === b.id2),
			[{id: 1, b: "1", id2: 1, y: "11"}, {id: 2, b: "2", id2: 2, y: "22"}, {id: 3, b: "3", id2: 3, y: "33"}],
			"array (1)");
		check(
			[{id: 1, b: "1"}, {id: 2, b: "2"}, {id: 3, b: "3"}],
			a => a.L.innerJoin(
				[{id2: 1, y: "11"}, {id2: 1, y: "12"}, {id2: 3, y: "33"}, {id2: 4, y: "44"}],
				(a, b) => a.id === b.id2),
			[{id: 1, b: "1", id2: 1, y: "11"}, {id: 1, b: "1", id2: 1, y: "12"}, {id: 3, b: "3", id2: 3, y: "33"}],
			"array (2)");
		check(
			[{id: 1, b: "1"}, {id: 2, b: "2"}, {id: 3, b: "3"}],
			a => a.L.innerJoin(
				[{id2: 1, y: "11"}, {id2: 2, y: "22"}, {id2: 3, y: "33"}],
				(a, b) => a.id === b.id2,
				(a, b) => ({ id: a.id, name: b.y })),
			[{id: 1, name: "11"}, {id: 2, name: "22"}, {id: 3, name: "33"}],
			"selector");
		check(
			[{id: 1, b: "1"}, {id: 2, b: "2"}, {id: 3, b: "3"}],
			a => a.L.innerJoin([{id2: 1, y: "11"}, {id2: 2, y: "22"}]),
			[{id: 1, b: "1", id2: 1, y: "11"}, {id: 1, b: "1", id2: 2, y: "22"},
			{id: 2, b: "2", id2: 1, y: "11"}, {id: 2, b: "2", id2: 2, y: "22"},
			{id: 3, b: "3", id2: 1, y: "11"}, {id: 3, b: "3", id2: 2, y: "22"}],
			"without constraint (cross join)");
	});

	test("leftJoin", () => {
		check(
			[],
			a => a.L.leftJoin(
				[{id2: 1, y: "11"}, {id2: 2, y: "22"}, {id2: 3, y: "33"}],
				(a, b) => a.id === b.id2),
			[],
			"empty array");
		check(
			[{id: 1, b: "1"}, {id: 2, b: "2"}, {id: 3, b: "3"}],
			a => a.L.leftJoin(
				[{id2: 1, y: "11"}, {id2: 2, y: "22"}, {id2: 3, y: "33"}],
				(a, b) => a.id === b.id2),
			[{id: 1, b: "1", id2: 1, y: "11"}, {id: 2, b: "2", id2: 2, y: "22"}, {id: 3, b: "3", id2: 3, y: "33"}],
			"array (1)");
		check(
			[{id: 1, b: "1"}, {id: 2, b: "2"}, {id: 3, b: "3"}],
			a => a.L.leftJoin(
				[{id2: 1, y: "11"}, {id2: 1, y: "12"}, {id2: 3, y: "33"}, {id2: 4, y: "44"}],
				(a, b) => a.id === b.id2),
			[{id: 1, b: "1", id2: 1, y: "11"}, {id: 1, b: "1", id2: 1, y: "12"}, {id: 2, b: "2"}, {id: 3, b: "3", id2: 3, y: "33"}],
			"array (2)");
	});

	test("orderBy", () => {
		check([], a => a.L.orderBy(x => x), [], "empty array");
		check([1, 3, 14, -2], a => a.L.orderBy(x => x), [-2, 1, 3, 14], "non-empty array");
		let arr = [{a: 1, b: 5}, {a: 3}, {a: 14}, {a: -2}];
		arr = arr.L.orderBy(x => x.a).array;
		checkJson(arr, '[{"a":-2},{"a":1,"b":5},{"a":3},{"a":14}]', "key selector");
		arr = [{a: 1, b: 5}, {a: 1, b: 3}, {a: 14, b: 0}, {a: -2}];
		arr = arr.L.orderBy(x => x.a, x => x.b).array;
		checkJson(arr, '[{"a":-2},{"a":1,"b":3},{"a":1,"b":5},{"a":14,"b":0}]', "multiple key selectors");
		arr = [{a: 1, b: 5}, {a: 1, b: 3}, {a: 1, b: 10}, {a: -2}];
		arr = arr.L.orderBy(x => x.a, -1, x => x.b).array;
		checkJson(arr, '[{"a":-2},{"a":1,"b":10},{"a":1,"b":5},{"a":1,"b":3}]', "multiple key selectors and switched direction");
	});

	test("orderByDescending", () => {
		check([], a => a.L.orderByDescending(x => x), [], "empty array");
		check([1, 3, 14, -2], a => a.L.orderByDescending(x => x), [14, 3, 1, -2], "non-empty array");
	});

	test("orderByDescendingUseLocale", () => {
		check([], a => a.L.orderByDescendingUseLocale(x => x), [], "empty array");
		check(["a", "\u00e9", "B", "z"], a => a.L.orderByDescendingUseLocale(x => x), ["z", "\u00e9", "B", "a"], "strings");
		check([1, 3, 14, -2], a => a.L.orderByDescendingUseLocale(x => x), [14, 3, 1, -2], "numbers");
	});

	test("orderByUseLocale", () => {
		check([], a => a.L.orderByUseLocale(x => x), [], "empty array");
		check(["z", "\u00e9", "B", "a"], a => a.L.orderByUseLocale(x => x), ["a", "B", "\u00e9", "z"], "strings");
		check([1, 3, 14, -2], a => a.L.orderByUseLocale(x => x), [-2, 1, 3, 14], "numbers");
	});

	test("outerJoin", () => {
		check(
			[],
			a => a.L.outerJoin(
				[{id2: 1, y: "11"}, {id2: 2, y: "22"}, {id2: 3, y: "33"}],
				(a, b) => a.id === b.id2),
			[{id2: 1, y: "11"}, {id2: 2, y: "22"}, {id2: 3, y: "33"}],
			"empty array");
		check(
			[{id: 1, b: "1"}, {id: 2, b: "2"}, {id: 3, b: "3"}],
			a => a.L.outerJoin(
				[{id2: 1, y: "11"}, {id2: 2, y: "22"}, {id2: 3, y: "33"}],
				(a, b) => a.id === b.id2),
			[{id: 1, b: "1", id2: 1, y: "11"}, {id: 2, b: "2", id2: 2, y: "22"}, {id: 3, b: "3", id2: 3, y: "33"}],
			"array (1)");
		check(
			[{id: 1, b: "1"}, {id: 2, b: "2"}, {id: 3, b: "3"}],
			a => a.L.outerJoin(
				[{id2: 1, y: "11"}, {id2: 1, y: "12"}, {id2: 3, y: "33"}, {id2: 4, y: "44"}],
				(a, b) => a.id === b.id2),
			[{id: 1, b: "1", id2: 1, y: "11"}, {id: 1, b: "1", id2: 1, y: "12"}, {id: 2, b: "2"}, {id: 3, b: "3", id2: 3, y: "33"}, {id2: 4, y: "44"}],
			"array (2)");
	});

	test("rearrange", () => {
		check([], a => a.L.rearrange(x => x), [], "empty array");
		check([1, 2, 3], a => a.L.rearrange(x => x), [1, 2, 3], "identity mapping");
		check([1, 2, 3, 4], a => a.L.rearrange(x => (x % 2) * 2 + Math.floor(x / 2)), [1, 3, 2, 4], "non-identity mapping");
		check([1, 2, 3, 4], a => a.L.rearrange(x => 0), [4], "constant mapping");
	});

	test("repeat", () => {
		check([], a => a.L.repeat(0), [], "empty array with count 0");
		check([], a => a.L.repeat(1), [], "empty array with count 1");
		check([], a => a.L.repeat(2), [], "empty array with count 2");
		check([1, 2], a => a.L.repeat(0), [], "non-empty array with count 0");
		check([1, 2], a => a.L.repeat(1), [1, 2], "non-empty array with count 1");
		check([1, 2], a => a.L.repeat(2), [1, 2, 1, 2], "non-empty array with count 2");
	});

	test("reversed", () => {
		check([], a => a.L.reversed(), [], "empty array");
		check([1, 2, 3], a => a.L.reversed(), [3, 2, 1], "odd length");
		check([1, 2, 3, 4], a => a.L.reversed(), [4, 3, 2, 1], "even length");
	});

	test("select", () => {
		check([], a => a.L.select(i => i > 0), [], "empty array");
		check([1, -2, 3], a => a.L.select(i => i > 0), [true, false, true], "non-empty array");
	});

	test("selectManyRecursive", () => {
		let arr = [
			{ name: "a" },
			{ name: "b", children: [
				{ name: "b1" }
			] },
			{ name: "c", children: [
				{ name: "c1" },
				{ name: "c2", children: [
					{ name: "c2a" }
				] }
			] },
			{ name: "d", children: [] }
		];
		check([], a => a.L.selectManyRecursive(i => i.children), [], "empty array");
		check([1, 2, 3], a => a.L.selectManyRecursive(i => i.children), [1, 2, 3], "array of values");
		check(arr, a => a.L.selectManyRecursive(i => i.children).select(i => i.name), ["a", "b", "b1", "c", "c1", "c2", "c2a", "d"], "array of objects");
	});

	test("skip", () => {
		check([], a => a.L.skip(0), [], "empty array with count 0");
		check([1, 2, 3], a => a.L.skip(0), [1, 2, 3], "non-empty array with count 0");
		check([], a => a.L.skip(2), [], "empty array with count 2");
		check([1, 2, 3, 4], a => a.L.skip(2), [3, 4], "non-empty array with count 2");
	});

	test("skipLast", () => {
		check([], a => a.L.skipLast(0), [], "empty array with count 0");
		check([1, 2, 3], a => a.L.skipLast(0), [1, 2, 3], "non-empty array with count 0");
		check([], a => a.L.skipLast(2), [], "empty array with count 2");
		check([1, 2, 3, 4], a => a.L.skipLast(2), [1, 2], "non-empty array with count 2");
	});

	test("skipWhile", () => {
		check([], a => a.L.skipWhile(i => i < 3), [], "empty array");
		check([3, 4, 1], a => a.L.skipWhile(i => i < 3), [3, 4, 1], "non-empty array (1)");
		check([1, 2, 3, 4, 1], a => a.L.skipWhile(i => i < 3), [3, 4, 1], "non-empty array (2)");
	});

	test("take", () => {
		check([], a => a.L.take(0), [], "empty array with count 0");
		check([1, 2, 3], a => a.L.take(0), [], "non-empty array with count 0");
		check([], a => a.L.take(2), [], "empty array with count 2");
		check([1, 2, 3, 4], a => a.L.take(2), [1, 2], "non-empty array with count 2");
	});

	test("takeAfter", () => {
		check([], a => a.L.takeAfter(2), [], "empty array");
		check([1, 2, 3, 4, 1, 2], a => a.L.takeAfter(2), [3, 4, 1, 2], "non-empty array");
	});

	test("takeBefore", () => {
		check([], a => a.L.takeBefore(2), [], "empty array");
		check([1, 2, 3, 4, 1, 2], a => a.L.takeBefore(2), [1], "non-empty array");
	});

	test("takeEvery", () => {
		check([], a => a.L.takeEvery(1), [], "empty array");
		check([1, 2, 3], a => a.L.takeEvery(1), [1, 2, 3], "step 1");
		check([1, 2, 3, 4, 5, 6], a => a.L.takeEvery(2), [1, 3, 5], "step 2");
		check([1, 2, 3, 4, 5, 6], a => a.L.takeEvery(2, undefined, 2), [1, 3], "step 2 with count 2");
		check([1, 2, 3, 4, 5, 6], a => a.L.takeEvery(2, 1), [2, 4, 6], "step 2 with start 1");
		check([1, 2, 3, 4, 5, 6], a => a.L.takeEvery(2, 1, 2), [2, 4], "step 2 with start 1 with count 2");
	});

	test("takeLast", () => {
		check([], a => a.L.takeLast(0), [], "empty array with count 0");
		check([1, 2, 3], a => a.L.takeLast(0), [], "non-empty array with count 0");
		check([], a => a.L.takeLast(2), [], "empty array with count 2");
		check([1, 2, 3, 4], a => a.L.takeLast(2), [3, 4], "non-empty array with count 2");
	});

	test("takeWhile", () => {
		check([], a => a.L.takeWhile(i => i < 3), [], "empty array");
		check([3, 4, 1], a => a.L.takeWhile(i => i < 3), [], "non-empty array (1)");
		check([1, 2, 3, 4, 1], a => a.L.takeWhile(i => i < 3), [1, 2], "non-empty array (2)");
	});

	test("toArray", () => {
		assert.deepEqual([1,2,3].L.toArray(), [1, 2, 3], "flat array");
		assert.deepEqual([1,[2],[3,4].L].L.toArray(), [1, [2], [3, 4]], "nested arrays");
	});

	test("toMap", () => {
		let arr = [1,2,3];
		let map = arr.L.toMap(item => -item);
		assert.deepEqual(map, new Map([[-1, 1], [-2, 2], [-3, 3]]), "keySelector");
		checkJson(arr, "[1,2,3]", "source array must not change");
		map = arr.L.toMap((item, i) => i);
		assert.deepEqual(map, new Map([[0, 1], [1, 2], [2, 3]]), "index-keySelector");

		let expected = new Map([["a", 1], ["b", 2], ["c", 3]]);
		arr = [["a",1],["b",2],["c",3]];
		assert.deepEqual(arr.L.toMap(), expected, "without keySelector");
		arr = [{key:"a",value:1},{key:"b",value:2},{key:"c",value:3}];
		map = arr.L.toMap(item => item.key, item => item.value);
		assert.deepEqual(map, expected, "keySelector and valueSelector");
		map = arr.L.toMap("key", "value");
		assert.deepEqual(map, expected, "string-keySelector and string-valueSelector");
	});

	test("toObject", () => {
		let arr = [1,2,3];
		checkJson(arr.L.toObject(item => -item), '{"-1":1,"-2":2,"-3":3}', "keySelector");
		checkJson(arr, "[1,2,3]", "source array must not change");
		checkJson(arr.L.toObject((item, i) => i), '{"0":1,"1":2,"2":3}', "index-keySelector");

		const expected = '{"a":1,"b":2,"c":3}';
		arr = [["a",1],["b",2],["c",3]];
		checkJson(arr.L.toObject(), expected, "without keySelector");
		arr = [{key:"a",value:1},{key:"b",value:2},{key:"c",value:3}];
		let obj = arr.L.toObject(item => item.key, item => item.value);
		checkJson(obj, expected, "keySelector and valueSelector");
		obj = arr.L.toObject("key", "value");
		checkJson(obj, expected, "string-keySelector and string-valueSelector");
	});

	test("transpose", () => {
		check([], a => a.L.transpose(), [], "empty array");
		check([[1, 2, 3]], a => a.L.transpose(), [[1], [2], [3]], "single array");
		check([[1, 2, 3].L], a => a.L.transpose(), [[1], [2], [3]], "single array (as ArrayList)");
		check([[1, 2, 3], [11, 12, 13]], a => a.L.transpose(), [[1, 11], [2, 12], [3, 13]], "multiple arrays");
		check([[1, 2, 3].L, [11, 12, 13].L], a => a.L.transpose(), [[1, 11], [2, 12], [3, 13]], "multiple arrays (as ArrayList)");
		check([[1, 2, 3], [11, 12]], a => a.L.transpose(), [[1, 11], [2, 12], [3, undefined]], "arrays of different length");
		check([1, 2, 3, 4], a => a.L.transpose(2), [1, 3, 2, 4], "flat array and chunk size 2");
		check([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], a => a.L.transpose(3), [1, 4, 7, 10, 13, 2, 5, 8, 11, 14, 3, 6, 9, 12, 15], "flat array and chunk size 3");
		check([1, 2, 3, 4, 5, 6, 7], a => a.L.transpose(3), [1, 4, 7, 2, 5, undefined, 3, 6], "flat array and chunk size 3 and uneven length");
	});

	test("where", () => {
		check([], a => a.L.where(i => i > 0), [], "empty array");
		check([1, -2, 3], a => a.L.where(i => i > 0), [1, 3], "non-empty array");
	});
});

describe("Set methods", () => {
	test("distinct", () => {
		check([], a => a.L.distinct(), [], "empty array");
		check([1, 2, 3], a => a.L.distinct(), [1, 2, 3], "distinct array");
		check([2, 3, 2, 3, 1], a => a.L.distinct(), [2, 3, 1], "non-distinct array");
	});

	test("except", () => {
		check([], a => a.L.except([]), [], "empty array");
		check([1, 2, 3, 3], a => a.L.except([]), [1, 2, 3], "empty other array");
		check([1, 2, 3, 3], a => a.L.except([3, 4, 5]), [1, 2], "non-empty other array");
		check([1, 2, 3, 3], a => a.L.except([3, 4, 5].L), [1, 2], "non-empty other array (as ArrayList)");
	});

	test("intersect", () => {
		check([], a => a.L.intersect([]), [], "empty array");
		check([1, 2, 3, 3], a => a.L.intersect([]), [], "empty other array");
		check([1, 2, 3, 3], a => a.L.intersect([3, 4, 5, 1]), [1, 3], "non-empty other array");
		check([1, 2, 3, 3], a => a.L.intersect([3, 4, 5, 1].L), [1, 3], "non-empty other array (as ArrayList)");
	});

	test("isSubsetOf", () => {
		check([], a => a.L.isSubsetOf([]), true, "empty arrays");
		check([1], a => a.L.isSubsetOf([]), false, "non-empty array and empty other array");
		check([], a => a.L.isSubsetOf([1]), true, "empty array and non-empty other array");
		check([1, 2], a => a.L.isSubsetOf([1, 2]), true, "equal entries");
		check([1], a => a.L.isSubsetOf([1, 2]), true, "less entries");
		check([1], a => a.L.isSubsetOf([1, 2].L), true, "less entries (as ArrayList)");
		check([1, 2, 3], a => a.L.isSubsetOf([1, 2]), false, "more entries");
		check([1, 3], a => a.L.isSubsetOf([1, 2]), false, "additional entries");
	});

	test("isSupersetOf", () => {
		check([], a => a.L.isSupersetOf([]), true, "empty arrays");
		check([1], a => a.L.isSupersetOf([]), true, "non-empty array and empty other array");
		check([], a => a.L.isSupersetOf([1]), false, "empty array and non-empty other array");
		check([1, 2], a => a.L.isSupersetOf([1, 2]), true, "equal entries");
		check([1], a => a.L.isSupersetOf([1, 2]), false, "less entries");
		check([1, 2, 3], a => a.L.isSupersetOf([1, 2]), true, "more entries");
		check([1, 2, 3], a => a.L.isSupersetOf([1, 2].L), true, "more entries (as ArrayList)");
		check([1, 3], a => a.L.isSupersetOf([1, 2]), false, "additional entries");
	});

	test("setEquals", () => {
		check([], a => a.L.setEquals([]), true, "empty arrays");
		check([1], a => a.L.setEquals([]), false, "different lengths");
		check([1], a => a.L.setEquals([1]), true, "same content");
		check([1, 2], a => a.L.setEquals([1, "2"]), false, "different types");
		check([1, 2], a => a.L.setEquals([2, 1]), true, "different order");
		check([1, 2], a => a.L.setEquals([2, 1].L), true, "different order (as ArrayList)");
		check([1, 2, 2], a => a.L.setEquals([2, 1]), true, "non-unique items (1)");
		check([1, 2], a => a.L.setEquals([2, 2, 1]), true, "non-unique items (2)");
		check([1, 2], a => a.L.setEquals([2, 1, 3]), false, "different sets");
	});

	test("symmetricDifference", () => {
		check([], a => a.L.symmetricDifference([]), [], "empty array");
		check([1, 2, 3, 1], a => a.L.symmetricDifference([]), [1, 2, 3], "empty other array");
		check([1, 2, 3, 1], a => a.L.symmetricDifference([3, 4, 5, 1]), [2, 4, 5], "non-empty other array");
		check([1, 2, 3, 1], a => a.L.symmetricDifference([3, 4, 5, 1].L), [2, 4, 5], "non-empty other array (as ArrayList)");
	});

	test("union", () => {
		check([], a => a.L.union([]), [], "empty arrays");
		check([1, 2, 3, 3], a => a.L.union([]), [1, 2, 3], "non-empty array and empty other array");
		check([], a => a.L.union([1, 2, 2, 3]), [1, 2, 3], "empty array and non-empty other array");
		check([2, 3, 3], a => a.L.union([3, 4, 5, 1, 5]), [2, 3, 4, 5, 1], "non-empty array and non-empty other array");
		check([2, 3, 3], a => a.L.union([3, 4, 5, 1, 5].L), [2, 3, 4, 5, 1], "non-empty array and non-empty other array (as ArrayList)");
	});
});

describe("Void methods", () => {
	test("forEach", () => {
		let arr = [];
		check([], a => a.L.forEach(i => arr.push(i * 2)), "this", "empty array");
		checkJson(arr, "[]", "result with empty array");
		arr = [];
		check([1, 2, 3], a => a.L.forEach(i => arr.push(i * 2)), "this", "non-empty array");
		checkJson(arr, "[2,4,6]", "result with non-empty array");
	});
});

describe("Conversion", () => {
	test("toJSON", () => {
		assert.equal(JSON.stringify([].L), "[]", "empty array");
		assert.equal(JSON.stringify({ list: [1, [2].L].L }), '{"list":[1,[2]]}', "nested");
	});

	test("toString", () => {
		assert.equal([].L.toString(), "", "empty array");
		assert.equal(`${[1, "a", 2].L}`, "1,a,2", "non-empty array");
	});
});

test("Iterator", () => {
	let arr = [];
	for (let item of ArrayList()) {
		arr.push(item);
	}
	checkJson(arr, "[]", "for/of loop with empty array");
	arr = [];
	for (let item of ArrayList([1, 2, 3])) {
		arr.push(item);
	}
	checkJson(arr, "[1,2,3]", "for/of loop with non-empty array");
});

// Checks the return value of a function that is called with an array, and the array afterwards.
//
// result: (any) The expected return value. An array stands for an ArrayList with these items, and
//   "this" for an ArrayList that wraps the passed array.
// newArray: (array) The expected content of the passed array after the call. If this parameter is
//   left out, the array must not be changed.
function check(array, fn, result, newArray, message) {
	// newArray parameter is optional
	if (typeof newArray === "string") {
		message = newArray;
		newArray = undefined;
	}

	// Backup original array
	const originalArray = JSON.stringify(array);

	const ret = fn(array);
	if (Array.isArray(result)) {
		assert.ok(ret instanceof ArrayList, message + ", return value is an ArrayList");
		checkJson(ret.array, JSON.stringify(result), message + ", return value");
	}
	else if (result === "this") {
		// Should actually test for the same ArrayList instance but that is only created in fn()
		// so we don't have it here. We just compare its internal array instead, it must be the
		// same, too.
		assert.ok(ret.array === array, message + ", return value wraps the same array");
	}
	else {
		assert.equal(ret, result, message + ", return value");
	}

	if (newArray) {
		checkJson(array, JSON.stringify(newArray), message + ", array after the call");
	}
	else {
		checkJson(array, originalArray, message + ", array must not change");
	}
}

// Checks the JSON representation of a value. It does not distinguish an ArrayList from an array,
// or undefined and empty items from null.
function checkJson(value, expectedJson, message) {
	assert.equal(JSON.stringify(value), expectedJson, message);
}
