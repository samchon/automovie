import { REVISION } from "three";

import { createRigSubject } from "./createRigSubject";

/** Share the edited native recipient fixture with both SDK hosts and the CLI. */
export const exportExpression: ReturnType<typeof createRigSubject> = createRigSubject(
  "glb",
  "expression",
  `Three r${REVISION}`,
);
