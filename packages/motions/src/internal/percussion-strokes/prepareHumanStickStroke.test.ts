import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanVariation,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanStickStroke } from "./prepareHumanStickStroke";
import { PERCUSSION_STROKE_HEIGHT } from "./PERCUSSION_STROKE_HEIGHT";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { testAffordance } from "../../../../../tooling/test-runner/src/support/motions/testAffordance";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

const IDENTITY: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

/** A prop whose sites are its affordances, each normal along the site's +Y. */
function prop(
  subject: string,
  affordances: readonly IAutoMovieAffordance[],
  frame: IAutoMovieRigidTransform,
  fixed: boolean,
): IAutoMovieMotionHumanProp {
  const points: Record<string, IAutoMovieMotionHumanProp.IPointsEntry> = {};
  for (const { id, frame: local } of affordances)
    points[id] = {
      point: local.translation,
      normal: AutoMovieEngineQuaternion.rotateVector(local.rotation, { x: 0, y: 1, z: 0 }),
    };
  return { subject, frame, points, affordances, ...(fixed ? { fixed: true } : {}) };
}

/** A right-held stick over a drum whose head lies ahead of and below the hand. */
async function stage(options: { fixed?: boolean; tilt?: number } = {}) {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const hand: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(motionActionContext(body, {}), {
    target: { type: "link", link: "rightHand" },
  })(0).position;
  const drum: IAutoMovieMotionHumanProp = prop(
    "drum",
    [testAffordance("head", "surface", { x: 0, y: 0, z: 0 })],
    {
      position: AutoMovieEngineVector3.add(hand, { x: 0, y: -0.15, z: 0.25 }),
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(options.tilt ?? 0),
    },
    options.fixed ?? true,
  );
  const stick: IAutoMovieMotionHumanProp = prop(
    "stick",
    [testAffordance("grip", "handle", { x: 0, y: 0, z: 0 }), testAffordance("face", "surface", { x: 0, y: 0, z: 0.3 })],
    IDENTITY,
    false,
  );
  return motionActionContext(body, {}, { holds: { right: "stick" }, carried: { right: IDENTITY }, props: [stick, drum] });
}

function stroke(
  context: Awaited<ReturnType<typeof stage>>,
  hand: AutoMovieHumanSide = "right",
  height: IAutoMovieMotionHumanVariation.IRange = PERCUSSION_STROKE_HEIGHT,
) {
  return prepareHumanStickStroke(context, { hand, stick: "stick", prop: "drum", site: "head", axis: "drum", height });
}

function fixedHeight(metres: number): IAutoMovieMotionHumanVariation.IRange {
  return { ...PERCUSSION_STROKE_HEIGHT, novice: metres, elite: metres, scatter: [0, 0] };
}

test("delivers and rebounds over equal clearances, and raises and recovers over equal travels", async () => {
  const { phases } = stroke(await stage());
  const ready: number = phases.time("ready");
  const contact: number = phases.time("contact1");
  const recover: number = phases.time("recover");
  assert.ok(0 < ready && ready < contact && contact < recover && recover < phases.end);
  assert.ok(Math.abs(contact - ready - (recover - contact)) < 1e-12);
  assert.ok(Math.abs(ready - phases.time("raise") - (phases.end - recover)) < 1e-12);
  assert.equal(phases.uses?.[0]?.key, PERCUSSION_STROKE_HEIGHT.key);
});

test("lengthens the strike spans for a higher stroke", async () => {
  const context = await stage();
  const span = (metres: number): number => {
    const { phases } = stroke(context, "right", fixedHeight(metres));
    return phases.time("contact1") - phases.time("ready");
  };
  assert.ok(span(0.15) < span(0.3));
});

test("refuses a non-positive height, the free hand, a tilted head and a portable drum", async () => {
  const context = await stage();
  const axis =
    (name: string) =>
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal && error.axis === name;
  assert.throws(() => stroke(context, "right", fixedHeight(0)), axis("height"));
  assert.throws(() => stroke(context, "left"), axis("stick"));
  const tilted = await stage({ tilt: 30 });
  assert.throws(() => stroke(tilted), axis("drum"));
  const portable = await stage({ fixed: false });
  assert.throws(() => stroke(portable), axis("drum"));
});
