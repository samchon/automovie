import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieEngineAir,
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanStep,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanStep,
  AutoMovieMotionHumanTerrain,
} from "../index";
import { captureRefusal } from "../internal/test/motions/captureRefusal";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import {
  motionActionContext,
} from "../internal/test/motions/motionActionContext";

/**
 * Keep the level terrain template's medium request, gait clock and outcome.
 *
 * Scenarios:
 *
 * 1. Calm, headwind, water, snow, sand, mud and level ice all reach the
 *    same mark. A waypoint and a water current are part of the wet request.
 * 2. Each row places the unscaled foot schedule and its arrival. Both final
 *    plants and the stand cut are available at arrival.
 * 3. Wind keeps the calm foot clock and adds the drag-to-weight lean at
 *    midwalk. The counter-current adds lean without retiming the wet walk.
 *    Reverse and repeated samples agree. Loose ground and water lengthen
 *    the calm schedule; level ice keeps it.
 * 4. Depth immediately outside the body bounds and a specified friction
 *    coefficient return the named refusals.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names every medium, the local cue and terminal contacts, displayed root and wind lean, deterministic reads and refusal boundaries.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public terrain template with a stored body on one level route, then inspects the two planted contacts and samples the prepared posture.
 * @evidence contracts/development/testing.md#independent-expectations The authored mark fixes the horizontal midpoint of the final ankle plants. A wind with no wading or ground resistance keeps the clock and adds atan(drag/weight) of forward tilt, where NASA Glenn's flat-plate coefficient is 1.28.
 */
describe("terrain medium walk plan", () => {
  /** One medium at a fixed pace and destination. */
  interface IMediumRow {
    name: string;
    clock: "same" | "longer";
    medium?: IAutoMovieMotionHumanStep.IMedium;
    via?: readonly IAutoMovieVector3[];
  }

  test("Keep the level terrain template's medium request, gait clock and outcome", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const destination: IAutoMovieVector3 = { x: 0, y: 0, z: 6 };
    const waypoint: IAutoMovieVector3 = { x: 0, y: 0, z: 2 };
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      {
        seed: "terrain-medium-plan",
        offset: 3,
      },
    );
    const air: number = 6;
    const still: IAutoMovieMotionHumanStep.IMedium = {
      type: "water",
      depth: 1.2,
    };
    const rows: readonly IMediumRow[] = [
      { name: "calm", clock: "same" },
      {
        name: "headwind",
        clock: "same",
        medium: { type: "wind", velocity: { x: 0, y: 0, z: -air } },
      },
      { name: "still water", clock: "longer", medium: still, via: [waypoint] },
      {
        name: "counter-current",
        clock: "longer",
        medium: { ...still, current: { x: 0, y: 0, z: -0.2 } },
        via: [waypoint],
      },
      { name: "snow", clock: "longer", medium: { type: "snow", depth: 0.08 } },
      { name: "sand", clock: "longer", medium: { type: "sand", depth: 0.08 } },
      { name: "mud", clock: "longer", medium: { type: "mud", depth: 0.08 } },
      { name: "ice", clock: "same", medium: { type: "ice", depth: 0 } },
    ];
    const calm: IAutoMovieMotionHumanPrepared = plan({ to: destination });
    const calmRead: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
      AutoMovieMotionHumanEvaluator.prepareRead(body, calm);
    const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
    const ankles = body.poseResolution.prepareBones(["leftFoot", "rightFoot"]);
    const middle: number = calm.end / 2;
    const calmMiddle: IAutoMovieMotionHumanPosture =
      calmRead(middle, [], undefined, context.entry.posture);
    let stillWater: { end: number; pitch: number } | undefined;
    for (const { name, medium, via, clock } of rows) {
      const media: readonly IAutoMovieMotionHumanStep.IMedium[] = medium === undefined
        ? []
        : [medium];
      const motion: IAutoMovieMotionHumanPrepared = name === "calm"
        ? calm
        : plan({
            to: destination,
            medium: media,
            ...(via === undefined ? {} : { via }),
          });
      const measured: ReturnType<typeof AutoMovieMotionHumanStep.measureLocomote> =
        AutoMovieMotionHumanStep.measureLocomote(context, {
          mode: "walk",
          path: [...(via ?? []), destination],
          turn: "step",
          medium: media,
        });
      assert.ok(measured.success, name);
      assert.ok(nclose(motion.end, measured.duration) &&
          (clock === "same" ? nclose(motion.end, calm.end) : motion.end > calm.end), `${name} keeps the unscaled gait seconds`);
      const arrive: IAutoMovieMotionEvent | undefined = motion.events.find(
        ({ name }) => name === "arrived",
      );
      assert.ok(arrive !== undefined && nclose(arrive.time, measured.duration) && motion.decisive === "arrived", `${name} arrives on the local clock`);
      const strikes: readonly IAutoMovieMotionEvent[] = motion.events.filter(
        ({ name }) => /HeelStrike\d+$/.test(name),
      );
      assert.deepEqual(strikes.length, measured.footfalls.length, `${name} preserves the step count`);
      assert.ok(strikes.length > 0 && measured.footfalls.every(({ side, time }) =>
          strikes.some((event) => event.name.startsWith(side) && nclose(event.time, time)),
        ), `${name} places the measured left and right strikes`);
      assert.deepEqual(motion.ends?.kind, "standing", `${name} ends standing`);
      assert.deepEqual(motion.interrupts.stand?.[0]?.window, {
          start: "arrived",
          end: 1,
        }, `${name} preserves the final stance at the cut`);
      for (const part of ["leftFoot", "rightFoot"] as const)
        assert.ok(motion.contacts.some((contact) => contact.part === part && contact.kind === "plant" &&
            contact.support.kind === "ground" && contact.start < 1 && contact.end === 1), `${name} ${part} keeps its final plant`);

      const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
        AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
      const pose = (t: number): IAutoMovieMotionHumanPosture =>
        read(t, [], undefined, context.entry.posture);
      const t: number = motion.end / 2;
      const midway: IAutoMovieMotionHumanPosture = pose(t);
      const terminal: IAutoMovieMotionHumanPosture = pose(motion.end - 1e-6);
      const bones: IAutoMovieResolvedBones = ankles.map(display(terminal));
      const left: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition;
      const right: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition;
      assert.ok(Math.hypot(
          (left.x + right.x) / 2 - destination.x,
          (left.z + right.z) / 2 - destination.z,
        ) <= AutoMovieEngineFilmTolerance.SITE, `${name} reaches the floor mark`);
      pose(0);
      const repeated: IAutoMovieMotionHumanPosture = pose(t);
      assert.ok(vclose(repeated.root, midway.root) && nclose(repeated.pitch, midway.pitch), `${name} replays the pose out of order`);
      if (name === "still water") stillWater = { end: motion.end, pitch: midway.pitch };
      if (name === "counter-current") {
        assert.ok(stillWater);
        assert.ok(nclose(motion.end, stillWater.end) && midway.pitch > stillWater.pitch, "the current adds lean without changing the still-water clock");
      }
      if (name === "headwind") {
        const weight: number = body.massModel.mass * AutoMovieEngineGravity.STANDARD;
        const speed: number = Math.sqrt(
          AutoMovieEngineGravity.STANDARD * body.measure.hipHeight / 4,
        );
        const area: number = 2 * body.measure.shoulderHalfWidth *
          (body.measure.shoulderHeight - body.measure.hipHeight);
        const force: number = 0.5 * AutoMovieEngineAir.DENSITY * (speed + air) ** 2 * 1.28 * area;
        const lean: number = Math.atan(force / weight) * 180 / Math.PI;
        assert.ok(nclose(midway.pitch - calmMiddle.pitch, lean, 1e-6), "headwind adds the force angle at midwalk");
      }
    }

    for (const medium of [
      { type: "water", depth: -0.001 },
      { type: "water", depth: body.measure.shoulderHeight + 0.001 },
      { type: "mud", depth: body.measure.shank + 0.001 },
      { type: "ice", depth: 0.001 },
    ] as const) {
      const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
        AutoMovieMotionHumanRefusal,
        () => plan({ to: destination, medium: [medium] }),
      );
      const maximum: number = medium.type === "water"
        ? body.measure.shoulderHeight
        : medium.type === "ice"
          ? 0
          : body.measure.shank;
      assert.ok(refusal?.kind === "parameter" && refusal.axis === "medium.depth" &&
          refusal.feasible?.kind === "range" && refusal.feasible.minimum === 0 &&
          nclose(refusal.feasible.maximum ?? -1, maximum), `${medium.type} refuses depth ${medium.depth} m and reports its range`);
    }
    const friction: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () =>
        plan({
          to: destination,
          medium: [{ type: "ice", depth: 0, friction: 0.05 }],
        }),
    );
    assert.deepEqual([friction?.kind, friction?.axis], ["parameter", "medium.friction"], "ice friction refusal");

    function plan(params: AutoMovieMotionHumanTerrain.IMediumWalk): IAutoMovieMotionHumanPrepared {
      return AutoMovieMotionHumanTerrain.mediumWalk({ ...context, params });
    }
  });
});
