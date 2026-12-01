import {
  AutoMovieEngineKinematics,
  AutoMovieEnginePhysics,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanDuck,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanDuck } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanDuck";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { resolveHumanTrunk } from "../../../../../packages/motions/src/compose/internal/resolveHumanTrunk";
import { HumanDuck } from "../../../../../packages/motions/src/posture/internal/HumanDuck";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { prepareHumanCollidersPlaced } from "../../../../../packages/motions/src/posture/internal/prepareHumanCollidersPlaced";

/**
 * `AutoMovieMotionHumanDuck` bows the least that clears an edge, drops the
 * hips by the rest, and refuses an edge the deepest duck cannot pass.
 *
 * Scenarios, on two standing bodies (m-average and f-small), with a
 * horizontal edge whose height is set from each body's own upright crown:
 *
 * 1. `bowed` at share 0 keeps the posture's bowing angles and at share 1 takes
 *    each to its flexion range's end.
 * 2. An edge exactly the margin above the crown needs no duck; an edge 1 mm
 *    lower needs a bow and no drop.
 * 3. An edge the full bow passes needs the least share: the head clears the
 *    margin at the share, and not at the share less one resolution step.
 * 4. An edge below what the full bow passes needs share 1 and a drop, and the
 *    ducked posture's crown lies the margin below the edge within 1 mm: a drop
 *    lowers the head one for one.
 * 5. An edge 5 cm above the floor, below any head the deepest crouch reaches,
 *    refuses on `edge` with a feasible height above it.
 * 6. The same call twice gives the same duck.
 * 7. `under` with no margin or lead is one `clear` modifier named
 *    `duck.under` widened by the `duck.lead` default and reporting the
 *    `duck.margin` and `duck.lead` defaults.
 * 8. `under` with a stated margin, under the low edge of 4, keeps the head the
 *    margin below the edge, to the contact tolerance, at every 1/30 s sample
 *    from the root going under to its coming clear.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the bow, the least share, the drop, the refusal, determinism and the part's shape.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public owner on stored bodies and reads the head's placed colliders on the displayed trunk.
 * @evidence contracts/development/testing.md#independent-expectations The crown is the highest point of the head's colliders; a least share is bracketed by the resolution the owner documents (the share moving the head 1 mm); a vertical drop of the hips lowers a crown above them by the same length.
 */
export async function test_motions_authoring_duck(): Promise<void> {
  for (const name of ["m-average", "f-small"] as const) {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody(name);
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
    );
    const standing: IAutoMovieMotionHumanPosture = context.entry.posture;
    const margin: number = 0.05;

    const none: IAutoMovieMotionHumanPosture = AutoMovieMotionHumanDuck.bowed(
      standing,
      0,
    );
    const full: IAutoMovieMotionHumanPosture = AutoMovieMotionHumanDuck.bowed(
      standing,
      1,
    );
    TestValidator.predicate(
      `${name}: a share of 0 keeps the bowing angles, 1 takes them to their range`,
      AutoMovieMotionHumanDuck.BOW.every((bone: AutoMovieHumanoidBone): boolean => {
        const kept: number = (standing.joints[bone] ?? [0, 0, 0])[0];
        const most: number =
          AutoMovieEngineKinematics.getConstraint(bone, null)?.flexion?.max ??
          kept;
        return (
          nclose(none.joints[bone]![0], kept, EPSILON) &&
          nclose(full.joints[bone]![0], Math.max(kept, most), EPSILON)
        );
      }),
    );

    const upright: number = crown(body, standing);
    const bowedCrown: number = crown(body, full);
    // A horizontal edge along +X, its frame's +Y turned to point down.
    function edge(height: number): IAutoMovieMotionHumanDuck.IEdge {
      return {
        position: { x: 0, y: height, z: 0 },
        rotation: { x: 1, y: 0, z: 0, w: 0 },
      };
    }

    // The boundary pair: an edge at the margin above the crown (plus a
    // rounding nanometre) needs no duck; one a millimetre lower does.
    const free: IAutoMovieMotionHumanDuck.IDuck = AutoMovieMotionHumanDuck.depth(
      body,
      { posture: standing, edge: edge(upright + margin + EPSILON), margin },
    );
    const short: IAutoMovieMotionHumanDuck.IDuck = AutoMovieMotionHumanDuck.depth(
      body,
      { posture: standing, edge: edge(upright + margin - 0.001), margin },
    );
    TestValidator.predicate(
      `${name}: an edge at the margin needs no duck, one a millimetre lower does`,
      free.share === 0 && free.drop === 0 && short.share > 0 && short.drop === 0,
    );

    const mid: number = (upright + bowedCrown) / 2 + margin;
    const bow: IAutoMovieMotionHumanDuck.IDuck = AutoMovieMotionHumanDuck.depth(
      body,
      { posture: standing, edge: edge(mid), margin },
    );
    const resolution: number =
      HumanDuck.CONTACT / Math.max(upright - bowedCrown, HumanDuck.CONTACT);
    TestValidator.predicate(
      `${name}: the bow takes the least share that clears (${bow.share.toFixed(4)})`,
      bow.drop === 0 &&
        bow.share > 0 &&
        bow.share < 1 &&
        mid - crown(body, AutoMovieMotionHumanDuck.bowed(standing, bow.share)) >=
          margin &&
        mid -
          crown(
            body,
            AutoMovieMotionHumanDuck.bowed(standing, bow.share - resolution),
          ) <
          margin,
    );

    const low: number = bowedCrown + margin - 0.1;
    const drop: IAutoMovieMotionHumanDuck.IDuck = AutoMovieMotionHumanDuck.depth(
      body,
      { posture: standing, edge: edge(low), margin },
    );
    const ducked: IAutoMovieMotionHumanPosture = HumanDuck.ducked(
      body,
      standing,
      drop,
    );
    TestValidator.predicate(
      `${name}: a low edge needs the full bow and a drop that clears by the margin (drop ${(drop.drop * 1000).toFixed(1)} mm)`,
      drop.share === 1 &&
        nclose(drop.drop, 0.1, HumanDuck.CONTACT) &&
        nclose(low - crown(body, ducked), margin, HumanDuck.CONTACT),
    );

    TestValidator.equals(
      `${name}: an edge 5 cm above the floor refuses on the edge, a passable height above it`,
      refusal(
        (): unknown =>
          AutoMovieMotionHumanDuck.depth(body, {
            posture: standing,
            edge: edge(0.05),
            margin,
          }),
        0.05,
      ),
      ["reach", "edge", true],
    );

    TestValidator.predicate(
      `${name}: the duck is deterministic`,
      JSON.stringify(
        AutoMovieMotionHumanDuck.depth(body, {
          posture: standing,
          edge: edge(mid),
          margin,
        }),
      ) === JSON.stringify(bow),
    );

    const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
      context,
      { approach: 0.6, hold: 0.5, release: 0.4 },
    );
    const part: IAutoMovieMotionHumanAuthoring.IPart =
      AutoMovieMotionHumanDuck.under(context, {
        phases,
        edge: {
          type: "world",
          transform: {
            position: { x: 0, y: mid, z: 0 },
            rotation: { x: 1, y: 0, z: 0, w: 0 },
          },
        },
        from: "contact",
        to: "release",
      });
    const modifier: IAutoMovieMotionHumanModifier = part.modifiers[0]!;
    TestValidator.predicate(
      `${name}: under is one clear modifier widened by the lead default`,
      part.primitives.length === 0 &&
        part.modifiers.length === 1 &&
        modifier.name === "duck.under" &&
        modifier.stage === "clear" &&
        nclose(modifier.influence.from, phases.at("contact") - 0.2, EPSILON) &&
        nclose(modifier.influence.to, phases.at("release") + 0.2, EPSILON) &&
        JSON.stringify(part.defaults.map(
          (use: IAutoMovieMotionHumanDefault.IUse): string => use.key,
        )) ===
          JSON.stringify(["duck.margin", "duck.lead"]),
    );

    // Every 1/30 s from the root going under to its coming clear, the
    // modifier's output keeps the head the stated margin below a low edge.
    const passing: IAutoMovieMotionHumanModifier = AutoMovieMotionHumanDuck.under(
      context,
      {
        phases,
        edge: {
          type: "world",
          transform: {
            position: { x: 0, y: low, z: 0 },
            rotation: { x: 1, y: 0, z: 0, w: 0 },
          },
        },
        from: "contact",
        to: "release",
        margin,
      },
    ).modifiers[0]!;
    const samples: number[] = [];
    for (
      let seconds: number = phases.at("contact");
      seconds <= phases.at("release") + EPSILON;
      seconds += 1 / 30
    )
      samples.push(seconds);
    TestValidator.predicate(
      `${name}: under keeps the margin at every 1/30 s sample`,
      samples.every(
        (seconds: number): boolean =>
          low -
            crown(
              body,
              passing.write({
                posture: standing,
                seconds,
                before: (): IAutoMovieMotionHumanPosture => standing,
              }),
            ) >=
          margin - HumanDuck.CONTACT,
      ),
    );
  }
}

/* The highest point of the head's colliders, world metres. */
function crown(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
): number {
  const head: ReadonlySet<AutoMovieHumanoidBone> =
    new Set<AutoMovieHumanoidBone>(["head"]);
  const bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    resolveHumanTrunk(body, posture, posture.joints, undefined, head);
  let top: number = -Infinity;
  for (const part of prepareHumanCollidersPlaced(body, head)(bones))
    for (const shape of part.shapes)
      top = Math.max(
        top,
        AutoMovieEnginePhysics.physicalShapeSpan(part.pose, shape, {
          x: 0,
          y: 1,
          z: 0,
        })[1],
      );
  return top;
}

/*
 * The kind and axis of the refusal a call throws, and whether its feasible
 * range's minimum lies above a height; null when it returns.
 */
function refusal(
  run: () => unknown,
  height: number,
): readonly [string, string, boolean] | null {
  const refused: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    run,
  );
  if (refused === null) return null;
  const feasible: AutoMovieMotionHumanRefusal["feasible"] = refused.feasible;
  return [
    refused.kind,
    refused.axis,
    feasible !== null &&
      feasible.kind === "range" &&
      feasible.minimum !== null &&
      feasible.minimum > height,
  ];
}

/* Rounding of an angle or a second, in its unit. */
const EPSILON: number = 1e-9;
