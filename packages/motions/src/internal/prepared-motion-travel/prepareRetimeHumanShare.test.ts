import type { IHumanRetiming } from "../action-admission/IHumanRetiming";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareRetimeHumanShare } from "./prepareRetimeHumanShare";

test("maps a share of the prepared motion onto the share of the motion it now lies in", () => {
  // A 2 s motion slowed by half and delayed 1 s inside a 6 s motion.
  const retiming: IHumanRetiming = { offset: 1, scale: 1.5, sourceEnd: 2, targetEnd: 6 };
  const share: (ratio: number) => number = prepareRetimeHumanShare(retiming);
  assert.equal(share(0), 1 / 6);
  assert.equal(share(1), 4 / 6);
  assert.equal(share(0.5), 2.5 / 6);
});
