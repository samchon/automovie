import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionTravel } from "../../../primitives/passage/AutoMovieMotionTravel";
import { ORIGIN } from "../../statement/ORIGIN";
import { UNSTATED } from "../../statement/UNSTATED";
import { onPart } from "../../statement/onPart";
import { shifted } from "../../statement/shifted";
import { STAGE_START } from "./STAGE_START";
import { checkGripGap } from "./checkGripGap";
import { movingSphere } from "./movingSphere";
import { playActs } from "./playActs";
import { traceContact } from "./traceContact";

test("the end of a moving tangent alone cannot certify a gap", (): void => {
  assert.equal(checkGripGap.needsSample(0, 0, 0, 1), false);
  assert.equal(checkGripGap.needsSample(0.002, 0.002, 0.003, 1), false);
  assert.equal(checkGripGap.needsSample(0, 0, 1, Number.EPSILON), true);
  assert.equal(checkGripGap.needsSample(0.00001, 0, 0.001, 0.5), true);
  assert.equal(checkGripGap.needsSample(0, 0.00001, 0.001, 0.5), true);
});

// Binary fractions keep the static tangency exact. A wrist that moves
// along Z cannot change the gap measured along X.
test.each([0, 0.25])("a wrist moving at %d m/s carries both spheres", (speed): void => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const gap of [0, 0.00390625, -0.0000152587890625]) {
      const radius = 0.03125;
      const x = 2 * radius + gap;
      const played = playActs({
        seconds: 1, gravity: 0, compiler,
        bodies: [movingSphere("wrist", radius, 0, speed), movingSphere("ball", radius, x, speed)],
        statements: [
          ...(speed === 0 ? [] : [AutoMovieMotionTravel.go({
            id: "carries", from: STAGE_START, body: "wrist", frame: onPart("wrist"),
            marks: [
              { at: 0, velocity: { ...ORIGIN, z: speed } },
              { at: 1, z: speed, velocity: { ...ORIGIN, z: speed } },
            ],
            faces: "keyed", lasts: null,
          })]),
          AutoMovieMotionContact.hold({
            id: "lies", from: STAGE_START, a: onPart("ball", "middle"),
            b: shifted(onPart("wrist", "middle"), { x }), lead: 0, lasts: null, stance: UNSTATED,
          }),
        ],
      }, (read) => JSON.stringify({ speed, gap, sides: traceContact(read, [0, 1], { wrist: ["middle"], ball: ["middle"] }) }));
      for (const id of ["wrist", "ball"])
        assert.equal(played.frame(id, "middle", 1, "left").position.z, speed, JSON.stringify({ id, speed, gap }));
      for (const side of ["left", "right"] as const) {
        const wrist = played.frame("wrist", "middle", 0.5, side);
        const sphere = played.frame("ball", "middle", 0.5, side);
        assert.deepEqual(wrist.position, { ...ORIGIN, z: speed / 2 });
        assert.deepEqual(sphere.position, { ...ORIGIN, x, z: speed / 2 });
      }
      const requests: string[] = [];
      const check = () => checkGripGap({ ...played, reader: {
        read(request) {
          requests.push(`${request.second} ${request.side}`);
          return played.reader.read(request);
        },
        batch: (items) => played.reader.batch(items),
      } }, "wrist", ["ball"], "ball");
      if (gap < 0) {
        assert.throws(check, /"distance":-/);
        assert.deepEqual(requests, ["0 right"]);
      } else {
        assert.equal(check().get("ball"), gap);
        assert.deepEqual(requests, ["0 right", "1 left"]);
      }
    }
  } finally {
    compiler.close();
  }
});
