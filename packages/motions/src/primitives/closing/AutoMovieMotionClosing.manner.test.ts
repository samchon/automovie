import type { IAutoMovieRig, IAutoMovieStagingBody } from "@automovie/interface";
import { describe, test } from "vitest";

import { LEVEL } from "../../internal/statement/LEVEL";
import { ORIGIN } from "../../internal/statement/ORIGIN";
import { onPart } from "../../internal/statement/onPart";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { checkManner } from "../../internal/test/staging/checkManner";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionClosing } from "./AutoMovieMotionClosing";

useStageCompiler();

/** Metres along +X between the one that the manner names and the one beside it. */
const xOf = (who: checkManner.Who): number => (who === "named" ? 0 : 3);

/** A jaw that slides along +X. Its value is the distance of its face from the middle. */
const PRESS: IAutoMovieRig = {
  type: "rig", id: "press",
  materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
  links: [
    { id: "bed", mass: null, solids: [] },
    {
      id: "jaw", mass: { mass: 0.2, centre: ORIGIN, moments: { x: 1e-4, y: 1e-4, z: 1e-4 }, products: ORIGIN },
      solids: [{ kind: "box", id: "face", material: "steel", halfExtents: { x: 0.01, y: 0.03, z: 0.03 }, transform: { position: { x: 0.01, y: 0, z: 0 }, rotation: LEVEL } }],
    },
  ],
  joints: [{
    id: "slide", parent: "bed", child: "jaw", frame: { position: ORIGIN, rotation: LEVEL },
    motion: { type: "axes", axes: [{ id: "along", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: 0, most: 0.12 }, rest: 0.08 }] },
  }],
};

const block = (who: checkManner.Who, id: string, x: number, y: number, z: number): IAutoMovieStagingBody =>
  placeBox({ id: `${id} of ${who}`, half: { x: 0.02, y: 0.1, z: 0.02 }, mass: null, at: { x: xOf(who) + x, y, z } });

describe("AutoMovieMotionClosing under a manner", (): void => {
  test("a manner draws how wide and how long a member opens, and the member closes all the same", (): void => {
    checkManner({
      seconds: 2.5, props: (["named", "beside"] as const).map((who) => block(who, "block", 0, 0, 0)),
      body: (id) => ({ id, rig: { ...PRESS, id }, fixed: true, start: { in: { type: "world" }, place: { position: { x: xOf(id), y: 0, z: 0 }, rotation: LEVEL } } }),
      act: (who, { opens, closes, lasts }) => [AutoMovieMotionClosing.close({
        id: `${who} grips`, from: STAGE_START, on: { bodies: [`block of ${who}`] }, arrives: 0.4, closes, depth: 0.001, lasts, parts: null,
        opens: [{ coordinate: { body: who, of: "slide" }, value: opens, spread: 0.001 }],
        members: [{ solid: { body: who, part: "jaw" }, by: [{ body: who, of: "slide" }], later: 0, spread: 0.001 }],
      })],
      drawn: {
        opens: { mean: 0.09, spread: 0.02, error: 0.001001 },
        closes: { mean: 0.6, spread: 0.1, error: 0.001001 },
        lasts: { mean: 0.8, spread: 0.2, error: 0.001001 },
      },
      read: (played, who) => {
        const [open, closed, end] = ["open", "closed", "end"].map((name) => played.second(`${who} grips/${name}`)) as [number, number, number];
        return { opens: played.value(who, "slide", open), closes: closed - open, lasts: end - closed };
      },
      holds: (played, who) => {
        for (const name of ["closed", "end"]) assertNear(played.value(who, "slide", played.second(`${who} grips/${name}`)), 0.02, `${who} touches at its ${name}`, 0.0021);
      },
    });
  });

  test("a manner draws when a member comes into its gap and how long it stays there", (): void => {
    checkManner({
      seconds: 2.5, props: (["named", "beside"] as const).flatMap((who) => [block(who, "one", -0.05, 0.7, 0.7), block(who, "two", 0.15, 0.7, 0.7)]),
      body: (id) => placeReacher({ id, length: 0.5, at: { x: xOf(id), y: 0, z: 0 } }),
      act: (who, { arrives, lasts }) => [AutoMovieMotionClosing.thread({
        id: `${who} threads`, from: STAGE_START, arrives, lasts,
        members: [{
          frame: onPart(who, "tip"), gap: [onPart(`one of ${who}`, "middle"), onPart(`two of ${who}`, "middle")], by: ["turn", "lift", "bend"].map((of) => ({ body: who, of })),
          hold: { x: { type: "held", value: 0 }, y: { type: "held", value: 0 }, z: { type: "held", value: 0 } },
        }],
      })],
      drawn: { arrives: { mean: 1, spread: 0.2, error: 0.001001 }, lasts: { mean: 0.8, spread: 0.3, error: 0.001001 } },
      read: (played, who) => {
        const arrival = played.second(`${who} threads/arrival`);
        return { arrives: arrival, lasts: played.second(`${who} threads/end`) - arrival };
      },
      holds: (played, who) => {
        for (const name of ["arrival", "end"])
          assertNear(distanceOf(played.frame(who, "tip", played.second(`${who} threads/${name}`)).position, { x: xOf(who) + 0.05, y: 0.7, z: 0.7 }), 0, `${who} is in its gap at its ${name}`);
      },
    });
  });
});
