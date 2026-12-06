import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieMotionHumanSeatedTransitions } from "../../everyday/AutoMovieMotionHumanSeatedTransitions";
import { AutoMovieMotionHumanEvaluator } from "../../perform/AutoMovieMotionHumanEvaluator";
import { seatedTransitionsSit } from "./seatedTransitionsSit";
import { seatedTransitionsShift } from "./seatedTransitionsShift";

describe("seatedTransitionsShift", () => {
  async function seated() {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const entry = motionActionContext(body, {
      seat: {
        at: {
          x: 0,
          y: body.measure.ankleHeight + body.measure.shank - body.measure.thighRadius,
          z: body.rest[AutoMovieEngineBoneIndex.leftFoot]!.z - 0.1,
        },
        yaw: 0,
        depth: 0.45,
      },
    });
    const sit: IAutoMovieMotionHumanPrepared = seatedTransitionsSit(entry);
    assert.ok(sit.ends?.kind === "seated");
    const posture = AutoMovieMotionHumanEvaluator.prepareRead(body, sit)(sit.end - 1e-6, [], undefined, entry.entry.posture);
    return { body, seated: { posture, base: sit.ends, supports: sit.contacts.filter(({ end }) => end === 1) } };
  }

  test("keeps the seat bearing throughout, reseats at its cue and opens another rise there", async () => {
    const { body, seated: entry } = await seated();
    const shift: AutoMovieMotionHumanSeatedTransitions.IShift = { by: 0.05, seatOff: 0.16, seatContact: 0.71, seconds: 0.9 };
    const context = motionActionContext(body, shift, entry);
    const shifted: IAutoMovieMotionHumanPrepared = seatedTransitionsShift(context);
    assert.equal(shifted.ends, context.entry.base);
    assert.equal(shifted.decisive, "seatContact");
    assert.equal(shifted.end, shift.seconds);
    assert.equal(shifted.events.find(({ name }) => name === "seatOff")?.time, shift.seatOff);
    assert.equal(shifted.events.find(({ name }) => name === "seatContact")?.time, shift.seatContact);
    const supported = shifted.contacts.find(({ kind }) => kind === "seat");
    assert.ok(supported?.start === 0 && supported.end === 1);
    assert.equal(shifted.interrupts.rise?.[0]?.window.start, "seatContact");
  });
});
