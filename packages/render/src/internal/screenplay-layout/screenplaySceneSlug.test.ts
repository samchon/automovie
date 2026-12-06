import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { screenplaySceneSlug } from "./screenplaySceneSlug";

test("joins the scene fields into an uppercase screenplay slug", () => {
  assert.equal(
    screenplaySceneSlug({ interiorExterior: "INT", location: "Old hall", timeOfDay: "night" }),
    "INT. OLD HALL - NIGHT",
  );
});
