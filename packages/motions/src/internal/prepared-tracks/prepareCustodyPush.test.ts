import type {
  IAutoMovieMotionError,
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

test("a settled two-hand push rereads the course and refuses the same first handle as a fresh fit", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const prop: IAutoMovieMotionHumanProp = drivenCarrierFixture(body);
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, { props: [prop] });
  const placed: ReturnType<typeof handover> = handover(undefined, undefined, true);
  const settled: ReturnType<typeof handover> = handover({ arms: [], seats: undefined, fixed: placed.fixed });
  let travel: number = 0.025;
  let reads: number = 0;
  const props: IAutoMovieMotionHumanCustody.IPush = {
    phases: requireMotionValue(AutoMovieMotionHumanPhases.of(context, { approach: 0.4, hold: 1, release: 0.2 })),
    carrier: prop.subject,
    handles: [{ side: "left", site: "left" }, { side: "right", site: "right" }],
    direction: "push",
    resistance: { type: "force", newtons: 0 },
    start: "contact",
    end: "release",
    release: "end",
    path: [
      { time: "contact", pose: prop.frame },
      { time: "release", get pose(): typeof prop.frame {
        ++reads;
        return {
          rotation: prop.frame.rotation,
          position: { ...prop.frame.position, z: prop.frame.position.z + travel },
        };
      } },
    ],
  };
  function run(owner?: typeof placed): ReturnType<typeof prepareCustodyPush> {
    reads = 0;
    return prepareCustodyPush({
      ...context,
      ...(owner === undefined ? {} : { handover: owner }),
      ...(owner === settled ? { settled: true } : {}),
    }, props);
  }
  assert.ok(run(placed).success);
  const count: number = reads;
  assert.ok(count > 0);
  assert.ok(run(settled).success);
  assert.equal(reads, count);
  travel = 0.04;
  assert.ok(run(settled).success);
  assert.equal(reads, count);
  travel = 3;
  const failed: ReturnType<typeof run> = run(settled);
  const failedReads: number = reads;
  const fresh: ReturnType<typeof run> = run();
  assert.ok(!failed.success && !fresh.success);
  assert.equal(failed.errors[0]!.kind, "reach");
  assert.equal(failed.errors[0]!.axis, "handles[0]");
  assert.deepEqual(failed.errors.map(({ kind, axis, reason }: IAutoMovieMotionError): string[] => [kind, axis, reason]),
    fresh.errors.map(({ kind, axis, reason }: IAutoMovieMotionError): string[] => [kind, axis, reason]));
  const actual: unknown = failed.errors[0]!.value;
  const expected: unknown = fresh.errors[0]!.value;
  // Identical displayed inputs must leave exactly the same reach residual in millimetres.
  assert.ok(typeof actual === "number" && typeof expected === "number" && Math.abs(actual - expected) <= 0);
  assert.deepEqual(failed.warnings?.map(({ reason }: IAutoMovieMotionError): string => reason), fresh.warnings?.map(({ reason }: IAutoMovieMotionError): string => reason));
  assert.equal(failedReads, reads);
});
