import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { preparePointHumanLink } from "./preparePointHumanLink";

describe("preparePointHumanLink", async () => {
  const body = await humanFixtureBody("m-average");

  test("interpolates along the longest child axis when face is omitted and builds right-handed surface frames on collider faces", () => {
    const readUpperArm = preparePointHumanLink(body, "leftUpperArm");
    const childEnd =
      body.bones[AutoMovieEngineBoneIndex.leftLowerArm]!.rest.translation;

    const midAxis = readUpperArm(0.5, undefined);
    assert.ok(
      vclose(
        midAxis.position,
        AutoMovieEngineVector3.scale(childEnd, 0.5),
        1e-12,
      ),
    );
    assert.deepEqual(midAxis.rotation, { x: 0, y: 0, z: 0, w: 1 });

    const front = readUpperArm(0.5, "front");
    const back = readUpperArm(0.5, "back");
    assert.ok(front.position.z > midAxis.position.z);
    assert.ok(back.position.z < midAxis.position.z);

    for (const face of [front, back, readUpperArm(0.5, "left"), readUpperArm(0.5, "right")]) {
      const x = AutoMovieEngineQuaternion.rotateVector(face.rotation, { x: 1, y: 0, z: 0 });
      const y = AutoMovieEngineQuaternion.rotateVector(face.rotation, { x: 0, y: 1, z: 0 });
      const z = AutoMovieEngineQuaternion.rotateVector(face.rotation, { x: 0, y: 0, z: 1 });
      assert.ok(nclose(AutoMovieEngineVector3.length(x), 1, 1e-9));
      assert.ok(nclose(AutoMovieEngineVector3.length(y), 1, 1e-9));
      assert.ok(nclose(AutoMovieEngineVector3.length(z), 1, 1e-9));
      assert.ok(nclose(AutoMovieEngineVector3.dot(x, y), 0, 1e-9));
      assert.ok(nclose(AutoMovieEngineVector3.dot(y, z), 0, 1e-9));
      assert.ok(vclose(AutoMovieEngineVector3.cross(y, z), x, 1e-9));
    }
  });
});
