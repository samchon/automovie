import type { IAutoMovieRig, IAutoMovieRigJoint, IAutoMovieRigLink, IAutoMovieStagingBody } from "@automovie/interface";
import { describe, test } from "vitest";

import { LEVEL } from "../../internal/statement/LEVEL";
import { ORIGIN } from "../../internal/statement/ORIGIN";
import { onPart } from "../../internal/statement/onPart";
import type { IPlayedActs } from "../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertJoined } from "../../internal/test/staging/assertJoined";
import { assertNear } from "../../internal/test/staging/assertNear";
import { checkVaried } from "../../internal/test/staging/checkVaried";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionClosing } from "./AutoMovieMotionClosing";

useStageCompiler();

const { actOf, placed, secondOf, span } = checkVaried;
const PAIR = ["named", "beside"] as const;
const SIDES = [{ id: "left", sign: 1 }, { id: "right", sign: -1 }] as const;

/** Two jaws that slide toward each other. The value of each is the distance of its face from the middle. */
const viceRig = (id: string): IAutoMovieRig => ({
  type: "rig", id,
  links: [{ id: "bed", mass: null, solids: [] }, ...SIDES.map(({ id: side, sign }): IAutoMovieRigLink => ({
    id: `${side}Jaw`, mass: { mass: 0.2, centre: ORIGIN, moments: { x: 1e-4, y: 1e-4, z: 1e-4 }, products: ORIGIN },
    solids: [{ kind: "box", id: `${side}Hull`, material: "steel", halfExtents: { x: 0.01, y: 0.03, z: 0.03 }, transform: { position: { x: 0.01 * sign, y: 0, z: 0 }, rotation: LEVEL } }],
  }))],
  materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
  joints: SIDES.map(({ id: side, sign }): IAutoMovieRigJoint => ({
    id: side, parent: "bed", child: `${side}Jaw`, frame: { position: ORIGIN, rotation: LEVEL },
    motion: { type: "axes", axes: [{ id: "along", motion: "slide", direction: { x: sign, y: 0, z: 0 }, range: { least: 0, most: 0.1 }, rest: 0.08 }] },
  })),
});

const joins = (played: Required<IPlayedActs>, who: checkVaried.Who, parts: readonly string[], ...moments: readonly string[]): void =>
  assertJoined(played, who, parts, moments.map((moment) => `${actOf(who)}/${moment}`));

describe("AutoMovieMotionClosing under a manner", (): void => {
  test("a manner varies when jaws open, close and release, and each jaw is on the block at its own delay", (): void => {
    const half = 0.03;
    const LATER = { left: 0.05, right: 0.12 } as const;
    const member = (who: checkVaried.Who, side: "left" | "right") => ({
      solid: { body: who, part: `${side}Jaw` },
      by: [{ body: who, of: side }] as const,
      later: LATER[side],
      spread: 0.001,
    });
    checkVaried({
      seconds: 2.4,
      props: PAIR.map((who) => placeBox({ id: `block of ${who}`, half: { x: half, y: 0.05, z: 0.05 }, mass: null, at: placed(who, ORIGIN) })),
      body: (id): IAutoMovieStagingBody => ({ id, rig: viceRig(id), fixed: true, start: { in: { type: "world" }, place: { position: placed(id, ORIGIN), rotation: LEVEL } } }),
      numbers: { arrives: span(0.4, "begin", "open"), closes: span(0.6, "open", "closed"), lasts: span(0.6, "closed", "end") },
      act: (who, { arrives, closes, lasts }) => [AutoMovieMotionClosing.close({
        id: actOf(who), from: STAGE_START, on: { bodies: [`block of ${who}`] }, arrives, closes, depth: 0.001, lasts,
        opens: [
          { coordinate: { body: who, of: "left" }, value: 0.09, spread: 0.001 },
          { coordinate: { body: who, of: "right" }, value: 0.07, spread: 0.001 },
        ],
        members: [member(who, "left"), member(who, "right")],
        parts: {
          bends: [
            { coordinate: { body: who, of: "left" }, value: 0.06, spread: 0.001 },
            { coordinate: { body: who, of: "right" }, value: 0.05, spread: 0.001 },
          ],
          begins: 0.2, solid: 0,
        },
      })],
      holds: (played, who) => {
        const [open, closed, end] = ["open", "closed", "end"].map((name) => secondOf(played, who, name)) as [number, number, number];
        // Each wish may be missed by its spread of 1 mm and the tolerance of the staging.
        const near = (side: "left" | "right", second: number, value: number, what: string): void =>
          assertNear(played.value(who, side, second), value, `${who} ${side} ${what}`, 0.005 * 0.02);
        near("left", open, 0.09, "open");
        near("right", open, 0.07, "open");
        for (const side of ["left", "right"] as const) {
          for (const second of [closed + LATER[side], end - 0.2]) near(side, second, half, `on the block at ${second}`);
          near(side, end, side === "left" ? 0.06 : 0.05, "parted");
        }
        joins(played, who, ["leftJaw", "rightJaw"], "open", "closed", "end");
      },
    });
  });

  test("a manner varies when a member threads a gap and how long it stays there", (): void => {
    const post = (who: checkVaried.Who, tag: string, x: number): IAutoMovieStagingBody =>
      placeBox({ id: `${tag} of ${who}`, half: { x: 0.02, y: 0.1, z: 0.02 }, mass: null, at: placed(who, { x, y: 0.7, z: 0.7 }) });
    checkVaried({
      seconds: 2.2,
      props: PAIR.flatMap((who) => [post(who, "one", -0.05), post(who, "two", 0.15), post(who, "three", 0.05)]),
      body: (id) => placeReacher({ id, length: 0.5, at: placed(id, ORIGIN) }),
      numbers: { arrives: span(0.7, "begin", "arrival"), lasts: span(0.5, "arrival", "end") },
      act: (who, { arrives, lasts }) => [AutoMovieMotionClosing.thread({
        id: actOf(who), from: STAGE_START, arrives, lasts,
        members: [{
          frame: onPart(who, "tip"),
          // The mean of three frames is one gap, 5 cm in front of its posts.
          gap: ["one", "two", "three"].map((tag) => onPart(`${tag} of ${who}`, "middle")) as [ReturnType<typeof onPart>, ReturnType<typeof onPart>, ReturnType<typeof onPart>],
          by: ["turn", "lift", "bend"].map((of) => ({ body: who, of })),
          hold: { x: { type: "held", value: 0 }, y: { type: "held", value: 0 }, z: { type: "held", value: -0.05 } },
        }],
      })],
      holds: (played, who) => {
        const [arrival, end] = [secondOf(played, who, "arrival"), secondOf(played, who, "end")];
        const mid = placed(who, { x: 0.05, y: 0.7, z: 0.65 });
        for (const second of [arrival, (arrival + end) / 2, end])
          assertNear(distanceOf(played.frame(who, "tip", second).position, mid), 0, `${who} in gap at ${second}`);
        joins(played, who, ["tip"], "arrival", "end");
      },
    });
  });
});
