import { AutoMovieCoreFilmTolerance, AutoMovieCoreKinematics } from "@automovie/core";
import { AutoMovieGeometryBoneIndex } from "@automovie/geometry";
import type { AutoMovieHumanoidRegion, IAutoMovieMotionHumanBody, IAutoMovieResolvedBones } from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanClearance, AutoMovieMotionHumanPose } from "../../../../index";
import { FamilyCaseKit } from "../../../../executable/cases/FamilyCaseKit";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import { listMotionFeatureTimes } from "../../../../executable/cases/feature/listMotionFeatureTimes";
import { playMotionFeatureCase } from "../../../../executable/cases/feature/playMotionFeatureCase";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

/** The bodies every played case runs on, by their fixture names. */
const BODIES = ["m-average", "f-small"] as const;

/** The chest's regions kept off the wall. */
const CHEST = ["sternum", "chestLeft", "chestRight"] as const satisfies readonly AutoMovieHumanoidRegion[];

describe("AutoMovieMotionHumanClearance", () => {
  test("keep holds the named parts the authored gap behind a surface that cuts the standing chest while the body is at it, and lets the body stand again after, for any body and gap", (): void => {
    const cases = BODIES.flatMap((body) => [0.02, 0.06].map((gap) => ({ body, gap, feature: cleared(body, gap) })));
    playHumanOperand.keeps(
      cases.map(({ feature }) => feature),
      Object.fromEntries(cases.map(({ body, gap, feature }) => [feature.name, [kept(feature, body, gap), { clear: true, upright: true }]])),
    );
  });
});

/**
 * A performer standing with a wall 3 cm inside the front of the chest, its
 * face toward them, keeping the chest `gap` behind it from `reach` to `pass`.
 */
function cleared(body: string, gap: number): IMotionFeatureCase {
  return {
    name: `clearance-keep-${body}-${gap}`,
    performers: [{ subject: "a", body }],
    composition: playHumanOperand.compose({
      phases: [
        { name: "wait", length: 0.6 },
        { name: "reach", length: 0.8, event: true },
        { name: "pass", length: 1, event: true },
      ],
      declare: () => [AutoMovieMotionHumanClearance.keep({
        regions: CHEST,
        // A quarter turn about -X takes the surface's +Y onto -Z, toward the body.
        obstacle: { type: "surface", frame: { type: "world", transform: { position: { x: 0, y: 0, z: wallOf(body) }, rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 } } } },
        gap,
        start: "reach",
        end: "pass",
      })],
    }),
    promises: [{ type: "order", instants: [own("reach"), own("pass")] }],
  };
}

/** Whether the chest stays `gap` behind the wall over the passage and is back where it stood at the end; else where not. */
function kept(
  feature: IMotionFeatureCase,
  name: string,
  gap: number,
): { clear: true | string; upright: true | string } | string {
  const film = playMotionFeatureCase(feature);
  if (!film.success) return film.errors.map(({ axis, reason }) => `${axis}: ${reason}`).join("\n");
  const { body } = FamilyCaseKit.body(name);
  const wall: number = wallOf(name);
  const times = listMotionFeatureTimes(film.value, { type: "between", from: own("reach"), to: own("pass") });
  if (typeof times === "string") return times;
  const through: string[] = times.flatMap((t) => chest(body, film.value.bones("a")(t))
    .flatMap((z, i) => wall - z >= gap - AutoMovieCoreFilmTolerance.SITE ? [] : [`${CHEST[i]} ${(wall - z).toFixed(4)} m behind at ${t} s`]));
  const standing = chest(body, film.value.bones("a")(0));
  const moved: string[] = chest(body, film.value.bones("a")(film.value.end))
    .flatMap((z, i) => Math.abs(z - standing[i]!) <= AutoMovieCoreFilmTolerance.SITE ? [] : [`${CHEST[i]} ${(z - standing[i]!).toFixed(4)} m from standing`]);
  return { clear: through.length === 0 || through.slice(0, 3).join("; "), upright: moved.length === 0 || moved.join("; ") };
}

/** How far ahead each chest region lies on resolved bones. */
function chest(body: IAutoMovieMotionHumanBody, bones: IAutoMovieResolvedBones): number[] {
  return CHEST.map((region) => {
    const surface = body.surfaces.regions[region];
    return AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(surface)(bones[AutoMovieGeometryBoneIndex[surface.bone]]!).z;
  });
}

/** The wall's place: 3 cm behind the foremost chest region of the body standing as it enters. */
function wallOf(name: string): number {
  const { body } = FamilyCaseKit.body(name);
  const context = motionActionContext(body, {});
  const bones = body.poseResolution.resolveMap(AutoMovieMotionHumanPose.prepareResolve(context)(context.entry.posture));
  return Math.max(...chest(body, bones)) - 0.03;
}

/** An event of the performer's played operations. */
function own(event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action: "act" };
}
