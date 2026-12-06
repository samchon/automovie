import { sameHoldAnchor } from "./sameHoldAnchor";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

test("matches a site by its entity and name", () => {
  const site = { type: "site", entity: "rope", site: "line" } as const;
  assert.equal(sameHoldAnchor(site, { ...site }), true);
  assert.equal(sameHoldAnchor(site, { ...site, entity: "bar" }), false);
  assert.equal(sameHoldAnchor(site, { ...site, site: "knot" }), false);
  assert.equal(sameHoldAnchor(site, { type: "site", site: "line" }), false);
});

test("matches a surface by the exact point it lies under", () => {
  const surface = { type: "surface", under: { x: 1, y: 0, z: 2 } } as const;
  assert.equal(sameHoldAnchor(surface, { type: "surface", under: { x: 1, y: 0, z: 2 } }), true);
  assert.equal(sameHoldAnchor(surface, { type: "surface", under: { x: 1, y: 0, z: 2 + 1e-12 } }), false);
});

test("never matches a site with a surface", () => {
  const site = { type: "site", entity: "rope", site: "line" } as const;
  const surface = { type: "surface", under: { x: 0, y: 0, z: 0 } } as const;
  assert.equal(sameHoldAnchor(site, surface), false);
  assert.equal(sameHoldAnchor(surface, site), false);
});
