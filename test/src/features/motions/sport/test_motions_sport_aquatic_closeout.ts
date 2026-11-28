import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanSegment,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieMotionHumanPerformance } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { aquaticCloseoutStages } from "../../../../../packages/motions/src/executable/cases/internal/aquaticCloseoutStages";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";

/**
 * The integrated aquatic closeout of #3803: each take reads its actors and
 * equipment against one water, hull or course clock.
 *
 * Scenarios:
 *
 * 1. Two rowers on one gliding double scull share the film clock: the bow's
 *    catches lead the stroke's by its authored tenth of a stroke, both seats
 *    bear on the same shell, and each pelvis stays with its station while the
 *    shell glides more than 10 m. The oars' sweep follows the same clock: the
 *    bow's is the stroke's a tenth of a stroke later and repeats each stroke.
 * 2. A canoeist and a kayaker each keep their own hull's support and catch every
 *    1.24 s.
 * 3. One triathlete swims, stands out of the shallows, takes the helmet off the
 *    first rack and puts it on, unracks the bicycle by wheeling it from its
 *    first grip to its release, mounts past the mount line, rides the course
 *    seated on the same bicycle, dismounts short of the dismount line, wheels
 *    it to the second rack, leaves the helmet there and runs. The same helmet
 *    rides the head through the wheeling and the ride, and the bicycle stays
 *    parked outside its three courses.
 * 4. A wheeling that stops once midway ends in the same bicycle and helmet state.
 */
export async function test_motions_sport_aquatic_closeout(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  crew(body);
  craft(body);
  triathlon(body);
}

/** Seconds between catches of the 26-a-minute scull. */
const PERIOD: number = 60 / 26;

function crew(body: IAutoMovieMotionHumanBody): void {
  const take: AutoMovieMotionHumanPerformance = aquaticCloseoutStages.crew(
    body,
    "closeout-crew",
  );
  for (const k of [2, 3])
    TestValidator.predicate(
      `the bow's catch ${k} leads the stroke's by its phase`,
      nclose(
        take.instant({ of: "stroke/row", event: `catch${k}` }) -
          take.instant({ of: "bow/row", event: `catch${k}` }),
        aquaticCloseoutStages.BOW_PHASE * PERIOD,
        1e-9,
      ),
    );
  TestValidator.predicate(
    "both seats bear on the one shell",
    ["bow", "stroke"].every((subject: string): boolean =>
      bears(take.segments(subject)[0]!, "seat", "scull"),
    ),
  );
  // Each station's cycle drives its own oars on the shell: the bow's sweep is
  // the stroke's a tenth of a stroke later, and both repeat every stroke.
  function sweep(station: string, seconds: number): number {
    return take.state("scull", seconds)[`${station}LeftSweep`] ?? Number.NaN;
  }
  const lead: number = aquaticCloseoutStages.BOW_PHASE * PERIOD;
  TestValidator.predicate(
    "the oars' travel follows the shared stroke clock",
    [1.1, 1.7, 2.6, 3.4].every(
      (seconds: number): boolean =>
        nclose(sweep("bow", seconds), sweep("stroke", seconds + lead), 1e-6) &&
        nclose(
          sweep("stroke", seconds),
          sweep("stroke", seconds + PERIOD),
          1e-6,
        ),
    ) &&
      Math.abs(sweep("stroke", 0.2) - sweep("stroke", 0.2 + PERIOD / 2)) > 10,
  );
  const end: number = take.duration;
  function shell(seconds: number): IAutoMovieRigidTransform {
    return take.prop("scull", seconds);
  }
  TestValidator.predicate(
    "the shell glides and each pelvis stays at its station",
    shell(end).position.z - shell(0).position.z > 10 &&
      ["bow", "stroke"].every((subject: string): boolean =>
        [0.25, 0.5, 0.75, 1].every((share: number): boolean => {
          const seconds: number = share * end;
          const local: number =
            take.posture(subject, seconds).root.z - shell(seconds).position.z;
          const first: number =
            take.posture(subject, 0).root.z - shell(0).position.z;
          return Math.abs(local - first) < 0.6;
        }),
      ),
  );
}

function craft(body: IAutoMovieMotionHumanBody): void {
  const take: AutoMovieMotionHumanPerformance = aquaticCloseoutStages.craft(
    body,
    "closeout-craft",
  );
  for (const [subject, of, hull, part] of [
    ["canoeist", "canoe/stroke", "canoe", "rightLowerLeg"],
    ["kayaker", "kayak/stroke", "kayak", "seat"],
  ] as const)
    TestValidator.predicate(
      `${subject} keeps its own hull and its stroke period`,
      bears(take.segments(subject)[0]!, part, hull) &&
        nclose(
          take.instant({ of, event: "catch3" }) -
            take.instant({ of, event: "catch2" }),
          1.24,
          1e-9,
        ),
    );
}

function triathlon(body: IAutoMovieMotionHumanBody): void {
  const staged: aquaticCloseoutStages.ITriathlon =
    aquaticCloseoutStages.triathlon(body, "closeout-triathlon");
  const take: AutoMovieMotionHumanPerformance = staged.performance;
  const segments: readonly IAutoMovieMotionHumanSegment[] =
    take.segments("athlete");
  TestValidator.equals(
    "the transition order",
    segments.map((segment: IAutoMovieMotionHumanSegment): string => segment.id),
    [
      "swim",
      "exit",
      "approach",
      "helmetTake",
      "helmetOn",
      "guide",
      "mount",
      "road",
      "dismount",
      "rerack",
      "helmetOff",
      "helmetDown",
      "run",
    ],
  );
  function at(of: string, event: string): number {
    return take.instant({ of, event });
  }
  function played(id: string): IAutoMovieMotionHumanSegment {
    return segments.find(
      (segment: IAutoMovieMotionHumanSegment): boolean => segment.id === id,
    )!;
  }
  // The helmet worn from its wear stroke to the take-off grip rides the head:
  // its offset from the head bone holds through the wheeling and the ride.
  function onHead(seconds: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.subtract(
      take.prop("helmet", seconds).position,
      take.bones("athlete", seconds).get("head")!.worldPosition,
    );
  }
  const worn: number = at("guide", "start");
  TestValidator.predicate(
    "the same helmet is worn from before the wheeling through the ride",
    [
      at("road", "start"),
      staged.road + staged.ridden / 2,
      at("dismount", "end"),
    ].every(
      (seconds: number): boolean =>
        AutoMovieEngineVector3.distance(onHead(seconds), onHead(worn)) < 0.005,
    ) &&
      played("helmetOn").plan.wears?.some(
        (wear: { prop: string }): boolean => wear.prop === "helmet",
      ) === true,
  );
  TestValidator.predicate(
    "the helmet is released onto the second rack",
    AutoMovieEngineVector3.distance(
      take.prop("helmet", take.duration).position,
      staged.racked,
    ) < 0.01,
  );
  function bike(seconds: number): IAutoMovieVector3 {
    return take.prop("bike", seconds).position;
  }
  const take0: number = at("guide", "take");
  const released: number = at("guide", "release");
  TestValidator.predicate(
    "the athlete stands out of the water before taking the bicycle",
    at("exit", "footDown") < at("exit", "end") && at("exit", "end") <= take0,
  );
  TestValidator.predicate(
    "the bicycle is parked until the wheeling starts and between its courses",
    AutoMovieEngineVector3.distance(bike(0), bike(staged.guide)) < 1e-9 &&
      AutoMovieEngineVector3.distance(
        bike(staged.guide + staged.wheeled),
        bike(staged.road),
      ) < 1e-9,
  );
  TestValidator.predicate(
    "the wheeling grip holds the same bicycle from take to release",
    take0 < released &&
      grips(played("guide"), "bike") &&
      AutoMovieEngineVector3.distance(bike(take0), bike(released)) > 1,
  );
  TestValidator.predicate(
    "the mount plants past the mount line and the dismount short of its line",
    at("mount", "mountLinePlant") <= at("mount", "end") &&
      at("dismount", "dismountLinePlant") <= at("dismount", "end"),
  );
  const mid: number = staged.road + staged.ridden / 2;
  TestValidator.predicate(
    "the rider sits the same moving bicycle on the ridden course",
    bears(played("road"), "seat", "bike") &&
      AutoMovieEngineVector3.distance(
        take.posture("athlete", mid).root,
        bike(mid),
      ) < 1.5 &&
      AutoMovieEngineVector3.distance(bike(staged.road), bike(mid)) > 3,
  );
  TestValidator.predicate(
    "the bicycle is wheeled back to its rack and stays there",
    grips(played("rerack"), "bike") &&
      AutoMovieEngineVector3.distance(
        bike(at("dismount", "end")),
        bike(staged.rerack),
      ) < 1e-9 &&
      AutoMovieEngineVector3.distance(
        bike(staged.rerack + staged.reracked),
        bike(take.duration),
      ) < 1e-9 &&
      at("run", "start") >= at("helmetDown", "end"),
  );

  // The stop variation halts the wheeling once and ends in the same state.
  const halted: aquaticCloseoutStages.ITriathlon =
    aquaticCloseoutStages.triathlon(body, "closeout-triathlon", true);
  const other: AutoMovieMotionHumanPerformance = halted.performance;
  TestValidator.predicate(
    "the stopped wheeling ends with the same bicycle and helmet state",
    halted.wheeled > staged.wheeled + 0.9 &&
      AutoMovieEngineVector3.distance(
        other.prop("bike", other.duration).position,
        take.prop("bike", take.duration).position,
      ) < 1e-9 &&
      AutoMovieEngineVector3.distance(
        other.prop("helmet", other.duration).position,
        halted.racked,
      ) < 0.01,
  );
}

function bears(
  segment: IAutoMovieMotionHumanSegment,
  part: IAutoMovieMotionHumanContactWindow["part"],
  subject: string,
): boolean {
  return segment.plan.contacts.some(
    (window: IAutoMovieMotionHumanContactWindow): boolean =>
      window.part === part &&
      window.support.kind === "prop" &&
      window.support.subject === subject,
  );
}

function grips(
  segment: IAutoMovieMotionHumanSegment,
  subject: string,
): boolean {
  return segment.plan.contacts.some(
    (window: IAutoMovieMotionHumanContactWindow): boolean =>
      window.kind === "grip" &&
      window.support.kind === "prop" &&
      window.support.subject === subject,
  );
}
