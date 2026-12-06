import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareCatchBall } from "./prepareCatchBall";

test("places one sphere of the ball's radius at the centre", () => {
  const at = prepareCatchBall("ball-1", 0.11);
  const centre = { x: 1, y: 1.5, z: -2 };
  assert.deepEqual(at(centre), {
    subject: "ball-1",
    part: "ball",
    pose: { position: centre, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    shapes: [
      {
        kind: "sphere",
        id: "ball",
        material: "ball",
        radius: 0.11,
        transform: {
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
    ],
  });
});

test("prepares its shapes once and moves only the pose", () => {
  const at = prepareCatchBall("ball-1", 0.11);
  const first = at({ x: 0, y: 0, z: 0 });
  const second = at({ x: 1, y: 0, z: 0 });
  assert.equal(first.shapes, second.shapes);
  assert.deepEqual(second.pose.position, { x: 1, y: 0, z: 0 });
});
