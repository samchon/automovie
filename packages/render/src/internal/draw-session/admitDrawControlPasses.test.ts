import { test } from "vitest";
import { verifyDrawControlPassOrder } from "../test/render/verifyDrawControlPassOrder";
import { verifyDrawControlPassRefusals } from "../test/render/verifyDrawControlPassRefusals";

void test(
  "keeps the requested guide order in a new list",
  verifyDrawControlPassOrder,
);

void test(
  "names duplicate, unknown and beauty passes independently",
  verifyDrawControlPassRefusals,
);
