import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanClasp,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { stand } from "../../../../../packages/motions/src/compose/locomotion/stand";
import { HumanClasp } from "../../../../../packages/motions/src/lexicon/internal/HumanClasp";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { throwsError } from "../../internal/throwsError";

/**
 * Check that the clasp law reads saved and tagged holds alike.
 *
 * Scenarios:
 *
 * 1. A saved untagged clasp with a partner's bone and a prop's contact plans the
 *    same grip windows as its tagged form: the bone hold on the partner's bone
 *    and the contact hold on the prop.
 * 2. A clasp with no hand is refused.
 */
export async function test_motions_lexicon_clasp_parameters(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // The clasp lays its arms on the holds as it plans, so the partner and the
  // prop are read: a partner standing 0.35 m ahead, facing the clasper, and a
  // lead a quarter metre above and 0.2 m ahead of the clasper's resting right
  // hand.
  const ahead: IAutoMovieMotionHumanPosture = stand.posture(
    body,
    { x: 0, y: 0, z: 0.35 },
    180,
  );
  const partner: motionActionContext.IPartner = {
    subject: "partner",
    body,
    plan: {
      duration: 1,
      events: [],
      contacts: [],
      posture: (): IAutoMovieMotionHumanPosture => ahead,
    },
  };
  const hand: IAutoMovieVector3 = poseBones(
    body,
    resolveHumanPosture(body, stand.posture(body, { x: 0, y: 0, z: 0 }, 0)),
  ).get("rightHand")!.worldPosition;
  const lead: IAutoMovieMotionHumanProp = {
    subject: "leadHorse",
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    points: {},
    affordances: [
      {
        id: "lead",
        kind: "handle",
        frame: {
          translation: { x: hand.x, y: hand.y + 0.25, z: hand.z + 0.2 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
        extent: null,
      },
    ],
  };
  function grips(
    params: IAutoMovieMotionHumanClasp,
  ): readonly IAutoMovieMotionHumanContactWindow["support"][] {
    return HumanClasp.plan(
      motionActionContext(body, params, {
        partners: [partner],
        props: [lead],
      }),
    ).contacts.map(
      (
        window: IAutoMovieMotionHumanContactWindow,
      ): IAutoMovieMotionHumanContactWindow["support"] => window.support,
    );
  }
  const saved: readonly IAutoMovieMotionHumanContactWindow["support"][] = grips(
    {
      duration: 1,
      left: { subject: "partner", bone: "hips" },
      right: { subject: "leadHorse", contact: "lead" },
    },
  );
  const tagged: readonly IAutoMovieMotionHumanContactWindow["support"][] =
    grips({
      type: "standing",
      duration: 1,
      left: { type: "bone", subject: "partner", bone: "hips" },
      right: { type: "contact", subject: "leadHorse", contact: "lead" },
    });
  TestValidator.equals("saved holds plan the tagged grips", saved, tagged);
  TestValidator.equals("each hand holds its own destination", tagged, [
    { kind: "person", subject: "partner", bone: "hips" },
    { kind: "prop", subject: "leadHorse" },
  ]);

  TestValidator.predicate(
    "a clasp with no hand is refused",
    throwsError(
      (): IAutoMovieMotionHumanActionPlan =>
        HumanClasp.plan(
          motionActionContext(body, { type: "standing", duration: 1 }),
        ),
      "at least one hand",
    ),
  );
}
