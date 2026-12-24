import { describe, test } from "vitest";

import { onPart } from "../../internal/statement/onPart";
import { STAGE_LOCATION as location } from "../../internal/test/staging/STAGE_LOCATION";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { playActs } from "../../internal/test/staging/playActs";
import { AutoMovieMotionPosture } from "../pose/AutoMovieMotionPosture";
import { AutoMovieMotionYield } from "./AutoMovieMotionYield";

const from = { ...STAGE_START, offset: 0.5 };

describe("A body that gives way", (): void => {
  test("a joint goes by the stated size, stays there and comes back to where it was held", (): void => {
    const played = playActs({
      seconds: 2.5, bodies: [placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } })],
      statements: [
        AutoMovieMotionPosture.layOver({
          id: "rests", location, from: STAGE_START, lasts: null, ramp: 0, on: [{ type: "coordinate", coordinate: { body: "arm", of: "turn" }, factor: 10 }],
          law: { type: "keys", curve: { keys: [{ at: STAGE_START, value: 1 }] } },
        }),
        AutoMovieMotionYield.give({ id: "gives", location, from, on: [{ type: "coordinate", coordinate: { body: "arm", of: "turn" }, factor: -6 }], rises: 0.1, holds: 0.3, returns: 0.6 }),
      ],
    });
    for (const [name, second] of [["given", 0.6], ["leaves", 0.9], ["end", 1.5]] as const) assertNear(played.second(`gives/${name}`), second, name);
    for (const [second, value] of [[0.5, 10], [0.6, 4], [0.75, 4], [0.9, 4], [1.5, 10], [2.2, 10]] as const) assertNear(played.value("arm", "turn", second), value, `at ${second}`, 0.05);
  });

  test("a frame goes along its axis and is back without a hold", (): void => {
    const start = { x: 0, y: 0, z: 0 };
    const played = playActs({
      seconds: 2, bodies: [placeReacher({ id: "arm", length: 0.5, at: start })],
      statements: [AutoMovieMotionYield.give({ id: "gives", location, from, on: [{ type: "frame", frame: onPart("arm", "tip"), in: { type: "world" }, move: { x: 0, y: 0, z: -0.04 } }], rises: 0.1, holds: null, returns: 0.4 })],
    });
    const before: number = played.frame("arm", "tip", 0.4).position.z;
    assertNear(played.second("gives/leaves"), 0.6, "it leaves at once");
    assertNear(played.frame("arm", "tip", 0.6).position.z, before - 0.04, "farthest", 0.002);
    assertNear(played.frame("arm", "tip", 1.2).position.z, before, "back", 0.002);
  });
});
