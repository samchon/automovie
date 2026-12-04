import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanFrame as Frame,
} from "@automovie/motions";
import { assert } from "../../../../../test/src/support/unit";

import { captureRefusal } from "../../../../../test/src/features/internal/captureRefusal";
import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/features/internal/motionActionContext";
import { vclose } from "../../../../../test/src/features/internal/vclose";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const TOLERANCE: number = AutoMovieEngineFilmTolerance.REFINEMENT;

/**
 * Read a carried forearm place and a displayed partner's lap.
 *
 * Scenarios:
 * 1. The presented forearm sits in front of the waist and follows the root.
 * 2. One sparse partner observation supplies the thigh sites and heading
 *    at each of three action seconds, with the requested reaction delay.
 * 3. The lowest segment face uses one displayed link for all four normals.
 */
export async function test_motions_authoring_frame_presented_lap(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const base = motionActionContext(body, {}, { offset: 3 });
  const entry: IAutoMovieMotionHumanPosture = base.entry.posture;
  const raised = motionActionContext(
    body,
    {},
    {
      posture: { ...entry, root: { ...entry.root, y: entry.root.y + 0.3 } },
    },
  );
  const target = { type: "place", name: "presented", side: "left" } as const;
  const forearm = Frame.prepareAt(base, { target })(0);
  const lifted = Frame.prepareAt(raised, { target })(0);
  assert.ok(
    forearm.position.z > entry.root.z &&
    vclose(axis(forearm, UP), axis(lifted, UP), TOLERANCE) &&
    vclose(lifted.position, { ...forearm.position, y: forearm.position.y + 0.3 }, TOLERANCE),
    "presented forearm across the front",
  );
  assert.deepEqual(
    captureRefusal(AutoMovieMotionHumanRefusal, () => Frame.prepareAt(base, { target: { type: "place", name: "presented" } })(0))?.axis,
    "target.side",
    "presented side required",
  );

  const saves: number[] = [];
  const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    base.entry.pose,
  );
  const legs = [
    "leftUpperLeg",
    "rightUpperLeg",
    "leftLowerLeg",
    "rightLowerLeg",
  ] as const;
  const hipTurn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(
    { x: 1, y: 0, z: 0 },
  )(90);
  const partner: IAutoMovieMotionHumanActionContext["performer"] = () => ({
    body,
    root: (film) => ({ position: { x: film, y: 1, z: 0 }, yaw: 0 }),
    prepareBones: () => (film) => {
      saves.push(film);
      const shown: (IAutoMovieResolvedBone | undefined)[] = [...bones];
      for (const [i, bone] of legs.entries()) {
        const index: number = AutoMovieEngineBoneIndex[bone];
        shown[index] = {
          ...bones[index]!,
          worldPosition: { x: film + (i % 2 ? -0.1 : 0.1), y: 1, z: i < 2 ? 0 : 0.45 },
          worldRotation: hipTurn,
        };
      }
      return shown;
    },
  });
  const context = { ...base, performer: partner };
  const lap = Frame.prepareAt(context, {
    target: { type: "place", name: "lap", entity: "partner" },
    delay: 0.25,
  });
  const sites = (["thighFrontLeft", "thighFrontRight"] as const).map((site) =>
    Frame.prepareAt(context, {
      target: { type: "site", entity: "partner", site },
      delay: 0.25,
    }),
  );
  for (const t of [0, 0.5, 1]) {
    const prior: number = saves.length;
    const found: IAutoMovieRigidTransform = lap(t);
    assert.deepEqual(
      saves.slice(prior),
      [3 + t - 0.25],
      "one partner pose at the delayed film second",
    );
    const expected = AutoMovieEngineVector3.prepareLerp(
      sites[0]!(t).position,
      sites[1]!(t).position,
    )(0.5);
    assert.ok(
      vclose(found.position, expected) && vclose(axis(found, UP), UP) &&
    vclose(axis(found, FORWARD), FORWARD),
      `displayed lap at ${t}`,
    );
  }
  const under = Frame.prepareUnder(context, {
    entity: "partner",
    link: "leftUpperLeg",
    share: 0.5,
  });
  const before: number = saves.length;
  const face = under(0.5);
  assert.deepEqual(saves.slice(before), [3.5], "all four faces use one displayed bone");
  const readNormal = (candidate: typeof face): number =>
    axis(Frame.prepareAt(context, {
      target: { type: "segment", entity: "partner", link: "leftUpperLeg", share: 0.5, face: candidate },
    })(0.5), UP).y;
  const lowest: number = readNormal(face);
  assert.ok(
    (["front", "back", "left", "right"] as const).every((candidate) => lowest <= readNormal(candidate) + TOLERANCE),
    "the selected surface normal is the lowest",
  );
}

function axis(frame: IAutoMovieRigidTransform, axis: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(frame.rotation, axis);
}
