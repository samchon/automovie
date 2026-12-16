import { nclose } from "@automovie/config";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanRest,
  IAutoMovieMotionHumanVariation,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanChain, AutoMovieMotionHumanPerformance } from "../../index";
import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { reportHumanVariations } from "../seeded-variation/reportHumanVariations";
import { assertDeepClose } from "../test/motions/assertDeepClose";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { INTERRUPTS } from "./INTERRUPTS";
import type { RestInstant } from "./RestInstant";
import type { RestLayerPhase } from "./RestLayerPhase";
import { akimboDrop } from "./akimboDrop";
import { elbowOf } from "./elbowOf";
import { rest } from "./rest";
import { restGoal } from "./restGoal";
import { shapeOf } from "./shapeOf";

test("each uncrossed rest matches its fully prepared composition at every numeric component", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const sides: readonly AutoMovieHumanSide[] = ["left", "right"];
  // No reach, one reach with and without an akimbo report, and two reaches
  // fitted together with one or two akimbo draws.
  const cases: readonly { left?: "hip" | "pocket"; right?: "hip" | "pocket" }[] = [
    {},
    { left: "pocket" },
    { left: "hip" },
    { left: "hip", right: "pocket" },
    { left: "hip", right: "hip" },
  ];
  for (const params of cases) {
    const label: string = JSON.stringify(params);
    const places: Readonly<Record<AutoMovieHumanSide, "hip" | "pocket" | "side">> = {
      left: params.left ?? "side",
      right: params.right ?? "side",
    };
    // The rest as HEAD published it before its reach was compiled: every
    // part solved here, then layered directly by the authoring publication.
    function prepared(
      context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRest.IParams>,
    ): ReturnType<typeof rest> {
      const drops: readonly { side: AutoMovieHumanSide; drop: IAutoMovieMotionHumanVariation.IQuantified }[] =
        sides.flatMap((side: AutoMovieHumanSide): { side: AutoMovieHumanSide; drop: IAutoMovieMotionHumanVariation.IQuantified }[] =>
          places[side] === "hip" ? [{ side, drop: akimboDrop(context, side) }] : []);
      const moves: readonly { side: AutoMovieHumanSide; place: "hip" | "pocket"; goal: IAutoMovieMotionHumanEffectorGoal }[] =
        sides.flatMap((side: AutoMovieHumanSide): { side: AutoMovieHumanSide; place: "hip" | "pocket"; goal: IAutoMovieMotionHumanEffectorGoal }[] => {
          const place: "hip" | "pocket" | "side" = places[side];
          if (place === "side") return [];
          const goal: IAutoMovieMotionHumanEffectorGoal | undefined = restGoal(
            side,
            place,
            places[side === "left" ? "right" : "left"],
            drops.find((entry: { side: AutoMovieHumanSide }): boolean => entry.side === side)?.drop.value ?? 0,
            undefined,
          );
          assert.ok(goal !== undefined, label);
          return [{ side, place, goal }];
        });
      let reach: number = 0;
      for (const { side, goal } of moves)
        reach = Math.max(reach, requireMotionValue(AutoMovieMotionHumanReach.prepareMeasureFrame(context, {
          limb: `${side}Arm`,
          side,
          target: goal.target,
          effector: goal.effector,
        })(0)).measured.travel);
      const phases: IAutoMovieMotionHumanPhases<RestInstant> = requireMotionValue(
        AutoMovieMotionHumanPhases.sequenceResult<RestLayerPhase>(context, {
          phases: [
            { name: "reach", length: { type: "transport", reach } },
            { name: "placed", length: 2, still: true },
          ],
        }),
      );
      const arms: readonly IAutoMovieMotionHumanReach.IArm<RestInstant>[] = moves.map(
        ({ side, place, goal }): IAutoMovieMotionHumanReach.IArm<RestInstant> => ({
          phases,
          side,
          stages: [{ type: "goal", goal, start: "placed", end: "end" }],
          shape: shapeOf(place),
          elbow: { type: "preset", preset: elbowOf(place) },
        }));
      const reaching: readonly (
        ReturnType<typeof AutoMovieMotionHumanReach.arm<RestInstant>>
        | ReturnType<typeof AutoMovieMotionHumanReach.both<RestInstant>>
      )[] = arms.length === 2
        ? [AutoMovieMotionHumanReach.both(context, { left: arms[0]!, right: arms[1]! })]
        : arms.map((arm: IAutoMovieMotionHumanReach.IArm<RestInstant>): ReturnType<typeof AutoMovieMotionHumanReach.arm<RestInstant>> =>
          AutoMovieMotionHumanReach.arm(context, arm));
      const base: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanBase.entered(context, { phases });
      return AutoMovieMotionHumanAuthoring.prepareResult(context, {
        phases,
        base,
        decisive: "placed",
        parts: [
          ...reaching,
          ...(drops.length === 0
            ? []
            : [reportHumanVariations(drops.map(
              ({ drop }: { drop: IAutoMovieMotionHumanVariation.IQuantified }): IAutoMovieMotionHumanVariation.IUse => drop.use,
            ))]),
        ],
        interrupts: INTERRUPTS,
        overlay: true,
      });
    }

    const actual: IAutoMovieMotionHumanPrepared =
      requireMotionValue(rest(motionActionContext<IAutoMovieMotionHumanRest.IParams>(body, params)));
    const expected: IAutoMovieMotionHumanPrepared =
      requireMotionValue(prepared(motionActionContext<IAutoMovieMotionHumanRest.IParams>(body, params)));
    // The contract the compiled rest publishes on its own terms.
    assert.equal(actual.overlay, true, label);
    assert.equal(actual.decisive, "placed", label);
    assertDeepClose(actual.interrupts, INTERRUPTS, `${label} interrupts`, 0);
    assert.ok(actual.end > 0, label);
    // The same rest as HEAD published it directly.
    assert.equal(actual.overlay, expected.overlay, label);
    assert.equal(actual.decisive, expected.decisive, label);
    assert.equal(actual.interrupts, expected.interrupts, label);
    assert.ok(nclose(actual.end, expected.end, 0), label);
    assertDeepClose(actual.events, expected.events, `${label} events`, 0);
    assertDeepClose(actual.variations, expected.variations, `${label} variations`, 0);
    assertDeepClose(actual.defaults, expected.defaults, `${label} defaults`, 0);
    assertDeepClose(actual.contacts, expected.contacts, `${label} contacts`, 0);
    assert.equal(actual.tracks.length, expected.tracks.length, label);

    // Played, both compositions place every bone alike through the hold.
    const played: readonly { end: number; events: readonly IAutoMovieMotionEvent[]; bones: (t: number) => IAutoMovieResolvedBones }[] =
      [rest, prepared].map((template: typeof rest): { end: number; events: readonly IAutoMovieMotionEvent[]; bones: (t: number) => IAutoMovieResolvedBones } => {
        const performance: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance({
          seed: "rest-reaches",
          performers: [{
            subject: "a",
            body,
            at: { x: 0, y: 0, z: 0 },
            yaw: 0,
            proficiency: { type: "level", level: "trained" },
          }],
          composition: AutoMovieMotionHumanChain.subject("a").play({
            name: "rest",
            template,
            params,
          }).node,
        });
        const [segment]: readonly (ReturnType<AutoMovieMotionHumanPerformance["segments"]>[number] | undefined)[] =
          performance.segments("a");
        assert.ok(segment, label);
        return { end: segment.end, events: segment.motion.events, bones: performance.bones("a") };
      });
    const [native, layered]: readonly ((typeof played)[number] | undefined)[] = played;
    assert.ok(nclose(native!.end, layered!.end, 0), label);
    assertDeepClose(native!.events, layered!.events, `${label} played events`, 0);
    for (const share of [0, 0.25, 0.5, 0.75, 1]) {
      const time: number = layered!.end * share;
      const nativeBones: IAutoMovieResolvedBones = native!.bones(time);
      const layeredBones: IAutoMovieResolvedBones = layered!.bones(time);
      assert.equal(nativeBones.length, layeredBones.length, label);
      for (const [index, bone] of layeredBones.entries()) {
        const other: IAutoMovieResolvedBones[number] = nativeBones[index];
        assert.equal(other?.bone, bone?.bone, `${label} bone ${index}`);
        if (bone === undefined || other === undefined) continue;
        for (const axis of ["x", "y", "z"] as const)
          assert.ok(nclose(other.worldPosition[axis], bone.worldPosition[axis], 0), `${label} ${bone.bone}.${axis} at ${time}`);
        for (const axis of ["x", "y", "z", "w"] as const)
          assert.ok(nclose(other.worldRotation[axis], bone.worldRotation[axis], 0), `${label} ${bone.bone} rotation ${axis} at ${time}`);
      }
    }
  }
});
