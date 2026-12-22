import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieCompilerLocation,
  IAutoMovieMotionFrameTarget,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanClearance } from "../../../../index";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import { listMotionFeatureTimes } from "../../../../executable/cases/feature/listMotionFeatureTimes";
import { playMotionFeatureCase } from "../../../../executable/cases/feature/playMotionFeatureCase";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

/** The bodies every played case runs on, by their fixture names. */
const BODIES = ["m-average", "f-small"] as const;

/** The chest's regions kept off the wall. */
const CHEST = ["sternum", "chestLeft", "chestRight"] as const satisfies readonly AutoMovieHumanoidRegion[];

const SITE: number = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanClearance.test.ts",
  line: 24,
  column: 3,
};

describe("AutoMovieMotionHumanClearance", () => {
  test("keep holds the named parts the authored gap behind a surface that cuts the standing chest while the body is at it, and lets the body stand again after, for any body and gap", (): void => {
    const cases = BODIES.flatMap((body) => [0.02, 0.06].map((gap) => ({ body, gap, feature: cleared(body, gap) })));
    playHumanOperand.keeps(
      cases.map(({ feature }) => feature),
      Object.fromEntries(cases.map(({ body, gap, feature }) => [feature.name, [kept(feature, body, gap), { clear: true, upright: true }]])),
    );
  });

  test("stayBetween admits a standing chest between its two lines and refuses one past the second", (): void => {
    playHumanOperand.keeps([bounded(-1, 1)]);
    const outside = playMotionFeatureCase(motionSession(), bounded(-3, -2));
    assert.equal(outside.success, false);
  });
});

/**
 * A performer standing with a wall 3 cm inside the front of the chest, its
 * face toward them, keeping the chest `gap` behind it from `reach` to `pass`.
 */
function cleared(body: string, gap: number): IMotionFeatureCase {
  return {
    name: `clearance-keep-${body}-${gap}`,
    location,
    performers: [{ subject: "a", body }],
    composition: playHumanOperand.compose({
      location,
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
  const film = playMotionFeatureCase(motionSession(), feature);
  if (!film.success) return film.errors.map(({ reason }) => reason).join("\n");
  const wall: number = wallOf(name);
  const times = listMotionFeatureTimes(film.value, { type: "between", from: own("reach"), to: own("pass") });
  if (typeof times === "string") return times;
  const through: string[] = times.flatMap((t) => {
    const zs = chest(film.value, t);
    if (typeof zs === "string") return [zs];
    return zs.flatMap((z, i) => wall - z >= gap - SITE ? [] : [`${CHEST[i]} ${(wall - z).toFixed(4)} m behind at ${t} s`]);
  });
  const standing = chest(film.value, 0);
  const final = chest(film.value, film.value.interval.end);
  if (typeof standing === "string") return standing;
  if (typeof final === "string") return final;
  const moved: string[] = final.flatMap((z, i) =>
    Math.abs(z - standing[i]!) <= SITE ? [] : [`${CHEST[i]} ${(z - standing[i]!).toFixed(4)} m from standing`],
  );
  return { clear: through.length === 0 || through.slice(0, 3).join("; "), upright: moved.length === 0 || moved.join("; ") };
}

/** How far ahead each chest region lies on the compiled performer at a film second. */
function chest(film: IAutoMoviePerformanceReader, filmSecond: number): number[] | string {
  const sample = film.read({ filmSecond });
  if (!sample.success) return sample.errors.map(({ reason }) => reason).join("; ");
  const actor = sample.value.performers.find(({ id }) => id === "a");
  if (!actor) return "missing performer a";
  return CHEST.map((site) => {
    const frame = actor.frames.find((item) => item.type === "site" && item.path[0] === site);
    return frame ? frame.world.translation.z : Number.NaN;
  });
}

/** The wall's place: 3 cm behind the foremost chest region of the body standing as it enters. */
function wallOf(name: string): number {
  const feature: IMotionFeatureCase = {
    name: `clearance-measure-${name}`,
    location,
    performers: [{ subject: "a", body: name }],
    composition: playHumanOperand.compose({
      location,
      phases: [{ name: "stand", length: 0.5 }],
      declare: () => [],
    }),
    promises: CHEST.map((region) => ({
      type: "travel" as const,
      point: { type: "region" as const, region },
      from: { type: "film" as const, bound: "start" as const },
      to: { type: "film" as const, bound: "end" as const },
      maximum: 1,
    })),
  };
  const film = playMotionFeatureCase(motionSession(), feature);
  if (!film.success) return 0.1;
  const zs = chest(film.value, 0);
  if (typeof zs === "string" || zs.some((z) => !Number.isFinite(z))) return 0.1;
  return Math.max(...zs) - 0.03;
}

/** An event of the performer's played operations. */
function own(event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action: "act" };
}

/** A performer standing at the origin whose chest has to lie between two lines across the way, at these places ahead. */
function bounded(from: number, to: number): IMotionFeatureCase {
  const line = (z: number): IAutoMovieMotionFrameTarget => ({
    type: "world",
    transform: { position: { x: 0, y: 0, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
  return {
    name: `clearance-between-${from}-${to}`,
    location,
    performers: [{ subject: "a", body: "m-average" }],
    composition: playHumanOperand.compose({
      location,
      phases: [{ name: "stand", length: 0.5, event: true }],
      declare: () => [AutoMovieMotionHumanClearance.stayBetween({
        target: { type: "site", entity: "a", site: "sternum" },
        from: line(from),
        to: line(to),
        time: "stand",
      })],
    }),
    promises: [{ type: "order", instants: [own("stand"), { type: "film", bound: "end" }] }],
  };
}
