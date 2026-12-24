import { test } from "vitest";

import { assertProfileReplay } from "./assertProfileReplay";
import { profileHumanPlans } from "./human";
import { profileSportPlans } from "./profileSportPlans";

for (const plans of [profileHumanPlans(), profileSportPlans()])
  for (const [name, { prepare }] of plans)
    test(name + " is prepared, moves and replays after out-of-order seeks", async () => {
      await assertProfileReplay(prepare);
    });
