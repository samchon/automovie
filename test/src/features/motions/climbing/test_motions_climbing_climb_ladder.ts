import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanClimbLadder,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanLadder,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanDefaults } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanDefaults";
import { HumanLadder } from "../../../../../packages/motions/src/climbing/internal/HumanLadder";
import { climbLadder } from "../../../../../packages/motions/src/climbing/internal/climbLadder";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * Each ladder rung carries its own finite point and crown.
 *
 * Scenarios:
 *
 * 1. A third center at 0.92 m and radius 0.02 m put its crown at 0.94 m.
 * 2. The third rung alone turns 30 degrees and narrows to 0.28 m. A reach beyond
 *    its end stops at 0.14 m along its visible axis.
 */
function materialContact(): void {
  const frame: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const section: IAutoMovieAffordance["frame"]["rotation"] =
    AutoMovieEngineQuaternion.fromAxisAngle({ x: 1, y: 0, z: 0 }, -90);
  function ladder(degrees: number): IAutoMovieMotionHumanLadder.ILadder {
    const affordances: IAutoMovieAffordance[] = [0.3, 0.6, 0.92].map(
      (y: number, k: number): IAutoMovieAffordance => ({
        id: `rung${k + 1}`,
        kind: "bar",
        extent: null,
        frame: {
          translation: { x: 0, y, z: 0 },
          rotation:
            k === 2
              ? AutoMovieEngineQuaternion.multiply(
                  AutoMovieEngineQuaternion.fromAxisAngle(
                    { x: 0, y: 0, z: 1 },
                    degrees,
                  ),
                  section,
                )
              : section,
          scale: { x: 1, y: 1, z: 1 },
        },
        aperture: k === 2 ? 0.04 : 0.03,
        length: k === 2 ? 0.28 : 0.42,
      }),
    );
    function prop(): IAutoMovieMotionHumanPropReader {
      return {
        prop: {
          subject: "ladder",
          fixed: true,
          frame,
          points: {},
          affordances,
        },
        frame: (): IAutoMovieRigidTransform => frame,
      };
    }
    return HumanLadder({ prop, start: 0 }, "ladder");
  }
  const upright: ReturnType<typeof HumanLadder.prepareRung> =
    HumanLadder.prepareRung(ladder(0));
  TestValidator.predicate(
    "third crown uses the third center and radius",
    nclose(upright(3, 0, "crown").y, 0.94, 1e-12),
  );
  const angled: ReturnType<typeof HumanLadder.prepareRung> =
    HumanLadder.prepareRung(ladder(30));
  const cosine: number = Math.sqrt(3) / 2;
  TestValidator.predicate(
    "shuffled reads retain the finite rung and its own crown frame",
    vclose(angled(3, 0.4), { x: 0.14 * cosine, y: 0.99, z: 0 }, 1e-12) &&
      vclose(angled(1, 0, "crown"), { x: 0, y: 0.315, z: 0 }, 1e-12) &&
      vclose(
        angled(3, 0.4, "crown"),
        { x: 0.14 * cosine - 0.01, y: 0.99 + 0.02 * cosine, z: 0 },
        1e-12,
      ),
  );
}

/**
 * A planned climb of two rungs: the four-beat lateral pattern on the hang
 * base, three limbs holding the ladder at every second.
 *
 * An m-average performer stands at the origin facing +Z before a fixture
 * ladder 0.35 m ahead whose eight rungs, 0.3 m apart from 0.3 m, are bar
 * affordances facing the climber.
 *
 * Scenarios:
 *
 * 1. The events run `handsOn`, then per beat the limb's `Release` and
 *    `Contact` in the order right hand, right foot, left hand, left foot,
 *    rung 1 then rung 2; `leftFootContact2` closes the climb.
 * 2. At every second on a 20 ms grid after `handsOn`, at least three limbs
 *    hold the ladder or the floor (three points of control).
 * 3. The climber faces the ladder within 15 degrees and its root stays between
 *    the rails (within the rung's 0.21 m half length) on the same grid.
 * 4. The left foot plants on the floor until its first move and on the
 *    ladder after; the right hand grips the ladder.
 * 5. At the end the left foot's ball socket stands on rung 2's crown in the
 *    foot's lateral place, within the `contact.point` default, and the right
 *    wrist lies within 12 cm, a palm's length, of its rung.
 */
async function plannedClimb(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const section: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
    { x: 1, y: 0, z: 0 },
    -90,
  );
  const affordances: IAutoMovieAffordance[] = Array.from(
    { length: 8 },
    (_: unknown, k: number): IAutoMovieAffordance => ({
      id: `rung${k + 1}`,
      kind: "bar",
      extent: null,
      frame: {
        translation: { x: 0, y: 0.3 * (k + 1), z: 0 },
        rotation: section,
        scale: { x: 1, y: 1, z: 1 },
      },
      aperture: 0.03,
      length: 0.42,
    }),
  );
  const frame: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0.35 },
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const ladder: IAutoMovieMotionHumanProp = {
    subject: "ladder",
    fixed: true,
    frame,
    points: {},
    affordances,
  };
  const placed: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanClimbLadder.IParams> =
    motionActionContext<IAutoMovieMotionHumanClimbLadder.IParams>(
      body,
      { ladder: "ladder", rungs: 2 },
      { props: [ladder] },
    );
  // The ladder stands still, so a rung's world frame is the ladder's
  // translation composed with the rung's own frame.
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanClimbLadder.IParams> =
    {
      ...placed,
      prop: (name: string): IAutoMovieMotionHumanPropReader => ({
        ...placed.prop(name),
        site: (id: string): IAutoMovieRigidTransform => {
          const rung: IAutoMovieAffordance = affordances.find(
            (a: IAutoMovieAffordance): boolean => a.id === id,
          )!;
          return {
            position: AutoMovieEngineVector3.add(
              frame.position,
              rung.frame.translation,
            ),
            rotation: rung.frame.rotation,
          };
        },
      }),
    };
  const plan: IAutoMovieMotionHumanClimbLadder.IPlan = climbLadder.plan(context);
  const at = (name: string): number =>
    plan.events.find((e: IAutoMovieMotionEvent): boolean => e.name === name)!
      .share * plan.duration;

  const order: string[] = ["handsOn"];
  for (const n of [1, 2])
    for (const limb of ["rightHand", "rightFoot", "leftHand", "leftFoot"])
      order.push(`${limb}Release${n}`, `${limb}Contact${n}`);
  const seconds: number[] = order.map(at);
  TestValidator.predicate(
    "the beats follow the four-beat lateral order and the last contact closes the climb",
    seconds.every(
      (s: number, i: number): boolean => i === 0 || s >= seconds[i - 1]!,
    ) && nclose(at("leftFootContact2"), plan.duration, 1e-9),
  );

  const limbs: readonly IAutoMovieMotionHumanContactWindow["part"][] = [
    "leftHand",
    "rightHand",
    "leftFoot",
    "rightFoot",
  ];
  function holding(share: number): number {
    return limbs.filter((part: IAutoMovieMotionHumanContactWindow["part"]) =>
      plan.contacts.some(
        (w: IAutoMovieMotionHumanContactWindow): boolean =>
          w.part === part && w.from <= share && share <= w.to,
      ),
    ).length;
  }
  const grid: number[] = [];
  for (let s: number = at("handsOn"); s <= plan.duration; s += 0.02)
    grid.push(s / plan.duration);
  TestValidator.predicate(
    "three limbs hold at every second after the hands are on",
    grid.every((share: number): boolean => holding(share) >= 3),
  );

  // The ladder faces -Z with its rungs centred on x = 0, so the climber faces
  // it at yaw 0 and is centred while the hips stay between the rails.
  const postures = grid.map((share: number) => plan.posture(share * plan.duration));
  TestValidator.predicate(
    "the climber faces the ladder and stays centred between its rails",
    postures.every(
      (posture): boolean =>
        Math.abs(AutoMovieEngineMath.wrapDegrees(posture.yaw)) <= 15 &&
        Math.abs(posture.root.x) <= 0.21,
    ),
  );
  const left: IAutoMovieMotionHumanContactWindow[] = plan.contacts.filter(
    (w: IAutoMovieMotionHumanContactWindow): boolean => w.part === "leftFoot",
  );
  TestValidator.predicate(
    "the left foot plants on the floor first and on the ladder after; the right hand grips the ladder",
    left[0]?.support.kind === "ground" &&
      left.at(-1)?.support.kind === "prop" &&
      plan.contacts.some(
        (w: IAutoMovieMotionHumanContactWindow): boolean =>
          w.part === "rightHand" &&
          w.kind === "grip" &&
          w.support.kind === "prop",
      ),
  );

  function joint(
    s: number,
    bone: "leftToes" | "rightHand" | "leftFoot",
  ): IAutoMovieVector3 {
    return poseBones(body, resolveHumanPosture(body, plan.posture(s))).get(
      bone,
    )!.worldPosition;
  }
  // The ball of the foot, the sole's contact under the toes' joint, as the
  // body's own socket places it on the posed foot.
  function ball(s: number): IAutoMovieVector3 {
    const socket: typeof body.surfaces.sockets.ballLeft =
      body.surfaces.sockets.ballLeft;
    return AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace(
      socket,
      poseBones(body, resolveHumanPosture(body, plan.posture(s))).get(
        socket.bone,
      )!,
    ).point;
  }
  const lateral: number = joint(0, "leftFoot").x;
  const crown: IAutoMovieVector3 = { x: lateral, y: 0.6 + 0.015, z: 0.35 };
  const hands: number =
    Math.round((joint(at("handsOn"), "rightHand").y - 0.3) / 0.3) + 1;
  TestValidator.predicate(
    "the left foot's ball stands on rung 2's crown and the right wrist lies by its rung",
    vclose(
      ball(plan.duration),
      crown,
      AutoMovieMotionHumanDefaults.number(context, { key: "contact.point" })
        .value,
    ) &&
      AutoMovieEngineVector3.distance(joint(plan.duration, "rightHand"), {
        x: body.rest.get("rightUpperArm")!.x,
        y: 0.3 * (hands + 2),
        z: 0.35,
      }) < 0.12,
  );
}

/**
 * `climbLadder`'s unit contract: its rung geometry and a planned climb.
 *
 * Its parts, each documented with its own scenarios:
 *
 * - `materialContact`: each ladder rung carries its own finite point and
 *   crown.
 * - `plannedClimb`: a planned climb of two rungs on the hang base.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines the finite rung frames, the four-beat order, three points of control and the rung placements.
 * @evidence contracts/development/testing.md#behavioral-verification Exercises posed rung geometry and a whole climb plan on a typed fixture ladder.
 * @evidence contracts/development/testing.md#independent-expectations A 0.92 m rung center plus 0.02 m radius puts the crown at 0.94 m; rung 2 at 0.6 m plus its 0.015 m radius is the crown; three limbs of four hold between beats.
 */
export async function test_motions_climbing_climb_ladder(): Promise<void> {
  materialContact();
  await plannedClimb();
}
