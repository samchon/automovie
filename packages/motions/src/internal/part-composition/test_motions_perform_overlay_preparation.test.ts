import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { composeHumanSegment } from "./composeHumanSegment";
import { standingPerformanceState } from "../../../../../tooling/test-runner/src/support/motions/standingPerformanceState";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { preparedMotion } from "../../../../../tooling/test-runner/src/support/motions/preparedMotion";

/**
 * Bind independent writers once and keep all the branches a fade reads.
 *
 * Scenarios:
 * 1. Two overlays with separate hands fade in together. Both, either, and
 *    neither are read in the recursive fade. Each writer binds once. The
 *    carrier is read four times and each overlay twice, with no new bindings.
 * 2. Both hands reach full weight. At the first release, an entering read
 *    observes the departing hand and an ordinary read leaves it to the carrier.
 * 3. Reading the carrier alone and revisiting the mixed fade in reverse order
 *    preserve their displayed joint angles.
 */
export async function test_motions_perform_overlay_preparation(): Promise<void> {
  const { state } = await standingPerformanceState();
  const person: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  const segment: IAutoMovieMotionHumanSegment = person.segments[0]!;
  const base: IAutoMovieMotionHumanPosture = {
    ...person.initial,
    limbs: {},
    joints: {
      ...person.initial.joints,
      leftIndexProximal: [0, 0, 0],
      rightIndexProximal: [0, 0, 0],
    },
  };
  const bindings: Record<Track, number> = { base: 0, left: 0, right: 0 };
  const reads: Record<Track, number> = { base: 0, left: 0, right: 0 };
  const start: number = 0.5;
  const leftEnd: number = 1.5;
  const rightEnd: number = 1.75;
  const carrier: IAutoMovieMotionHumanSegment = {
    ...segment,
    end: 2,
    motion: motion("base", 2, base.joints, ["leftHand", "rightHand"]),
  };
  const composed: IAutoMovieMotionHumanComposed = composeHumanSegment(
    {
      ...person,
      segments: [carrier],
      overlays: [
        overlay("left", 1, leftEnd, 40),
        overlay("right", 2, rightEnd, 30),
      ],
    },
    carrier,
  );
  const expected: typeof bindings = { base: 1, left: 1, right: 1 };
  TestValidator.equals("one sampler per independent writer", bindings, expected);

  const fade: number = 0.2;
  const middle: number = start + fade / 2;
  check(
    "both hands halfway through the entry fade",
    composed.read(middle).posture,
    20,
    15,
  );
  TestValidator.equals("all four branches are read", reads, {
    base: 4,
    left: 2,
    right: 2,
  });
  check("both hands at full weight", composed.read(1).posture, 40, 30);
  check(
    "the outgoing hand at an entering read",
    composed.read(leftEnd, undefined, undefined, leftEnd).posture,
    40,
    30,
  );
  check(
    "the outgoing hand at an ordinary read",
    composed.read(leftEnd).posture,
    0,
    30,
  );
  check(
    "only the right hand halfway through release",
    composed.read(rightEnd - fade / 2).posture,
    0,
    15,
  );
  check("the carrier's own read", composed.own(middle), 0, 0);
  const full: IAutoMovieMotionHumanComposed.IShown = composed.read(1);
  check(
    "returning to the fade with nearby fits",
    composed.read(middle, undefined, { fits: full.fits, tolerance: 0 }).posture,
    20,
    15,
  );
  TestValidator.equals(
    "no sampler bindings during playback",
    bindings,
    expected,
  );

  function motion(
    name: Track,
    end: number,
    joints: IAutoMovieMotionHumanPosture["joints"],
    channels: readonly AutoMovieMotionHumanChannel[],
  ): IAutoMovieMotionHumanSegment["motion"] {
    const stops: [number, number] = [1, 1];
    Object.defineProperty(stops, 0, {
      get(): number {
        ++bindings[name];
        return 1;
      },
    });
    const weight: IAutoMovieMotionHumanPreparedCurve = {
      times: [0, end],
      width: 1,
      degree: 0,
      coefficients: [1],
      stops,
    };
    return {
      ...preparedMotion.of([
        {
          type: "posture",
          name,
          slot: 0,
          over: false,
          channels,
          driven: channels,
          start: 0,
          end,
          weight,
          read: (): IAutoMovieMotionHumanPosture => {
            ++reads[name];
            return { ...base, joints };
          },
        },
      ]),
      end,
    };
  }

  function overlay(
    side: "left" | "right",
    index: number,
    end: number,
    flexion: number,
  ): IAutoMovieMotionHumanSegment.IOverlay {
    return {
      ...segment,
      index,
      entry: index,
      id: side,
      offset: start,
      entryTime: start,
      end,
      channels: [`${side}Hand`],
      context: { ...segment.context, offset: start },
      motion: motion(
        side,
        end - start,
        { [`${side}IndexProximal`]: [flexion, 0, 0] },
        [`${side}Hand`],
      ),
    };
  }
}

function check(
  name: string,
  posture: IAutoMovieMotionHumanPosture,
  left: number,
  right: number,
): void {
  TestValidator.predicate(
    name,
    nclose(posture.joints.leftIndexProximal?.[0] ?? 0, left, 1e-8) &&
      nclose(posture.joints.rightIndexProximal?.[0] ?? 0, right, 1e-8),
  );
}

type Track = "base" | "left" | "right";
