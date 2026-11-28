import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanClasp,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { HumanClasp } from "../../../../../packages/motions/src/lexicon/internal/HumanClasp";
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
  function grips(
    params: IAutoMovieMotionHumanClasp,
  ): readonly IAutoMovieMotionHumanContactWindow["support"][] {
    return HumanClasp.plan(motionActionContext(body, params)).contacts.map(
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
