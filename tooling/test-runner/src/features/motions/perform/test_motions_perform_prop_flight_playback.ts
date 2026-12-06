import { AutoMovieEngineAir } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSegment,
  IAutoMovieProjectile,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { prepareSelectHumanFlight } from "../../../../../../packages/motions/src/internal/prop-custody/prepareSelectHumanFlight";
import { standingPerformanceState } from "../../../support/motions/standingPerformanceState";
import { vclose } from "../../../support/numeric/vclose";
import { prepareSample as humanPropFlightFramePrepareSample } from "../../../../../../packages/motions/src/internal/human-performance-reading/human-prop-flight-frame/prepareSample";
import { prepareActive as humanPropFlightPrepareActive } from "../../../../../../packages/motions/src/internal/human-performance-reading/human-prop-flight/prepareActive";
import { prepareApproach } from "../../../../../../packages/motions/src/internal/human-performance-reading/human-prop-flight/prepareApproach";
import { prepareFrame as humanPropFlightPrepareFrame } from "../../../../../../packages/motions/src/internal/human-performance-reading/human-prop-flight/prepareFrame";
import type { IHumanPerformanceState } from "../../../../../../packages/motions/src/internal/performance-state/IHumanPerformanceState";
import { indexHumanPerformanceView } from "../../../support/motions/indexHumanPerformanceView";

/**
 * Quaternion rotation, a metre-scale translation and input rounding fit 32
 * ulps.
 */
const FRAME_ROUNDING_METRES: number = 32 * Number.EPSILON;

/** The displayed origin sits beside the centre in the prop's own X direction. */
const CENTRE: IAutoMovieVector3 = { x: 0.25, y: 0, z: 0 };

/** A quarter turn about world up sends local +X to world -Z. */
const QUARTER: IAutoMovieQuaternion = {
  x: 0,
  y: Math.SQRT1_2,
  z: 0,
  w: Math.SQRT1_2,
};

/**
 * A prop's prepared launches own its display until the next grip or launch.
 * Reading an approach uses the same launch at both seconds and expresses its
 * sphere's centre in the displayed prop frame.
 *
 * Scenarios:
 *
 * 1. The first launch at 1 s owns its interval. Of two launches at its exact
 *    superseding instant, 2 s, the later receipt in film order owns the tie.
 *    A grip at 1.25 s excludes the first launch from later reads. The second
 *    launch stops being eligible at 4 s. Seeking earlier reads the first again.
 * 2. A constant-speed first flight centres advance 2 metres per second. Its
 *    displayed origin is 0.25 m toward +Z from its physical centre.
 * 3. An approach spanning two launches or ending before its own earlier sample
 *    cannot report both frames. Equal requested seconds share one frame.
 * 4. Ground contact takes ownership of the display at its exact time.
 * 5. An overlapping flight can still display after a later one ends. A launch
 *    appended during a sweep is visible to the provisional reader.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names launch and grip ownership boundaries, physical center versus displayed origin, approach clock restrictions and exact contact.
 * @evidence contracts/development/testing.md#behavioral-verification Observes receipt identity for tied launches, a reverse seek, a grip cutoff, overlapping intervals and an append during provisional placement. It also reads approach positions, shared frame identity and the frame at contact.
 * @evidence contracts/development/testing.md#independent-expectations At speed 2 m/s the first flight advances 0.5 and 1 m by 1.25 and 1.5 s. Its rotated local offset puts display Z at 0.25 m. The second launch wins at 2 s, the approach needs both timestamps on one flight in order, and the contact frame wins exactly at 3 s.
 */
export async function test_motions_perform_prop_flight_playback(): Promise<void> {
  const { state } = await standingPerformanceState([
    {
      subject: "ball",
      frame: { position: { x: 0, y: 1, z: 0.25 }, rotation: QUARTER },
      points: {},
    },
  ]);
  const segment: IAutoMovieMotionHumanSegment =
    state.people[0]!.segments[0]!;
  const source: IAutoMovieMotionHumanPropFlight.IFlight["source"] = {
    ...segment,
    subject: "actor",
  };
  const origin: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const velocity: IAutoMovieVector3 = { x: 2, y: 0, z: 0 };
  const projectile: IAutoMovieProjectile = {
    origin,
    velocity,
    gravity: { x: 0, y: 0, z: 0 },
    attitude: { kind: "fixed", rotation: QUARTER },
  };
  const departure: Omit<IAutoMovieMotionHumanPropFlight.IFlight, "frame"> = {
    prop: "ball",
    launch: 1,
    source,
    published: {
      prop: "ball",
      point: { ...origin, z: 0.25 },
      velocity,
      time: 0,
      sphere: { centre: CENTRE, radius: 0.1 },
    },
    projectile,
    at: AutoMovieEngineAir.prepareProjectile(projectile),
    end: Infinity,
    supersededAt: 2,
  };
  const arrival: typeof departure = {
    ...departure,
    launch: 2,
    end: 3,
    supersededAt: 4,
    contact: {
      struck: { kind: "ground" },
      outcome: "stick",
      point: { x: 2, y: 0, z: 0 },
      normal: { x: 0, y: 1, z: 0 },
      velocity,
      offset: { position: { x: 2, y: 0.1, z: 0.25 }, rotation: QUARTER },
    },
  };
  const first: IAutoMovieMotionHumanPropFlight.IFlight = {
    ...departure,
    frame: humanPropFlightFramePrepareSample(state, departure),
  };
  const second: IAutoMovieMotionHumanPropFlight.IFlight = {
    ...arrival,
    frame: humanPropFlightFramePrepareSample(state, arrival),
  };
  const tied: IAutoMovieMotionHumanPropFlight.IFlight = {
    ...first,
    launch: 2,
    supersededAt: 2,
  };
  const flights = [first, tied, second];
  const self: IHumanPerformanceState = indexHumanPerformanceView({
    ...state,
    props: [
      {
        ...state.props[0]!,
        activeFlight: prepareSelectHumanFlight(flights, true),
        flights: () => flights,
      },
    ],
  });
  const active = humanPropFlightPrepareActive(self, "ball");
  TestValidator.predicate(
    "the last eligible launch owns each instant",
    active(0.875) === undefined &&
      active(1) === first &&
      active(1.5) === first &&
      active(1.5, 1.25) === undefined &&
      active(2) === second &&
      active(4 - 1 / 1024) === second &&
      active(4) === undefined &&
      active(4.125) === undefined &&
      active(1.5) === first,
  );

  const spanning: IAutoMovieMotionHumanPropFlight.IFlight = {
    ...first,
    supersededAt: 5,
  };
  const overlapping = prepareSelectHumanFlight([spanning, second], true);
  TestValidator.predicate(
    "an earlier overlapping launch can own the instant a later one ends",
    overlapping(2) === second &&
      overlapping(4) === spanning &&
      overlapping(4, 2) === undefined,
  );

  const pending: IAutoMovieMotionHumanPropFlight.IFlight[] = [first];
  const provisional = prepareSelectHumanFlight(pending);
  pending.push(second);
  TestValidator.predicate(
    "a provisional read can see launches appended during the sweep",
    provisional(2) === second && provisional(1.5) === first,
  );

  const readApproach = prepareApproach(self, "ball");
  const approach: IAutoMovieMotionHumanPropReader.IFlightApproach | undefined =
    readApproach(1.5, 1.25);
  TestValidator.predicate(
    "the centre is turned back into the prop's frame at both reads",
    approach !== undefined &&
      approach.launch === first.published &&
      vclose(
        approach.before.position,
        { x: 0.5, y: 1, z: 0.25 },
        FRAME_ROUNDING_METRES,
      ) &&
      vclose(
        approach.frame.position,
        { x: 1, y: 1, z: 0.25 },
        FRAME_ROUNDING_METRES,
      ),
  );
  const same: IAutoMovieMotionHumanPropReader.IFlightApproach =
    readApproach(1.5, 1.5)!;
  TestValidator.predicate(
    "only one launch can be read as an approach",
    same.frame === same.before &&
      readApproach(2.25, 1.75) === undefined &&
      readApproach(1.25, 1.5) === undefined,
  );

  TestValidator.predicate(
    "ground contact takes ownership at the exact instant",
    humanPropFlightPrepareFrame(self, "ball")(3, 2) === second.contact!.offset,
  );
}
