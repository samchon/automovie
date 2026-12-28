import { AutoMovieArchetypeBow, AutoMovieArchetypeHandgun, AutoMovieArchetypeStagePercussionRifle } from "@automovie/archetypes";
import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertNear } from "../test/staging/assertNear";
import { distanceOf } from "../test/staging/distanceOf";
import type { IPlacedModel } from "../test/staging/IPlacedModel";
import { placeModel } from "../test/staging/placeModel";
import { playActs } from "../test/staging/playActs";
import { useStageCompiler } from "../test/staging/useStageCompiler";
import { ORIGIN } from "../statement/ORIGIN";
import { triggerDrawn } from "./triggerDrawn";

useStageCompiler();

const TRAVEL: number = 0.012;
const pistol = (id: string): IPlacedModel => placeModel({
  declaration: AutoMovieArchetypeHandgun.create({ id, frame: "fullSize", model: "g17", gripDepth: 0.05, triggerTravel: TRAVEL }, 1), at: ORIGIN, fixed: true,
});

/** Where the draw of a weapon's trigger brings the finger, and a point one metre out of it toward the finger. */
function meetsAt({ body, declaration }: IPlacedModel): { readonly place: IAutoMovieVector3; readonly toward: IAutoMovieVector3 } {
  const { a } = triggerDrawn({ thing: body.id, travel: TRAVEL, body: "a", side: "right", meets: 0.1, releases: 0.15 }).by;
  assert.ok(a.type === "body" && a.frame !== undefined);
  const frame = playActs({ seconds: 0.1, gravity: 0, bodies: [body], declarations: [declaration], statements: [] }).frame(a.body, a.frame, 0);
  const out = AutoMovieGeometryRigidTransform.prepareCompose(frame)({ position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } });
  return { place: frame.position, toward: out.position };
}

describe("The finger that draws a trigger", (): void => {
  // The barrel runs along +Z. A pistol and a rifle are drawn back, and the bar under a crossbow is drawn up.
  test.each([
    ["a pistol", { x: 0, y: 0, z: 1 }, () => pistol("weapon")],
    ["a rifle", { x: 0, y: 0, z: 1 }, () => placeModel({ declaration: AutoMovieArchetypeStagePercussionRifle.create({ id: "weapon", cap: true }), at: ORIGIN, fixed: true })],
    ["a crossbow", { x: 0, y: -1, z: 0 }, () => placeModel({ declaration: AutoMovieArchetypeBow.create({ kind: "crossbow", id: "weapon", spanning: "stirrup", triggerTravel: 0.01 }, 1), at: ORIGIN, fixed: true })],
  ] as const)("finds the face of the trigger of %s, which looks at the finger", (_, faces, weapon): void => {
    const { place, toward } = meetsAt(weapon());
    assertNear(distanceOf(toward, { x: place.x + faces.x, y: place.y + faces.y, z: place.z + faces.z }), 0, "the face");
  });

  test("goes with the trigger by its whole travel", (): void => {
    const { body, declaration } = pistol("drawn");
    const rest = meetsAt(pistol("weapon")).place;
    const drawn = meetsAt({ ...pistol("drawn"), declaration, body: { ...body, start: { ...body.start!, values: [{ of: "trigger", value: TRAVEL }] } } }).place;
    assertNear(distanceOf(drawn, { ...rest, z: rest.z - TRAVEL }), 0, "it is drawn back");
  });
});
