import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanObject } from "@automovie/motions";

import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { assert, test } from "../../../../../test/src/support/unit";
import type { ISupportContactPlaced } from "../../compose/locomotion/ISupportContactPlaced";
import { prepareStandPosture } from "../../compose/locomotion/prepareStandPosture";
import { prepareDisplayHumanPosture } from "../../posture/internal/prepareDisplayHumanPosture";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareSupportStationInterval } from "./prepareSupportStationInterval";

test("retains both material palm stations through a prepared interval", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const opening: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
    { x: 0, y: 0.12, z: 0 },
    0,
  );
  const closing: IAutoMovieMotionHumanPosture = { ...opening };
  const display: ReturnType<typeof prepareDisplayHumanPosture> =
    prepareDisplayHumanPosture(body);
  const resolve: ReturnType<typeof preparePoseBones> =
    preparePoseBones(body, ["leftHand", "rightHand"]);
  const grips: readonly ReturnType<typeof AutoMovieMotionHumanObject.prepareGrip>[] =
    [
      AutoMovieMotionHumanObject.prepareGrip(body, { side: "left" }),
      AutoMovieMotionHumanObject.prepareGrip(body, { side: "right" }),
    ];
  const stations: readonly IAutoMovieVector3[] = points(opening);
  const parts: readonly ("leftHand" | "rightHand")[] = [
    "leftHand",
    "rightHand",
  ];
  const contacts: readonly ISupportContactPlaced[] = parts.map(
    (part, index): ISupportContactPlaced => ({
      part,
      target: { kind: "prop", subject: "line", point: part },
      kind: "grip",
      placed: 0,
      identity: index,
      limb: index,
    }),
  );
  const end: number = 5 / 60;
  // The nominal body shifts sideways while the two material targets stay fixed.
  const nominal = (
    _ratio: number,
    time: number,
  ): IAutoMovieMotionHumanPosture => ({
    ...opening,
    root: {
      ...opening.root,
      x: opening.root.x + 0.015 * Math.sin((Math.PI * time) / end),
    },
  });
  const prepare: ReturnType<typeof prepareSupportStationInterval> =
    prepareSupportStationInterval(body, { offset: 0, fixed: () => true });
  const read: ReturnType<typeof prepare> = prepare(
    { time: 0, posture: opening },
    { time: end, posture: closing },
    contacts,
    (contact): IAutoMovieVector3 => stations[contact.identity]!,
    nominal,
  );

  const times: readonly number[] = Array.from(
    { length: 81 },
    (_, index): number => index * end / 80,
  );
  const placed: readonly IAutoMovieMotionHumanPosture[] = times.map(
    (time): IAutoMovieMotionHumanPosture => read(0, time),
  );
  assert.equal(placed[0], opening);
  assert.equal(placed.at(-1), closing);
  assert.ok(
    AutoMovieEngineVector3.distance(
      points(nominal(0, end / 2))[0]!,
      stations[0]!,
    ) > AutoMovieEngineFilmTolerance.SITE,
  );
  for (const posture of placed)
    points(posture).forEach((point, index) =>
      assert.ok(
        AutoMovieEngineVector3.distance(point, stations[index]!) <=
          AutoMovieEngineFilmTolerance.SITE,
      ),
    );
  assert.deepEqual(
    [...times].reverse().map((time) => read(0, time)),
    [...placed].reverse(),
  );

  function points(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3[] {
    const bones: IAutoMovieResolvedBones = resolve(display(posture));
    return grips.map((grip): IAutoMovieVector3 => grip(bones).position);
  }
});
