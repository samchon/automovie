import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanWork,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { handover } from "../action-placement/prepare-pace-human-motion/handover";
import { drivenCarrierFixture } from "../test/motions/authoring/drivenCarrierFixture";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareCustodyPush } from "./prepareCustodyPush";

test("settlement keeps a fitted push until a handle moves beyond reach", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const prop: IAutoMovieMotionHumanProp = drivenCarrierFixture(body);
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, { props: [prop] });
  const phases: IAutoMovieMotionHumanPhases = requireMotionValue(
    AutoMovieMotionHumanPhases.of(context, { approach: 0.4, hold: 1, release: 0.2 }),
  );
  const placed: ReturnType<typeof handover> = handover(undefined, undefined, true);
  let fits: number = 0;
  function work(reading: IAutoMovieMotionHumanWork): void {
    if (reading.kind === "fit" && reading.operation === "fitHumanLimb") ++fits;
  }
  function push(settled: boolean, travel: number): ReturnType<typeof prepareCustodyPush> {
    const props: IAutoMovieMotionHumanCustody.IPush = {
      phases,
      carrier: prop.subject,
      handles: [{ side: "right", site: "right" }],
      direction: "push",
      resistance: { type: "force", newtons: 0 },
      start: "contact",
      end: "release",
      release: "end",
      path: [
        { time: "contact", pose: prop.frame },
        { time: "release", pose: {
          rotation: prop.frame.rotation,
          position: { ...prop.frame.position, z: prop.frame.position.z + travel },
        } },
      ],
    };
    return prepareCustodyPush({
      ...context, work,
      ...(settled ? { settled: true, handover: handover({ arms: [], seats: undefined, fixed: placed.fixed }) }
        : { handover: placed }),
    }, props);
  }
  assert.ok(push(false, 0.025).success);
  assert.equal(fits, 2);
  fits = 0;
  assert.ok(push(true, 0.025).success);
  assert.equal(fits, 0);
  const changed: ReturnType<typeof push> = push(true, 3);
  assert.ok(!changed.success && changed.errors.some(({ kind }) => kind === "reach"));
  assert.ok(fits > 0);
});
