import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionMeetingRole,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { meetHumanSeatedReachGoal } from "./meetHumanSeatedReachGoal";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function seatedRole(
  body: IAutoMovieMotionHumanBody,
  subject: string,
  z: number,
  yaw: number,
): IAutoMovieMotionMeetingRole {
  const dir: number = yaw === 0 ? 1 : -1;
  const bones: ({ worldPosition: IAutoMovieVector3; worldRotation: IAutoMovieQuaternion } | undefined)[] = [];
  const set = (bone: keyof typeof AutoMovieEngineBoneIndex, p: IAutoMovieVector3): void => {
    bones[AutoMovieEngineBoneIndex[bone]] = { worldPosition: p, worldRotation: IDENTITY };
  };
  set("hips", { x: 0, y: 0.5, z });
  set("spine", { x: 0, y: 0.65, z });
  set("chest", { x: 0, y: 0.85, z });
  set("neck", { x: 0, y: 1.05, z });
  set("leftUpperLeg", { x: 0.1 * dir, y: 0.5, z });
  set("leftLowerLeg", { x: 0.1 * dir, y: 0.5, z: z + 0.45 * dir });
  return {
    name: subject,
    subject,
    body,
    posture: { root: { x: 0, y: 0.5, z }, yaw },
    bones,
    seated: true,
  };
}

describe("meetHumanSeatedReachGoal", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  test("returns the unleaned midpoint immediately when both arms already reach", () => {
    const a = seatedRole(body, "a", 0, 0);
    const b = seatedRole(body, "b", 1.0, 180);
    const mid = meetHumanSeatedReachGoal(
      [a, b],
      [{ shoulder: { x: 0, y: 1, z: 0 } }, { shoulder: { x: 0, y: 1, z: 1 } }],
      (s1, s2): IAutoMovieVector3 => {
        if (AutoMovieEngineVector3.distance(s1.shoulder, s2.shoulder) > 1.2)
          throw new Error("out of reach");
        return {
          x: (s1.shoulder.x + s2.shoulder.x) / 2,
          y: (s1.shoulder.y + s2.shoulder.y) / 2,
          z: (s1.shoulder.z + s2.shoulder.z) / 2,
        };
      },
    );
    assert.ok(Math.hypot(mid.x, mid.y - 1, mid.z - 0.5) < 1e-12);
  });

  test("bisects to the least common lean where both shoulders come within combined reach", () => {
    const a = seatedRole(body, "a", 0, 0);
    const b = seatedRole(body, "b", 1.4, 180);
    const limit: number = 1.2;
    const distance = meetHumanSeatedReachGoal(
      [a, b],
      [{ shoulder: { x: 0, y: 1, z: 0 } }, { shoulder: { x: 0, y: 1, z: 1.4 } }],
      (s1, s2): number => {
        const d: number = AutoMovieEngineVector3.distance(s1.shoulder, s2.shoulder);
        if (d > limit) throw new Error("too far");
        return d;
      },
    );
    assert.ok(distance <= limit && distance >= limit - 1e-5, `distance=${distance}`);
  });

  test("throws the resolver's own error from the full lean when the partners cannot meet", () => {
    const a = seatedRole(body, "a", 0, 0);
    const b = seatedRole(body, "b", 5.0, 180);
    const sentinel: Error = new Error("cannot meet across 5 m");
    assert.throws(
      () =>
        meetHumanSeatedReachGoal(
          [a, b],
          [{ shoulder: { x: 0, y: 1, z: 0 } }, { shoulder: { x: 0, y: 1, z: 5 } }],
          (): number => {
            throw sentinel;
          },
        ),
      (error: unknown): boolean => error === sentinel,
    );
  });
});
