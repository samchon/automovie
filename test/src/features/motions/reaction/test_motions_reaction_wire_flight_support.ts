import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanWireFlight,
  IAutoMovieProficiency,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { wireFlight } from "../../../../../packages/motions/src/reaction/internal/wireFlight";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";
import { throwsError } from "../../internal/throwsError";
import { vclose } from "../../internal/vclose";

/**
 * Wire flight declares only real support and offers authored aerial routes.
 *
 * Scenarios:
 *
 * 1. Through a right-angle waypoint the polyline turns by 90 degrees while the
 *    curve passes the same waypoint with a continuous direction.
 * 2. A hover holds its start and refuses a moving end.
 * 3. A flight ending at the standing height lands: `land` falls a lift share
 *    before the end, both feet are planted on the ground from there and a
 *    following stand is admitted.
 * 4. A flight ending 2 m up has `arrive` and no `land`, declares no support after
 *    the release, and a following stand is refused at its base.
 * 5. An air step lifts the root by its rise at a quarter of its interval and names
 *    that interval. Overlapping steps are refused.
 * 6. A standing neighbour's pose is the same with or without the flier and in
 *    either declaration order.
 */
export async function test_motions_reaction_wire_flight_support(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  // 1. Polyline and curve through a right-angle waypoint.
  const entry: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw"> = {
    root: { x: 0, y: 0, z: 0 },
    yaw: 0,
  };
  const via: IAutoMovieVector3[] = [{ x: 0, y: 2, z: 2 }];
  const end: IAutoMovieVector3 = { x: 2, y: 2, z: 2 };
  function directions(
    route: wireFlight.IPath,
  ): [IAutoMovieVector3, IAutoMovieVector3] {
    const at: number = route.lengths[1]!;
    const here: IAutoMovieVector3 = route.at(at);
    return [
      AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(here, route.at(at - 1e-4)),
      ),
      AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(route.at(at + 1e-4), here),
      ),
    ];
  }
  const polyline: wireFlight.IPath = wireFlight.path(4, entry, via, end);
  const curve: wireFlight.IPath = wireFlight.path(4, entry, via, end, "curve");
  const [into, out] = directions(polyline);
  const [smoothIn, smoothOut] = directions(curve);
  TestValidator.predicate(
    "the polyline turns square and the curve keeps its direction at the waypoint",
    nclose(AutoMovieEngineVector3.dot(into, out), 0, 1e-6) &&
      vclose(curve.at(curve.lengths[1]!), via[0]!, 1e-9) &&
      AutoMovieEngineVector3.dot(smoothIn, smoothOut) > 0.9999 &&
      vclose(curve.at(curve.total), end, 1e-9),
  );

  // 2. A hover holds its start.
  const hover: wireFlight.IPath = wireFlight.path(
    1,
    entry,
    [],
    entry.root,
    "polyline",
    true,
  );
  TestValidator.predicate(
    "a hover has no length and stays at its start, and a moving hover is refused",
    hover.total === 0 &&
      vclose(hover.at(0), entry.root, 0) &&
      throwsError(() =>
        wireFlight.path(1, entry, [], { x: 1, y: 0, z: 0 }, "polyline", true),
      ),
  );

  // The standing root height the flight starts from.
  function play(
    flight: IAutoMovieMotionHumanWireFlight.IParams,
    after: boolean,
  ): AutoMovieMotionHumanPerformance {
    const flown = AutoMovieMotionHumanChain.subject("flier")
      .stand({ hold: 0.6 }, "ready")
      .registered("wireFlight", flight, "fly");
    return new AutoMovieMotionHumanPerformance({
      seed: "wire-support",
      performers: [
        {
          subject: "flier",
          body,
          at: entry.root,
          yaw: 0,
          proficiency: TRAINED,
        },
      ],
      composition: (after ? flown.stand({ hold: 0.5 }) : flown).node,
      laws: [wireFlight],
    });
  }
  const standing: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "wire-support",
      performers: [
        {
          subject: "flier",
          body,
          at: entry.root,
          yaw: 0,
          proficiency: TRAINED,
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("flier").stand({
        hold: 0.6,
      }).node,
    });
  const quiet: IAutoMovieMotionHumanSegment = standing.segments("flier")[0]!;
  const height: number = quiet.plan.posture(quiet.plan.duration).root.y;
  function flightOf(
    take: AutoMovieMotionHumanPerformance,
  ): IAutoMovieMotionHumanSegment {
    return take
      .segments("flier")
      .find(
        (segment: IAutoMovieMotionHumanSegment): boolean =>
          segment.id === "fly",
      )!;
  }
  function event(
    segment: IAutoMovieMotionHumanSegment,
    name: string,
  ): number | undefined {
    const found: { name: string; share: number } | undefined =
      segment.plan.events.find(
        (each: { name: string }): boolean => each.name === name,
      );
    return found === undefined
      ? undefined
      : found.share * segment.plan.duration;
  }
  function plants(
    segment: IAutoMovieMotionHumanSegment,
  ): IAutoMovieMotionHumanContactWindow[] {
    return segment.plan.contacts.filter(
      (contact: IAutoMovieMotionHumanContactWindow): boolean =>
        contact.kind === "plant",
    );
  }

  // 3. A level flight lands.
  const level: IAutoMovieMotionHumanWireFlight.IParams = {
    to: { x: 0, y: height, z: 2 },
    duration: 3,
  };
  const landed: IAutoMovieMotionHumanSegment = flightOf(play(level, true));
  TestValidator.predicate(
    "a level flight lands a lift share early and stands planted on the ground",
    nclose(event(landed, "land")!, (1 - wireFlight.LIFT) * 3, 1e-9) &&
      nclose(event(landed, "arrive")!, 3, 1e-9) &&
      plants(landed).filter(
        (contact: IAutoMovieMotionHumanContactWindow): boolean =>
          nclose(contact.from, 1 - wireFlight.LIFT, 1e-12) &&
          contact.to === 1 &&
          contact.support.kind === "ground",
      ).length === 2,
  );

  // 4. An elevated end is in the air.
  const raised: IAutoMovieMotionHumanWireFlight.IParams = {
    to: end,
    via,
    duration: 4,
  };
  const aloft: IAutoMovieMotionHumanSegment = flightOf(play(raised, false));
  TestValidator.predicate(
    "an elevated end arrives without landing or support",
    event(aloft, "land") === undefined &&
      nclose(event(aloft, "arrive")!, 4, 1e-9) &&
      plants(aloft).every(
        (contact: IAutoMovieMotionHumanContactWindow): boolean =>
          contact.to <= wireFlight.LIFT,
      ),
  );
  TestValidator.predicate(
    "a stand after an elevated end is refused at its base",
    (() => {
      try {
        play(raised, true);
        return false;
      } catch (error: unknown) {
        return (
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "base" &&
          error.act === "stand"
        );
      }
    })(),
  );

  // 5. An air step lifts the route and names its interval.
  const stepped: IAutoMovieMotionHumanSegment = flightOf(
    play(
      { ...raised, steps: [{ foot: "leftFoot", at: 0.5, rise: 0.3 }] },
      false,
    ),
  );
  const peak: number = 2 + wireFlight.AIR_STEP / 4;
  TestValidator.predicate(
    "the step peaks at its rise above the unstepped route",
    nclose(
      stepped.plan.posture(peak).root.y - aloft.plan.posture(peak).root.y,
      0.3,
      1e-9,
    ) &&
      nclose(event(stepped, "step1")!, 2, 1e-9) &&
      nclose(event(stepped, "step1End")!, 2 + wireFlight.AIR_STEP, 1e-9),
  );
  TestValidator.predicate(
    "overlapping steps are refused",
    throwsError(() =>
      play(
        {
          ...raised,
          steps: [
            { foot: "leftFoot", at: 0.5, rise: 0.3 },
            { foot: "rightFoot", at: 0.52, rise: 0.3 },
          ],
        },
        false,
      ),
    ),
  );

  // 6. A standing neighbour is independent of the flier.
  const neighbour = AutoMovieMotionHumanChain.subject("other").stand({
    hold: 4,
  });
  const flier = AutoMovieMotionHumanChain.subject("flier").registered(
    "wireFlight",
    raised,
  );
  function scene(
    parts: "alone" | "after" | "before",
  ): AutoMovieMotionHumanPerformance {
    return new AutoMovieMotionHumanPerformance({
      seed: "wire-support",
      performers: [
        {
          subject: "other",
          body,
          at: { x: 3, y: 0, z: 0 },
          yaw: 0,
          proficiency: TRAINED,
        },
        ...(parts === "alone"
          ? []
          : [
              {
                subject: "flier",
                body,
                at: entry.root,
                yaw: 0,
                proficiency: TRAINED,
              },
            ]),
      ],
      composition: (parts === "alone"
        ? neighbour
        : parts === "after"
          ? neighbour.with(flier)
          : flier.with(neighbour)
      ).node,
      laws: [wireFlight],
    });
  }
  const reference: AutoMovieMotionHumanPerformance = scene("alone");
  TestValidator.predicate(
    "the neighbour's pose ignores the flier and the declaration order",
    (["after", "before"] as const).every((parts): boolean => {
      const take: AutoMovieMotionHumanPerformance = scene(parts);
      return [0.5, 2, 3.5].every((t: number): boolean =>
        [...reference.bones("other", t)].every(([bone, resolved]): boolean =>
          vclose(
            take.bones("other", t).get(bone)!.worldPosition,
            resolved.worldPosition,
            1e-12,
          ),
        ),
      );
    }),
  );
}

const TRAINED: IAutoMovieProficiency = { level: "trained" };
