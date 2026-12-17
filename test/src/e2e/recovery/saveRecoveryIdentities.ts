import { AutoMovieHumanParameters } from "@automovie/human";
import { AutoMovieRecoveryHumanPhoto } from "@automovie/recovery";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

/** Resolve detached proposals once and retain only versioned author records. */
if (require.main === module) {
  const proposals: AutoMovieRecoveryHumanPhoto.IProposal[] = JSON.parse(
    readFileSync(0, "utf8"),
  );
  const identities: string[] = proposals.map((proposal): string => {
    const parameters = AutoMovieRecoveryHumanPhoto.parameters(proposal);
    const admission = AutoMovieHumanParameters.admit(parameters);
    if (!admission.success) assert.fail(JSON.stringify(admission.errors));
    return admission.value.identity;
  });
  process.stdout.write(JSON.stringify(identities));
}
