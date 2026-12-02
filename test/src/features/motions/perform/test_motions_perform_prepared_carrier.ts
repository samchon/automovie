import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedProp,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../internal/captureRefusal";
import { drivenCarrierFixture } from "../../internal/fixtures/drivenCarrierFixture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { preparedMotion } from "../../internal/prepared/preparedMotion";
import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";

/**
 * Playback publishes an independently driven carrier before fitting its hands.
 *
 * Scenarios:
 *
 * 1. The carrier starts, reaches the midpoint of its turn, and settles at the
 *    last key. The displayed hands keep their rigid contact offsets on both
 *    handles. Reading the same midpoint again reproduces its frame and hands.
 * 2. A schedule cut at the midpoint holds the carrier at the cut transform
 *    through the remainder of the film.
 * 3. A path that reads its own carrier root and two simultaneously placed paths
 *    both refuse.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the two-handle drive, the film cut that settles the prop, and the two refused root-track configurations.
 * @evidence contracts/development/testing.md#behavioral-verification Places a timed `AutoMovieMotionHumanCustody.push` through `AutoMovieMotionHumanPerformance`. Reads the carrier with `prop` and reconstructs both grip points from displayed `bones`. A second composition cuts the same push, and two malformed tracks exercise constructor admission.
 * @evidence contracts/development/testing.md#independent-expectations Contact and relax start at 0.4 and 1.4 action seconds, which are also film seconds at this entry. The stopped two-key curve gives shares 0, 0.5 and 1 at the opening, halfway and after the last key. World translation and yaw come from the authored keys. Each transform is checked within 1e-9 per position component and in absolute quaternion dot error. Transforming the authored handle offsets gives the 5 mm grip targets. The midpoint grip replay uses 1e-9 m per component. Cutting at 0.9/1.6 of the action gives the same half-share transform at the later 1.5 s read. A self-root input and an overlapping writer must report `parameter` and `channel`, respectively, on `props.carrier.track`.
 */
export async function test_motions_perform_prepared_carrier(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const prop: IAutoMovieMotionHumanProp = drivenCarrierFixture(body);
  const actor: IAutoMovieMotionHumanPerformer = {
    subject: "actor",
    body,
    at: { x: 0, y: 0, z: 0 },
    yaw: 0,
    proficiency: { type: "level", level: "trained" },
  };
  function stage(chain: AutoMovieMotionHumanChain): AutoMovieMotionHumanPerformance {
    return new AutoMovieMotionHumanPerformance({
      seed: "prepared-carrier",
      performers: [actor],
      props: [prop],
      composition: chain.node,
    });
  }
  const yaw: (degrees: number) => IAutoMovieRigidTransform["rotation"] =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  function frame(share: number): IAutoMovieRigidTransform {
    return {
      position: {
        x: 0.025 * share,
        y: prop.frame.position.y,
        z: 0.36 + 0.035 * share,
      },
      rotation: yaw(10 * share),
    };
  }
  const sides: readonly AutoMovieHumanSide[] = ["left", "right"];
  const push: AutoMovieMotionHumanChain = AutoMovieMotionHumanChain.subject("actor")
    .play({
      name: "push",
      params: {},
      template: (
        context: IAutoMovieMotionHumanActionContext,
      ): IAutoMovieMotionHumanPrepared => {
        const phases: IAutoMovieMotionHumanPhases =
          AutoMovieMotionHumanPhases.sequence(context, {
            phases: [
              { name: "approach", length: 0.4, fixed: true },
              { name: "contact", length: 1, fixed: true },
              { name: "relax", length: 0.2, fixed: true },
            ],
          });
        const base: IAutoMovieMotionHumanPreparedPart =
          AutoMovieMotionHumanBase.entered(context, { phases });
        const over: IAutoMovieMotionHumanActionContext =
          AutoMovieMotionHumanAuthoring.over(context, [base]);
        const part: IAutoMovieMotionHumanPreparedPart =
          AutoMovieMotionHumanCustody.push(over, {
            phases,
            carrier: prop.subject,
            handles: sides.map((side) => ({ side, site: side })),
            direction: "push",
            resistance: { type: "force", newtons: 0 },
            start: "contact",
            end: "relax",
            release: "end",
            path: [
              { time: "contact", pose: frame(0) },
              { time: "relax", pose: frame(1) },
            ],
          });
        return {
          ...AutoMovieMotionHumanAuthoring.prepare(context, {
            phases,
            base,
            parts: [part],
          }),
          interrupts: {
            pause: [
              {
                window: { start: 0, end: 1 },
                kind: "inertialize",
                entry: 0,
                blend: 0,
              },
            ],
          },
        };
      },
    });
  const playback: AutoMovieMotionHumanPerformance = stage(push);
  const bones: (t: number) => IAutoMovieResolvedBones = playback.bones("actor");
  const driven: (t: number) => IAutoMovieRigidTransform = playback.prop(prop.subject);
  const stand: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, {
    props: [prop],
  });
  const offsets: IAutoMovieVector3[] = sides.map(
    (side: AutoMovieHumanSide): IAutoMovieVector3 =>
      AutoMovieMotionHumanGrip.prepareAt(stand, {
        side,
        target: { type: "site", entity: prop.subject, site: side },
      })(0).goal.contact!,
  );
  function grips(t: number): IAutoMovieVector3[] {
    const shown: IAutoMovieResolvedBones = bones(t);
    return sides.map((side: AutoMovieHumanSide, i: number): IAutoMovieVector3 => {
      const hand = shown[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
      return AutoMovieEngineVector3.add(
        hand.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(hand.worldRotation, offsets[i]!),
      );
    });
  }
  const midpoint: IAutoMovieVector3[] = grips(0.9);
  // At halfway, the two-key quintic has completed half its displacement.
  for (const [t, share] of [[0.4, 0], [1.5, 1], [0.9, 0.5]] as const) {
    const expected: IAutoMovieRigidTransform = frame(share);
    expectFrame(`carrier at ${t} s`, driven(t), expected);
    const point: ReturnType<typeof AutoMovieEngineRigidTransform.preparePoint> =
      AutoMovieEngineRigidTransform.preparePoint(expected);
    for (const [i, grip] of grips(t).entries()) {
      const contact: IAutoMovieVector3 = point(prop.affordances![i]!.frame.translation);
      const distance: number = AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(grip, contact),
      );
      TestValidator.predicate(
        `${sides[i]} grip follows its handle at ${t} s (gap ${distance} m, limit ${AutoMovieEngineFilmTolerance.SITE} m)`,
        distance <= AutoMovieEngineFilmTolerance.SITE,
      );
    }
  }
  TestValidator.predicate(
    "both hands replay at the midpoint",
    grips(0.9).every((point, i): boolean => vclose(point, midpoint[i]!, 1e-9)),
  );

  const cut: AutoMovieMotionHumanPerformance = stage(
    push.until({ type: "share", ratio: 0.9 / 1.6 }).play({
      name: "pause",
      params: {},
      template: (): IAutoMovieMotionHumanPrepared => preparedMotion.of([]),
    }),
  );
  expectFrame("the carrier holds the cut frame", cut.prop(prop.subject)(1.5), frame(0.5));

  const track: IAutoMovieMotionHumanPreparedProp = {
    type: "prop",
    prop: prop.subject,
    start: 0,
    end: 1,
    position: { times: [0, 1], width: 3, degree: 1, coefficients: [0, 1, 0, 0, 0, 0] },
    rotation: { times: [0, 1], width: 4, degree: 0, coefficients: [0, 0, 0], origins: [0, 0, 0, 1] },
  };
  function refused(motion: IAutoMovieMotionHumanPrepared): AutoMovieMotionHumanRefusal | null {
    return captureRefusal(AutoMovieMotionHumanRefusal, () =>
      stage(AutoMovieMotionHumanChain.subject("actor").play({
        name: "invalid-carrier-path",
        params: {},
        template: (): IAutoMovieMotionHumanPrepared => motion,
      })),
    );
  }
  const cycle: AutoMovieMotionHumanRefusal | null = refused({
    ...preparedMotion.of([{ ...track, input: "carrier-root", source: 0 }]),
    inputs: [{ name: "carrier-root", target: { type: "root", entity: prop.subject } }],
  });
  TestValidator.equals(
    "a self-dependent path refuses at preparation",
    [cycle?.kind, cycle?.axis],
    ["parameter", "props.carrier.track"],
  );
  const overlap: AutoMovieMotionHumanRefusal | null = refused(
    preparedMotion.of([track, { ...track, start: 0.25 }]),
  );
  TestValidator.equals(
    "simultaneous paths refuse on the carrier",
    [overlap?.kind, overlap?.axis],
    ["channel", "props.carrier.track"],
  );
}

/** Compare a prepared rigid frame to an independently specified pose. */
function expectFrame(
  label: string,
  actual: IAutoMovieRigidTransform,
  expected: IAutoMovieRigidTransform,
): void {
  TestValidator.predicate(
    label,
    vclose(actual.position, expected.position, 1e-9) &&
      qclose(actual.rotation, expected.rotation, 1e-9),
  );
}
