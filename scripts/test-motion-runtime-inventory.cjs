"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");

const { readMotionRuntimeInventory } = require("./motion-runtime-inventory.cjs");

test("Motions reports both public and inherited runtime routes", () => {
  const inventory = readMotionRuntimeInventory();
  function at(name, access = "value") {
    return inventory.symbols.find((symbol) =>
      symbol.path === name && symbol.access === access,
    );
  }
  assert.equal(inventory.name, "@automovie/motions");
  assert.equal(inventory.entry, "src/index.ts");
  assert.deepEqual(Object.keys(inventory.publishedExports).sort(), [".", "./package.json"]);

  const row = at("AutoMovieMotionHumanActionRow");
  assert.ok(row?.namespace);
  assert.equal(row.callSignatures, 0);
  assert.equal(at("AutoMovieMotionHumanActionRow.of")?.callSignatures, 1);
  assert.ok(at("AutoMovieMotionHumanActionRow.of")?.declarations.some(
    (definition) => definition.file === "src/law/AutoMovieMotionHumanActionRow.ts",
  ));
  assert.equal(at("HumanActionRow"), undefined);

  const chain = at("AutoMovieMotionHumanChain");
  assert.ok(chain?.constructSignatures);
  assert.ok(at("AutoMovieMotionHumanChain.subject")?.callSignatures);
  assert.ok(inventory.symbols.some((symbol) =>
    symbol.access === "value" &&
    symbol.path.startsWith("AutoMovieMotionHumanChain.") &&
    symbol.path.endsWith(".walk") &&
    symbol.inherited &&
    symbol.declarations.some((definition) =>
      definition.file === "src/chain/AutoMovieMotionHumanChainTravel.ts",
    ),
  ));

  const nested = at("AutoMovieMotionHumanDress.Sheath");
  assert.ok(nested?.namespace);
  assert.equal(nested.callSignatures, 0);
  assert.ok(at("AutoMovieMotionHumanDress.Sheath.stage")?.callSignatures);
  assert.ok(at("AutoMovieMotionHumanDress.Sheath.draw")?.callSignatures);
  assert.equal(at("HumanSheath"), undefined);

  // A public value has one call form: no namespace with runtime members is
  // also callable. A function's companion types add no second call form.
  function runtimeMembers(owner) {
    return inventory.symbols.some((symbol) =>
      symbol.access === "value" &&
      symbol.path.startsWith(owner.path + ".") &&
      symbol.path.split(".").length === owner.path.split(".").length + 1,
    );
  }
  assert.deepEqual(
    inventory.symbols
      .filter((symbol) => symbol.access === "value" && symbol.namespace &&
        symbol.callSignatures !== 0 && runtimeMembers(symbol))
      .map((symbol) => symbol.path),
    [],
  );
  // Nested names add a concept instead of repeating the owner's Human wording.
  assert.deepEqual(
    inventory.symbols
      .filter((symbol) => symbol.access === "value" &&
        symbol.path.split(".").slice(1).some((part) => /^Human[A-Z]/.test(part)))
      .map((symbol) => symbol.path),
    [],
  );
  for (const route of [
    "AutoMovieMotionHumanBody.create",
    "AutoMovieMotionHumanContinuation.compile",
    "AutoMovieMotionHumanObject.apertures",
    "AutoMovieMotionHumanSignature.read",
  ]) {
    assert.ok(at(route)?.callSignatures, route);
  }
  assert.ok(at("AutoMovieMotionHumanVerdicts.IPerformance", "type"));
});
