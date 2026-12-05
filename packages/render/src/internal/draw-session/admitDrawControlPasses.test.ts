import { test } from "../../../../../test/src/support/unit";
import { verifyDrawControlPassOrder } from "../../../../../test/src/support/render/verifyDrawControlPassOrder";
import { verifyDrawControlPassRefusals } from "../../../../../test/src/support/render/verifyDrawControlPassRefusals";

void test(
  "keeps the requested guide order in a new list",
  verifyDrawControlPassOrder,
);

void test(
  "names duplicate, unknown and beauty passes independently",
  verifyDrawControlPassRefusals,
);
