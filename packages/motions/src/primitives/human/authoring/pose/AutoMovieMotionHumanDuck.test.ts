import { AutoMovieCoreFilmTolerance, AutoMovieCoreKinematics } from "@automovie/core";
import { AutoMovieGeometryBoneIndex } from "@automovie/geometry";
import { AutoMovieHumanoidBoneParents } from "@automovie/human";
import type { IAutoMovieMotionHumanBody, IAutoMovieResolvedBones } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanDuck } from "../../../../index";
import { FamilyCaseKit } from "../../../../executable/cases/FamilyCaseKit";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import { listMotionFeatureTimes } from "../../../../executable/cases/feature/listMotionFeatureTimes";
import { playMotionFeatureCase } from "../../../../executable/cases/feature/playMotionFeatureCase";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

/** The bodies every played case runs on, by their fixture names. */
const BODIES = ["m-average", "f-small"] as const;

/** The head's regions a duck keeps under the edge. */
const HEAD = ["crown", "forehead", "headBack"] as const;

describe("AutoMovieMotionHumanDuck", () => {
  test("bowJoints lists a fresh chain from the lower spine up to the head, each joint the parent of the next", (): void => {
    const joints = AutoMovieMotionHumanDuck.bowJoints();
    assert.deepEqual(
      { first: joints[0], last: joints.at(-1), chained: joints.slice(1).every((bone, i) => AutoMovieHumanoidBoneParents[bone] === joints[i]) },
      { first: "spine", last: "head", chained: true },
    );
    joints.push("hips");
    assert.deepEqual(AutoMovieMotionHumanDuck.bowJoints().includes("hips"), false);
  });

  test("under keeps the whole head the authored margin below the edge while it is under it, and lets the head rise again after, for any body, edge and margin", (): void => {
    const cases = BODIES.flatMap((body) => [
      { body, drop: 0.05, margin: 0.05 },
      { body, drop: 0.15, margin: 0.05 },
      { body, drop: 0.05, margin: 0.1 },
    ].map((staged) => ({ ...staged, feature: ducked(staged.body, staged.drop, staged.margin) })));
    playHumanOperand.keeps(
      cases.map(({ feature }) => feature),
      Object.fromEntries(cases.map(({ body, drop, margin, feature }) => [feature.name, [kept(feature, body, drop, margin), { under: true, risen: true }]])),
    );
  });
});

/**
 * A performer standing still under an edge `drop` metres below the head's
 * joint at rest, the head kept `margin` below it from `pass` to `rise`.
 */
function ducked(body: string, drop: number, margin: number): IMotionFeatureCase {
  const edge: number = headOf(body) - drop;
  return {
    name: `duck-under-${body}-${drop}-${margin}`,
    performers: [{ subject: "a", body }],
    composition: playHumanOperand.compose({
      phases: [
        { name: "wait", length: 0.6 },
        { name: "pass", length: 0.8, event: true },
        { name: "rise", length: 1, event: true },
      ],
      declare: () => [AutoMovieMotionHumanDuck.under({
        // The edge's surface faces down, toward the head under it.
        edge: { type: "world", transform: { position: { x: 0, y: edge, z: 0 }, rotation: { x: 1, y: 0, z: 0, w: 0 } } },
        start: "pass",
        end: "rise",
        margin,
      })],
    }),
    promises: [{ type: "order", instants: [own("pass"), own("rise")] }],
  };
}

/**
 * Whether every head region stays `margin` below the edge from `pass` to
 * `rise`, and is back at its standing height at the film's end; else where not.
 */
function kept(
  feature: IMotionFeatureCase,
  name: string,
  drop: number,
  margin: number,
): { under: true | string; risen: true | string } | string {
  const film = playMotionFeatureCase(feature);
  if (!film.success) return film.errors.map(({ axis, reason }) => `${axis}: ${reason}`).join("\n");
  const { body } = FamilyCaseKit.body(name);
  const edge: number = headOf(name) - drop;
  const times = listMotionFeatureTimes(film.value, { type: "between", from: own("pass"), to: own("rise") });
  if (typeof times === "string") return times;
  const above: string[] = times.flatMap((t) => heads(body, film.value.bones("a")(t))
    .flatMap((y, i) => y <= edge - margin + AutoMovieCoreFilmTolerance.SITE ? [] : [`${HEAD[i]} ${(y - edge + margin).toFixed(4)} m too high at ${t} s`]));
  const standing = heads(body, film.value.bones("a")(0));
  const ended = heads(body, film.value.bones("a")(film.value.end));
  const low: string[] = ended.flatMap((y, i) => Math.abs(y - standing[i]!) <= AutoMovieCoreFilmTolerance.SITE ? [] : [`${HEAD[i]} ${(y - standing[i]!).toFixed(4)} m from standing`]);
  return {
    under: above.length === 0 || above.slice(0, 3).join("; "),
    risen: low.length === 0 || low.join("; "),
  };
}

/** The heights of the head's regions on resolved bones. */
function heads(body: IAutoMovieMotionHumanBody, bones: IAutoMovieResolvedBones): number[] {
  return HEAD.map((region) => {
    const surface = body.surfaces.regions[region];
    return AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(surface)(bones[AutoMovieGeometryBoneIndex[surface.bone]]!).y;
  });
}

/** The height of the head's joint on a body standing at rest. */
function headOf(name: string): number {
  return FamilyCaseKit.body(name).body.rest[AutoMovieGeometryBoneIndex.head]!.y;
}

/** An event of the performer's played operations. */
function own(event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action: "act" };
}
