import { describe, test } from "vitest";

import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { checkManner } from "../../internal/test/staging/checkManner";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionSignal } from "./AutoMovieMotionSignal";

useStageCompiler();

const SECOND = 0.001001;
const ANGLE = 0.51;

const arm = (id: checkManner.Who) => placeReacher({ id, length: 0.4, at: { x: id === "named" ? 0 : 3, y: 0, z: 0 } });

describe("AutoMovieMotionSignal under a manner", (): void => {
  test("a manner draws when speak begins and ends for the named act alone, and its shapes still hold", (): void => {
    checkManner({
      seconds: 3,
      body: arm,
      drawn: { waits: { mean: 0.4, spread: 0.15, error: SECOND } },
      act: (who, { waits }) => [{
        type: "group",
        id: `${who} speaks`,
        statements: [
          { type: "instant", id: "starts", bounds: [{ after: STAGE_START, least: waits, most: waits }] },
          AutoMovieMotionSignal.speak({
            id: "signal",
            from: { type: "instant", id: "starts" },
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
          }),
        ],
      }],
      read: (played, who) => ({ waits: played.second(`${who} speaks/signal/begin`) }),
      holds: (played, who) => {
        const begin = played.second(`${who} speaks/signal/begin`);
        const end = played.second(`${who} speaks/signal/end`);
        assertNear(end - begin, 1.4, `${who} keeps signal span`, SECOND);
        assertNear(played.value(who, "bend", begin + 0.6), -50, `${who} open bend`, ANGLE);
        assertNear(played.value(who, "lift", begin + 0.6), 50, `${who} open lift`, ANGLE);
        assertNear(played.value(who, "bend", begin + 1), -90, `${who} shut bend`, ANGLE);
        assertNear(played.value(who, "bend", end), -80, `${who} returns to rest`, ANGLE);
      },
    });
  });

  test("a manner draws when measure runs for the named act alone, and its table crossings still hold", (): void => {
    checkManner({
      seconds: 3.2,
      body: arm,
      drawn: { waits: { mean: 0.4, spread: 0.15, error: SECOND } },
      act: (who, { waits }) => [{
        type: "group",
        id: `${who} measures`,
        statements: [
          { type: "instant", id: "starts", bounds: [{ after: STAGE_START, least: waits, most: waits }] },
          AutoMovieMotionSignal.measure({
            id: "signal",
            from: { type: "instant", id: "starts" },
            body: who,
            ramp: 0,
            samples: [{ second: 0, number: 0 }, { second: 2, number: 100 }],
            reads: [{ of: "turn", owned: true, rows: [{ number: 0, value: 0 }, { number: 50, value: 20 }, { number: 100, value: 20 }] }],
          }),
        ],
      }],
      read: (played, who) => ({ waits: played.second(`${who} measures/signal/begin`) }),
      holds: (played, who) => {
        const begin = played.second(`${who} measures/signal/begin`);
        const end = played.second(`${who} measures/signal/end`);
        assertNear(end - begin, 2, `${who} keeps sample span`, SECOND);
        assertNear(played.value(who, "turn", begin), 0, `${who} start value`, ANGLE);
        assertNear(played.value(who, "turn", begin + 1), 20, `${who} crossing value`, ANGLE);
        assertNear(played.value(who, "turn", begin + 1.5), 20, `${who} plateau value`, ANGLE);
      },
    });
  });
});
