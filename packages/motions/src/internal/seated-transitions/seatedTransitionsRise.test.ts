import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { captureRefusal } from "../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieMotionHumanSeatedTransitions } from "../../everyday/AutoMovieMotionHumanSeatedTransitions";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanEvaluator } from "../../perform/AutoMovieMotionHumanEvaluator";
import { seatedTransitionsSit } from "./seatedTransitionsSit";
import { seatedTransitionsRise } from "./seatedTransitionsRise";

describe("seatedTransitionsRise", () => {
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
  const rise: AutoMovieMotionHumanSeatedTransitions.IRise = { seatOff: 0.9, standing: 2.15, seconds: 2.5 };

  test("releases the seat at its cue and stands on its own clock, opening the stand cut", async () => {
    const { body, seated: entry } = await seated();
    const raised: IAutoMovieMotionHumanPrepared = seatedTransitionsRise(motionActionContext(body, rise, entry));
    assert.equal(raised.ends?.kind, "standing");
    assert.equal(raised.decisive, "standing");
    assert.equal(raised.end, rise.seconds);
    assert.equal(raised.events.find(({ name }) => name === "seatOff")?.time, rise.seatOff);
    assert.equal(raised.events.find(({ name }) => name === "standing")?.time, rise.standing);
    const released = raised.contacts.find(({ kind }) => kind === "seat");
    assert.ok(released && nclose(released.end * raised.end, rise.seatOff));
    assert.equal(raised.interrupts.stand?.[0]?.window.start, "standing");
  });

  test("refuses a standing entry, which has no seat to rise from", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    assert.equal(
      captureRefusal(AutoMovieMotionHumanRefusal, () => seatedTransitionsRise(motionActionContext(body, rise)))?.kind,
      "base",
    );
  });
});
