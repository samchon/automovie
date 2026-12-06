import { test } from "../../../../../tooling/test-runner/src/support/unit";
import { verifyDrawControlPassOrder } from "../../../../../tooling/test-runner/src/support/render/verifyDrawControlPassOrder";
import { verifyDrawControlPassRefusals } from "../../../../../tooling/test-runner/src/support/render/verifyDrawControlPassRefusals";

void test(
  "keeps the requested guide order in a new list",
  verifyDrawControlPassOrder,
);

void test(
  "names duplicate, unknown and beauty passes independently",
  verifyDrawControlPassRefusals,
);
