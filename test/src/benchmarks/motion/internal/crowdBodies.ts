import type { IAutoMovieHumanInput } from "@automovie/interface";

import { F_AVERAGE_PARAMETERS } from "../../../fixtures/e2e-template-sdk/internal/F_AVERAGE_PARAMETERS";
import { sdkBody } from "../../../fixtures/e2e-template-sdk/internal/sdkBody";

/**
 * The people a crowd is made of, the average man and woman of one survey.
 *
 * The man's mass is his surveyed one. The woman's is the mean of the women of
 * the same survey (ANSUR 1988), because her record states none.
 */
export function crowdBodies(): Readonly<Record<"man" | "woman", IAutoMovieHumanInput>> {
  return {
    man: sdkBody("man"),
    woman: {
      type: "human",
      id: "woman",
      location: { file: "internal/F_AVERAGE_PARAMETERS.ts", line: 8, column: 1 },
      parameters: F_AVERAGE_PARAMETERS,
      massKg: 62,
    },
  };
}
