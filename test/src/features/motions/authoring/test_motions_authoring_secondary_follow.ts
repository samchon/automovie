import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSecondary,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanSecondary } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanSecondary";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * `AutoMovieMotionHumanSecondary.follow` swings a limp hand after its forearm
 * as an exact damped oscillator about the hand's shape at the window's
 * opening.
 *
 * On two standing bodies (m-average and f-small), the left hand following the
 * left forearm at 2 Hz with damping 0.3:
 *
 * 1. A still body leaves the hand's angles as they are at every second.
 * 2. A body gliding at a constant 1 m/s leaves them too: no acceleration, no
 *    swing.
 * 3. A body accelerating forward at 3 m/s² from the opening makes the hand trail:
 *    0.15 s in, the hand's tip lies behind where the forearm carries it by the
 *    oscillator's step response, (a / ω²)(1 − e^(−ζωt)(cos ω_d t + ζω / ω_d sin
 *    ω_d t)), within 10 % (the tip keeps its distance from the wrist, so its
 *    travel is that response's part across the hand).
 * 4. Reads in any order give the same angles.
 * 5. The part is one `layer` modifier reporting the `secondary.frequency` and
 *    `secondary.damping` defaults when both are absent, and none when both are
 *    given.
 * 6. Refusals: an empty chain on `chain`; a chain whose first bone does not hang
 *    from the driver on `chain[0]`; a frequency of 0 on `frequency`; a damping
 *    of −1 on `damping`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the still and gliding identities, the step response, determinism, the part's shape and each refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public owner on stored bodies, prepares and writes its modifier, and reads the hand's tip by forward kinematics.
 * @evidence contracts/development/testing.md#independent-expectations The trailing distance is the underdamped oscillator's closed-form step response to the carriage's acceleration; a still or uniformly moving carriage has no acceleration and so no response.
 */
export async function test_motions_authoring_secondary_follow(): Promise<void> {
  for (const name of ["m-average", "f-small"] as const) {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody(name);
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
    );
    const rest: IAutoMovieMotionHumanPosture = context.entry.posture;
    const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
      context,
      { approach: 0.6, hold: 0.8, release: 0.6 },
    );
    const props: IAutoMovieMotionHumanSecondary.IFollow = {
      phases,
      chain: ["leftHand"],
      driver: "leftLowerArm",
      frequency: 2,
      damping: 0.3,
      from: "contact",
      to: "end",
    };
    const from: number = phases.at("contact");
    function moved(
      shift: (seconds: number) => IAutoMovieVector3,
    ): (seconds: number) => IAutoMovieMotionHumanPosture {
      return (seconds: number): IAutoMovieMotionHumanPosture => {
        const by: IAutoMovieVector3 = shift(seconds);
        return {
          ...rest,
          root: {
            x: rest.root.x + by.x,
            y: rest.root.y + by.y,
            z: rest.root.z + by.z,
          },
        };
      };
    }
    function hand(
      write: IAutoMovieMotionHumanPosture,
    ): readonly [number, number, number] {
      return write.joints.leftHand ?? [0, 0, 0];
    }

    // 1-2. Still and gliding bodies.
    for (const [label, before] of [
      ["still", moved((): IAutoMovieVector3 => ZERO)],
      [
        "gliding",
        moved((s: number): IAutoMovieVector3 => ({ x: s, y: 0, z: 0 })),
      ],
    ] as const) {
      const modifier: IAutoMovieMotionHumanModifier = prepared(
        context,
        props,
        before,
      );
      TestValidator.predicate(
        `${name}: a ${label} body leaves the hand as it is`,
        [from, from + 0.2, from + 0.7, from + 1.3].every(
          (s: number): boolean => {
            const got: readonly [number, number, number] = hand(
              written(modifier, before, s),
            );
            const was: readonly [number, number, number] = hand(before(s));
            return got.every((v: number, i: number): boolean =>
              nclose(v, was[i]!, 1e-6),
            );
          },
        ),
      );
    }

    // 3. Accelerating forward: the hand trails by the step response.
    const a: number = 3;
    const pushed: (seconds: number) => IAutoMovieMotionHumanPosture = moved(
      (s: number): IAutoMovieVector3 => ({
        x: 0,
        y: 0,
        z: s > from ? 0.5 * a * (s - from) ** 2 : 0,
      }),
    );
    const accelerating: IAutoMovieMotionHumanModifier = prepared(
      context,
      props,
      pushed,
    );
    const t: number = 0.15;
    const trail: number =
      tip(body, written(accelerating, pushed, from + t)).z -
      tip(body, pushed(from + t)).z;
    const omega: number = 2 * Math.PI * 2;
    const zeta: number = 0.3;
    const damped: number = omega * Math.sqrt(1 - zeta * zeta);
    const expected: number =
      -(a / (omega * omega)) *
      (1 -
        Math.exp(-zeta * omega * t) *
          (Math.cos(damped * t) +
            ((zeta * omega) / damped) * Math.sin(damped * t)));
    TestValidator.predicate(
      `${name}: an accelerating body makes the hand trail by the step response (${(trail * 1000).toFixed(2)} mm, expected ${(expected * 1000).toFixed(2)} mm)`,
      trail < 0 && Math.abs(trail - expected) <= 0.1 * Math.abs(expected),
    );

    // 4. Order-free reads.
    const seconds: readonly number[] = [from + 0.4, from + 0.1, from + 0.9];
    const forward: string[] = [...seconds]
      .sort((x: number, y: number): number => x - y)
      .map((s: number): string =>
        JSON.stringify(hand(written(accelerating, pushed, s))),
      );
    const fresh: IAutoMovieMotionHumanModifier = prepared(
      context,
      props,
      pushed,
    );
    const shuffled: Map<number, string> = new Map(
      seconds.map((s: number): [number, string] => [
        s,
        JSON.stringify(hand(written(fresh, pushed, s))),
      ]),
    );
    TestValidator.predicate(
      `${name}: reads in any order give the same angles`,
      [...seconds]
        .sort((x: number, y: number): number => x - y)
        .every(
          (s: number, i: number): boolean => shuffled.get(s) === forward[i],
        ),
    );

    // 5. The part and its defaults.
    const defaulted: IAutoMovieMotionHumanAuthoring.IPart =
      AutoMovieMotionHumanSecondary.follow(context, {
        ...props,
        frequency: undefined,
        damping: undefined,
      });
    const given: IAutoMovieMotionHumanAuthoring.IPart =
      AutoMovieMotionHumanSecondary.follow(context, props);
    TestValidator.predicate(
      `${name}: one layer modifier, reporting the defaults it read`,
      defaulted.primitives.length === 0 &&
        defaulted.modifiers.length === 1 &&
        defaulted.modifiers[0]!.stage === "layer" &&
        JSON.stringify(
          defaulted.defaults.map(
            (use: IAutoMovieMotionHumanDefault.IUse): string => use.key,
          ),
        ) === JSON.stringify(["secondary.frequency", "secondary.damping"]) &&
        given.defaults.length === 0,
    );

    // 6. Refusals.
    const cases: readonly [
      string,
      Partial<IAutoMovieMotionHumanSecondary.IFollow>,
    ][] = [
      ["chain", { chain: [] }],
      ["chain[0]", { chain: ["leftHand"], driver: "leftUpperArm" }],
      ["frequency", { frequency: 0 }],
      ["damping", { damping: -1 }],
    ];
    for (const [axis, change] of cases)
      TestValidator.predicate(
        `${name}: refuses on ${axis}`,
        refusedOn(
          (): unknown =>
            AutoMovieMotionHumanSecondary.follow(context, {
              ...props,
              ...change,
            }),
          axis,
        ),
      );
  }
}

/* The part's modifier, prepared on a posture so far. */
function prepared(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanSecondary.IFollow,
  before: (seconds: number) => IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanModifier {
  const modifier: IAutoMovieMotionHumanModifier =
    AutoMovieMotionHumanSecondary.follow(context, props).modifiers[0]!;
  modifier.prepare!({ before });
  return modifier;
}

/* The modifier's target posture at a second. */
function written(
  modifier: IAutoMovieMotionHumanModifier,
  before: (seconds: number) => IAutoMovieMotionHumanPosture,
  seconds: number,
): IAutoMovieMotionHumanPosture {
  return modifier.write({ posture: before(seconds), seconds, before });
}

/* The left hand's tip, the centroid of its children's origins, world metres. */
function tip(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieVector3 {
  const children: AutoMovieHumanoidBone[] = body.skeleton.bones
    .filter((bone: IAutoMovieBone): boolean => bone.parent === "leftHand")
    .map((bone: IAutoMovieBone): AutoMovieHumanoidBone => bone.bone);
  const placed: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
    body,
    resolveHumanPosture(body, posture).pose,
    undefined,
    new Set<AutoMovieHumanoidBone>(children),
  );
  const sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const child of children) {
    const at: IAutoMovieVector3 = placed.get(child)!.worldPosition;
    sum.x += at.x / children.length;
    sum.y += at.y / children.length;
    sum.z += at.z / children.length;
  }
  return sum;
}

/* Whether a call refuses on the axis. */
function refusedOn(run: () => unknown, axis: string): boolean {
  try {
    run();
    return false;
  } catch (error: unknown) {
    return (
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "parameter" &&
      error.axis === axis
    );
  }
}

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
