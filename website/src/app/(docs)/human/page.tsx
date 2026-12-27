import type { Metadata } from "next";
import { SkipNavContent } from "nextra/components";
import fs from "node:fs";
import path from "node:path";
import type { ReactElement } from "react";

import type { IPerson } from "../../../people/IPerson";
import { PeopleViewer } from "../../../people/PeopleViewer";

export const metadata: Metadata = {
  title: "People",
  description: "Look at realistic 3D adults from every side and choose them by age, height and weight.",
};

/** The people whom `pnpm run people` finished before this export. */
export default function PeoplePage(): ReactElement {
  const people: readonly IPerson[] = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), "public/baked/people/index.json"), "utf8"),
  );
  return (
    <>
      <SkipNavContent />
      <PeopleViewer people={people} />
    </>
  );
}
