import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionBallistic,
} from "@automovie/engine";
import {
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanFrame as Frame,
} from "@automovie/motions";
import { assert } from "../../../../../test/src/support/unit";

import { captureRefusal } from "../../../../../test/src/features/internal/captureRefusal";
import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { stockCourtBall } from "../../../../../test/src/features/internal/fixtures/stockCourtBall";
import { motionActionContext } from "../../../../../test/src/features/internal/motionActionContext";
import { vclose } from "../../../../../test/src/features/internal/vclose";

/** The ball requires custody, the edge meets the torus and the shoulder rises with the body. */
export async function test_motions_authoring_frame_court(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const ball = stockCourtBall();
  const context = motionActionContext(
    body,
    {},
    { props: [ball], holds: { left: ball.subject } },
  );
  const query = { prop: ball.subject, ball: true, sites: ["grip"], time: 0 };
  assert.deepEqual(Frame.affords(context, query), true, "held stock basketball");
  assert.deepEqual(
    Frame.affords(motionActionContext(body, {}, { props: [ball] }), query),
    false,
    "unheld basketball",
  );
  assert.deepEqual(Frame.affords(context, { ...query, sites: ["absent"] }), false, "missing site");
  const centre = { x: 1, y: 3.05 - 0.009, z: 2 };
  assert.deepEqual(
    captureRefusal(AutoMovieMotionHumanRefusal, () => Frame.prepareAt(context, { target: { type: "place", name: "shoulder" } })(0))?.axis,
    "target.side",
    "sideless shoulder",
  );
  assert.deepEqual(
    captureRefusal(AutoMovieMotionHumanRefusal, () => Frame.prepareAt(context, { target: { type: "ring", share: 0, of: { type: "world", transform: ball.frame } } })(0))?.axis,
    "target.radius",
    "unsized ring",
  );
  const edge = Frame.prepareAt(context, {
    target: {
      type: "ring", share: 0.25, radius: 0.225,
      of: { type: "world", transform: { position: centre, rotation: ball.frame.rotation } },
    },
  })(0);
  // FIBA equipment §1.2, 450 mm clear diameter and 18 mm steel.
  // The ballistic torus signed distance was introduced at 9205c629c0.
  const distance = AutoMovieEngineMotionBallistic.prepareTorusDistance({
    centre,
    axis: { x: 0, y: 1, z: 0 },
    major: 0.234,
    minor: 0.009,
  });
  assert.deepEqual(
    Math.abs(distance(edge.position)) <= AutoMovieEngineFilmTolerance.SITE &&
    vclose(edge.position, { ...centre, z: 2.225 }, AutoMovieEngineFilmTolerance.SITE),
    true,
    "on the steel at the quarter turn",
  );
  const rest = context.entry.posture;
  const rise = 0.3;
  const shoulder = { type: "place", name: "shoulder", side: "right" } as const;
  const start = Frame.prepareAt(context, { target: { type: "link", link: "rightUpperArm" } })(
    0,
  );
  const raised = motionActionContext(
    body,
    {},
    {
      posture: { ...rest, root: { ...rest.root, y: rest.root.y + rise } },
    },
  );
  assert.deepEqual(
    vclose(Frame.prepareAt(raised, { target: shoulder })(0).position, { ...start.position, y: start.position.y + rise }, AutoMovieEngineFilmTolerance.RIGID),
    true,
    "raised shoulder joint",
  );
}
