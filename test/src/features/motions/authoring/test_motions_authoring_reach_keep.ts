import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanReach,
  IAutoMovieVector3,
} from "@automovie/interface";

import { stand } from "../../../../../packages/motions/src/compose/locomotion/stand";
import { AutoMovieMotionHumanAuthoring } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanClearance } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanClearance";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanReach";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { syntheticHumanPlan } from "../../internal/synthetic/syntheticHumanPlan";

const ARM: readonly AutoMovieHumanoidBone[] = [
  "rightUpperArm",
  "rightLowerArm",
  "rightHand",
];

export async function test_motions_authoring_reach_keep(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rest: IAutoMovieMotionHumanPosture = stand.posture(
    body,
    { x: 0, y: 0, z: 0 },
    0,
  );
  const shoulder: IAutoMovieVector3 = poseBones(
    body,
    motionActionContext(body, {}, { posture: rest }).entry.pose,
  ).get("rightUpperArm")!.worldPosition;
  const point: IAutoMovieVector3 = {
    x: shoulder.x,
    y: shoulder.y - 0.15,
    z: shoulder.z + 0.5,
  };
  const target: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: { position: point, rotation: AutoMovieEngineQuaternion.identity() },
  };
  for (const dx of [-0.3, -0.38, -0.46])
    for (const dz of [0.15, 0.3, 0.45])
      for (const yaw of [0, 180]) {
        const partner: IAutoMovieMotionHumanPosture = stand.posture(
          body,
          { x: shoulder.x + dx, y: 0, z: dz },
          yaw,
        );
        const context: IAutoMovieMotionHumanActionContext = motionActionContext(
          body,
          {},
          {
            posture: rest,
            partners: [
              {
                subject: "b",
                body,
                plan: syntheticHumanPlan({ duration: 2, posture: partner }),
              },
            ],
          },
        );
        const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
          context,
          { approach: 0.8, hold: 0.4 },
        );
        const props: IAutoMovieMotionHumanReach.IArm<string> = {
          phases,
          side: "right",
          stages: [
            {
              type: "goal",
              goal: { effector: { type: "hand", side: "right" }, target },
              at: "contact",
              until: "end",
            },
          ],
          from: "start",
        };
        function least(plan: IAutoMovieMotionHumanActionPlan): number[] {
          const out: number[] = [];
          for (let t = 0; t <= phases.duration + 1e-9; t += 1 / 30)
            out.push(
              Math.min(
                ...AutoMovieMotionHumanClearance.query(context, {
                  parts: ARM,
                  subjects: [{ type: "performer", subject: "b" }],
                  posture: plan.posture(t),
                  seconds: t,
                }).map((d) => d.distance),
              ),
            );
          return out;
        }
        try {
          const plain: number[] = least(
            AutoMovieMotionHumanAuthoring.act(context, {
              phases,
              base: AutoMovieMotionHumanBase.entered(context, { phases }),
              parts: [AutoMovieMotionHumanReach.arm(context, props)],
            }),
          );
          console.log(
            JSON.stringify({
              dx,
              dz,
              yaw,
              start: +plain[0]!.toFixed(4),
              end: +plain.at(-1)!.toFixed(4),
              min: +Math.min(...plain).toFixed(4),
            }),
          );
        } catch (error) {
          console.log(JSON.stringify({ dx, dz, yaw, error: String(error).slice(0, 160) }));
        }
      }
}
