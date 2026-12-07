import assert from "node:assert/strict";
import { test } from "vitest";
import { screenplaySceneSlug } from "./screenplaySceneSlug";

test("joins the scene fields into an uppercase screenplay slug", () => {
  assert.equal(
    screenplaySceneSlug({ interiorExterior: "INT", location: "Old hall", timeOfDay: "night" }),
    "INT. OLD HALL - NIGHT",
  );
});
