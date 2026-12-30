import { describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { after } from "../../internal/statement/after";
import { at } from "../../internal/statement/at";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertJoined } from "../../internal/test/staging/assertJoined";
import { assertNear } from "../../internal/test/staging/assertNear";
import { checkVaried } from "../../internal/test/staging/checkVaried";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionSignal } from "./AutoMovieMotionSignal";

useStageCompiler();

const { actOf, placed, secondOf } = checkVaried;
const ANGLE = 0.51;
const arm = (id: checkVaried.Who) => placeReacher({ id, length: 0.4, at: placed(id, ORIGIN) });

/** The seconds before the signal begins. */
const WAITS: checkVaried.INumber = { mean: 0.4, spread: 0.15, error: 0.001001, read: (played, who) => secondOf(played, who, "signal/begin") };

describe("AutoMovieMotionSignal under a manner", (): void => {
  test("a manner varies when speak begins and ends for the named act alone, and its shapes still hold", (): void => {
    checkVaried({
      seconds: 3,
      body: arm,
      numbers: { waits: WAITS },
      act: (who, { waits }) => [{
        type: "group",
        id: actOf(who),
        statements: [
          after("starts", STAGE_START, waits),
          AutoMovieMotionSignal.speak({
            id: "signal",
            from: at("starts"),
            body: who,
            shapes: {
              open: [{ of: "bend", value: 30 }, { of: "lift", value: 10 }],
              shut: [{ of: "bend", value: -10 }],
            },
            owns: [{ of: "bend", value: -80 }],
            cues: [
              { shape: "open", begin: 0.5, end: 0.7 },
              { shape: "shut", begin: 0.7, end: 1.3 },
            ],
            change: 0.2,
            ramp: 0,
          }),
          // Between the two cues and in the pause before the first one.
          after("between", at("signal/begin"), 0.7),
          after("pause", at("signal/begin"), 0.2),
        ],
      }],
      holds: (played, who) => {
        const [begin, end] = [secondOf(played, who, "signal/begin"), secondOf(played, who, "signal/end")];
        assertNear(end - begin, 1.4, `${who} keeps signal span`);
        assertNear(played.value(who, "bend", begin + 0.6), -50, `${who} open bend`, ANGLE);
        assertNear(played.value(who, "lift", begin + 0.6), 50, `${who} open lift`, ANGLE);
        assertNear(played.value(who, "bend", begin + 1), -90, `${who} shut bend`, ANGLE);
        assertNear(played.value(who, "bend", end), -80, `${who} returns to rest`, ANGLE);
        assertJoined(played, who, ["tip"], ["pause", "between", "signal/begin", "signal/end"].map((name) => `${actOf(who)}/${name}`));
      },
    });
  });

  test("a manner varies when measure runs for the named act alone, and its table crossings still hold", (): void => {
    checkVaried({
      seconds: 3.2,
      body: arm,
      numbers: { waits: WAITS },
      act: (who, { waits }) => [{
        type: "group",
        id: actOf(who),
        statements: [
          after("starts", STAGE_START, waits),
          AutoMovieMotionSignal.measure({
            id: "signal",
            from: at("starts"),
            body: who,
            ramp: 0,
            samples: [{ second: 0, number: 0 }, { second: 2, number: 100 }],
            reads: [{ of: "turn", owned: true, rows: [{ number: 0, value: 0 }, { number: 50, value: 20 }, { number: 100, value: 20 }] }],
          }),
        ],
      }],
      holds: (played, who) => {
        const [begin, end] = [secondOf(played, who, "signal/begin"), secondOf(played, who, "signal/end")];
        assertNear(end - begin, 2, `${who} keeps sample span`);
        assertNear(played.value(who, "turn", begin), 0, `${who} start value`, ANGLE);
        assertNear(played.value(who, "turn", begin + 1), 20, `${who} crossing value`, ANGLE);
        assertNear(played.value(who, "turn", begin + 1.5), 20, `${who} plateau value`, ANGLE);
        assertJoined(played, who, ["tip"], ["signal/begin", "signal/end"].map((name) => `${actOf(who)}/${name}`));
      },
    });
  });
});
