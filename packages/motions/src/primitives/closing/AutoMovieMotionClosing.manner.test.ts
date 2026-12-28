import type { IAutoMovieRig, IAutoMovieRigJoint, IAutoMovieRigLink, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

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

const PAIR = ["named", "beside"] as const;
const STILL = { x: 0, y: 0, z: 0, w: 1 };
const SECOND = 0.001001;
const SIDES = [{ id: "left", sign: 1 }, { id: "right", sign: -1 }] as const;

const xOf = (who: checkManner.Who): number => (who === "named" ? 0 : 3);
const beside = (who: checkManner.Who, { x, y, z }: IAutoMovieVector3): IAutoMovieVector3 => ({ x: xOf(who) + x, y, z });

/** Two jaws that slide toward each other. The value of each is the distance of its face from the middle. */
const viceRig = (id: string): IAutoMovieRig => ({
  type: "rig", id,
  links: [{ id: "bed", mass: null, solids: [] }, ...SIDES.map(({ id: side, sign }): IAutoMovieRigLink => ({
    id: `${side}Jaw`, mass: { mass: 0.2, centre: ORIGIN, moments: { x: 1e-4, y: 1e-4, z: 1e-4 }, products: ORIGIN },
    solids: [{ kind: "box", id: `${side}Hull`, material: "steel", halfExtents: { x: 0.01, y: 0.03, z: 0.03 }, transform: { position: { x: 0.01 * sign, y: 0, z: 0 }, rotation: STILL } }],
  }))],
  materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
  joints: SIDES.map(({ id: side, sign }): IAutoMovieRigJoint => ({
    id: side, parent: "bed", child: `${side}Jaw`, frame: { position: ORIGIN, rotation: STILL },
    motion: { type: "axes", axes: [{ id: "along", motion: "slide", direction: { x: sign, y: 0, z: 0 }, range: { least: 0, most: 0.1 }, rest: 0.08 }] },
  })),
});

describe("AutoMovieMotionClosing under a manner", (): void => {
  test("a manner draws when jaws open, close and release, and each jaw stops on the block", (): void => {
    const half = 0.03;
    const member = (who: checkManner.Who, side: string) => ({
      solid: { body: who, part: `${side}Jaw` },
      by: [{ body: who, of: side }] as const,
      later: 0,
      spread: 0.001,
    });
    checkManner({
      seconds: 2.4,
      props: PAIR.map((who) => placeBox({ id: `block of ${who}`, half: { x: half, y: 0.05, z: 0.05 }, mass: null, at: beside(who, ORIGIN) })),
      body: (id): IAutoMovieStagingBody => ({ id, rig: viceRig(id), fixed: true, start: { in: { type: "world" }, place: { position: beside(id, ORIGIN), rotation: STILL } } }),
      drawn: {
        arrives: { mean: 0.4, spread: 0.1, error: SECOND },
        closes: { mean: 0.6, spread: 0.15, error: SECOND },
        lasts: { mean: 0.5, spread: 0.15, error: SECOND },
      },
      act: (who, { arrives, closes, lasts }) => [AutoMovieMotionClosing.close({
        id: `${who} grips`, from: STAGE_START, on: { bodies: [`block of ${who}`] }, arrives, closes, depth: 0.001, lasts,
        opens: [
          { coordinate: { body: who, of: "left" }, value: 0.09, spread: 0.001 },
          { coordinate: { body: who, of: "right" }, value: 0.07, spread: 0.001 },
        ],
        members: [member(who, "left"), member(who, "right")],
        parts: null,
      })],
      read: (played, who) => {
        const [open, closed, end] = ["open", "closed", "end"].map((name) => played.second(`${who} grips/${name}`)) as [number, number, number];
        return { arrives: open, closes: closed - open, lasts: end - closed };
      },
      holds: (played, who) => {
        const [open, closed, end] = ["open", "closed", "end"].map((name) => played.second(`${who} grips/${name}`)) as [number, number, number];
        assertNear(played.value(who, "left", open), 0.09, `${who} left open`, 0.0021);
        assertNear(played.value(who, "right", open), 0.07, `${who} right open`, 0.0021);
        for (const second of [closed, (closed + end) / 2, end]) {
          assertNear(played.value(who, "left", second), half, `${who} left closed at ${second}`, 0.0021);
          assertNear(played.value(who, "right", second), half, `${who} right closed at ${second}`, 0.0021);
        }
      },
    });
  });

  test("a manner draws when a member threads a gap and how long it stays there", (): void => {
    const post = (who: checkManner.Who, tag: string, x: number): IAutoMovieStagingBody =>
      placeBox({ id: `${tag} of ${who}`, half: { x: 0.02, y: 0.1, z: 0.02 }, mass: null, at: beside(who, { x, y: 0.7, z: 0.7 }) });
    checkManner({
      seconds: 2.2,
      props: PAIR.flatMap((who) => [post(who, "one", -0.05), post(who, "two", 0.15)]),
      body: (id) => placeReacher({ id, length: 0.5, at: beside(id, ORIGIN) }),
      drawn: {
        arrives: { mean: 0.7, spread: 0.15, error: SECOND },
        lasts: { mean: 0.5, spread: 0.15, error: SECOND },
      },
      act: (who, { arrives, lasts }) => [AutoMovieMotionClosing.thread({
        id: `${who} threads`, from: STAGE_START, arrives, lasts,
        members: [{
          frame: onPart(who, "tip"),
          gap: [onPart(`one of ${who}`, "middle"), onPart(`two of ${who}`, "middle")],
          by: ["turn", "lift", "bend"].map((of) => ({ body: who, of })),
          hold: { x: { type: "held", value: 0 }, y: { type: "held", value: 0 }, z: { type: "held", value: 0 } },
        }],
      })],
      read: (played, who) => {
        const [arrival, end] = [played.second(`${who} threads/arrival`), played.second(`${who} threads/end`)];
        return { arrives: arrival, lasts: end - arrival };
      },
      holds: (played, who) => {
        const [arrival, end] = [played.second(`${who} threads/arrival`), played.second(`${who} threads/end`)];
        const mid = beside(who, { x: 0.05, y: 0.7, z: 0.7 });
        for (const second of [arrival, (arrival + end) / 2, end])
          assertNear(distanceOf(played.frame(who, "tip", second).position, mid), 0, `${who} in gap at ${second}`);
      },
    });
  });
});
