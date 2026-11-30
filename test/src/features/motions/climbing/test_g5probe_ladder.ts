import {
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

import { HumanLadder } from "../../../../../packages/motions/src/climbing/internal/HumanLadder";
import { climbLadder } from "../../../../../packages/motions/src/climbing/internal/climbLadder";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";


export async function test_g5probe_ladder(): Promise<void> {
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
  const lateral: number = joint(0, "leftFoot").x;
  const crown: IAutoMovieVector3 = { x: lateral, y: 0.6 + 0.015, z: 0.35 };
  const hands: number =
    Math.round((joint(at("handsOn"), "rightHand").y - 0.3) / 0.3) + 1;
  const end = plan.duration;
  console.log("G5PROBE toes", JSON.stringify(joint(end, "leftToes")), "crown", JSON.stringify(crown));
  console.log("G5PROBE foot", JSON.stringify(joint(end, "leftFoot")));
  console.log("G5PROBE wrist", JSON.stringify(joint(end, "rightHand")), "hands", hands, "target", JSON.stringify({ x: body.rest.get("rightUpperArm")!.x, y: 0.3 * (hands + 2), z: 0.35 }));
  console.log("G5PROBE handsOn wrist", JSON.stringify(joint(at("handsOn"), "rightHand")));
  console.log("G5PROBE root end", JSON.stringify(plan.posture(end).root), "yaw", plan.posture(end).yaw);
}