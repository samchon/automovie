import { describe, test } from "vitest";

import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeWalker } from "../../../internal/test/staging/placeWalker";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionAnimal } from "./AutoMovieMotionAnimal";

useStageCompiler();

const { actOf, secondOf, span } = checkVaried;
const GROUND = placeBox({ id: "ground", half: { x: 8, y: 0.5, z: 6 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });

describe("Animal acts under a manner", (): void => {
  test("a manner draws beat durations of an animal act while the trunk lowers and returns over planted feet", (): void => {
    checkVaried({
      seconds: 2.6,
      gravity: 0,
      props: [GROUND],
      body: (who) => placeWalker({ id: who, legs: 2, height: 0.45, speed: 0, x: who === "named" ? 0 : 4 }),
      numbers: {
        lowers: span(0.6, "begin", "low"),
        rises: span(0.6, "low", "back"),
      },
      act: (who, { lowers, rises }) => [
        AutoMovieMotionAnimal.does({
          id: actOf(who),
          from: STAGE_START,
          body: who,
          trunk: onPart(who),
          ground: onPart("ground", "top"),
          size: 0.45,
          feet: ["foot0", "foot1"],
          what: {
            others: [{ from: "begin", to: null }],
            openTrunk: true,
            beats: [
              { name: "low", arrives: lowers, trunk: { y: -0.05 } },
              { name: "back", arrives: rises, trunk: { y: 0 } },
            ],
          },
        }),
      ],
      holds: (played, who) => {
        const joins = ["low", "back"].map((beat) => actOf(who) + "/" + beat);
        assertActJoins(played, who, [null, "foot0", "foot1"], joins);
        const restY = played.frame(who, null, 0).position.y;
        const low = secondOf(played, who, "low");
        const back = secondOf(played, who, "back");
        assertNear(played.frame(who, null, low).position.y, restY - 0.05 * 0.45, `${who} lowers trunk at low`, 0.015);
        assertNear(played.frame(who, null, back).position.y, restY, `${who} returns trunk at back`, 0.015);
        for (const foot of ["foot0", "foot1"]) {
          const stood = played.frame(who, foot, 0).position;
          assertNear(played.frame(who, foot, low).position.z, stood.z, `${who} ${foot} stays planted`, 0.003);
        }
      },
    });
  });
});
