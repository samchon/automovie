import { PLAYGROUND_BODIES } from "@automovie/gallery/compute";
import assert from "node:assert/strict";
import { test } from "vitest";

import { resolvePhotoParameters } from "./resolvePhotoParameters";

test("parameter editing keeps absent and explicit clothing separate from public pose verification", async () => {
  const person = Object.values(PLAYGROUND_BODIES).find((body) => body.parameters.appearance);
  assert.ok(person);
  const { head, body, appearance } = person.parameters;
  assert.ok(appearance);
  const baseline = { head, sex: body.anatomy.sex };
  const generated = await resolvePhotoParameters({ baseline });
  if (typeof generated === "string") assert.fail(generated);
  assert.equal(generated.parameters.appearance, undefined);
  const saved = JSON.stringify(generated.parameters);
  const imported = await resolvePhotoParameters(saved);
  if (typeof imported === "string") assert.fail(imported);
  assert.equal(imported.parameters.appearance, undefined);
  for (const bottom of ["none", "briefs", "invalid"]) {
    const underwear = { top: "bra", bottom, color: "#124155" };
    const result = await resolvePhotoParameters(JSON.stringify({
      ...generated.parameters, appearance: { ...appearance, underwear },
    }));
    if (bottom === "invalid") {
      assert.match(typeof result === "string" ? result : result.problem ?? "", /underwear/u);
      if (typeof result !== "string") assert.notEqual(result.parameters.appearance?.underwear?.bottom, bottom);
    } else {
      if (typeof result === "string") assert.fail(result);
      assert.equal(result.problem, undefined);
      assert.deepEqual(result.parameters.appearance?.underwear, underwear);
    }
  }
});
