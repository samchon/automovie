import { test } from "../../../../../test/src/support/unit";
import {
  verifyDrawControlPassOrder,
  verifyDrawControlPassRefusals,
} from "../../../../../test/src/support/render/verifyDrawControlPassAdmission";

void test(
  "keeps the requested guide order in a new list",
  verifyDrawControlPassOrder,
);

void test(
  "names duplicate, unknown and beauty passes independently",
  verifyDrawControlPassRefusals,
);
