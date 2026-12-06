import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanRefusal } from "../../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import {
  prepareHumanObjectState,
} from "../../../../../../packages/motions/src/internal/object-articulation/prepareHumanObjectState";
import {
  readProvisionalHumanObjectTravel,
} from "../../../../../../packages/motions/src/internal/object-articulation/readProvisionalHumanObjectTravel";
import {
  prepareHumanObjectSettlement,
} from "../../../../../../packages/motions/src/internal/object-articulation/prepareHumanObjectSettlement";
import { standingPerformanceState } from "../../../support/motions/standingPerformanceState";
import type { IHumanPerformanceState } from "../../../../../../packages/motions/src/internal/performance-state/IHumanPerformanceState";

/**
 * The prepared writers of a prop give the same state as the linear read, and
 * the drive admission still refuses the first overlapping pair after its scan
 * stops at the first later start past an end.
 *
 * Scenarios:
 *
 * 1. Two coupled degrees with equal starts, a tie in start order, a gap between
 *    windows, a writer of another coordinate of the same degree and an
 *    unbounded track are read at every start, end and between them, out of
 *    order. Values and key order match the linear read.
 * 2. Overlapping drives of one degree are refused with the first conflicting pair,
 *    after a drive of another degree overlaps them.
 * 3. Drives that only follow each other are admitted.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The summary names the two equivalences and the scenarios list the orderings and windows they cover.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the performance's prop state and admission through their owner on typed in-memory writers.
 * @evidence contracts/development/testing.md#independent-expectations The linear read is the reference for every value and key order; the refused pair is fixed by the fixture's declared windows.
 */
export async function test_motions_perform_prop_writer_index(): Promise<void> {
  const prop: IAutoMovieMotionHumanProp = {
    subject: "box",
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    points: {},
  };
  const { state } = await standingPerformanceState([prop]);
  function withWriters(
    writers: readonly IAutoMovieMotionHumanPerformanceState.IWriter[],
  ): IHumanPerformanceState {
    return {
      ...state,
      props: [{ ...state.props[0]!, writers: () => writers }],
    };
  }
  function writer(
    articulation: string,
    leader: string,
    start: number,
    end: number,
    base: number,
  ): IAutoMovieMotionHumanPerformanceState.IWriter {
    return {
      articulation,
      leader,
      start,
      end,
      travel: (seconds: number): number => base + seconds,
    };
  }
  const ordered: IAutoMovieMotionHumanPerformanceState.IWriter[] = [
    writer("lid", "lid", 0, 1, 10),
    writer("latch", "latch", 0, 0.5, 20),
    writer("lidTurn", "lid", 0.5, 2, 30),
    writer("latch", "latch", 0.5, 0.5, 40),
    writer("lid", "lid", 3, 4, 50),
    writer("latch", "latch", 3.5, Infinity, 60),
  ];
  const self = withWriters(ordered);
  prepareHumanObjectSettlement(self)();
  const prepared = prepareHumanObjectState(self, prop);
  const seconds: number[] = [
    2.5, -1, 0, 0.25, 0.5, 0.75, 1, 1.5, 2, 3, 3.25, 3.5, 4, 9, 0.5, -1,
  ];
  for (const at of seconds)
    TestValidator.predicate(
      `the prepared state at ${at} s`,
      JSON.stringify(
        Object.entries(prepared(at)),
      ) ===
        JSON.stringify(
          Object.entries(readProvisionalHumanObjectTravel(ordered, at)!),
        ),
    );

  function drive(
    leader: string,
    from: number,
    to: number,
    name: string,
  ): IAutoMovieMotionHumanPerformanceState.IWriter {
    return {
      ...writer(leader, leader, from, to, 0),
      source: {
        ...state.people[0]!.segments[0]!,
        subject: "ann",
        name,
      },
    };
  }
  function admitted(
    drives: IAutoMovieMotionHumanPerformanceState.IWriter[],
  ): AutoMovieMotionHumanRefusal | undefined {
    try {
      prepareHumanObjectSettlement(withWriters(drives))();
      return undefined;
    } catch (error) {
      if (error instanceof AutoMovieMotionHumanRefusal) return error;
      throw error;
    }
  }
  const refused: AutoMovieMotionHumanRefusal | undefined = admitted([
    drive("lid", 0, 2, "open"),
    drive("latch", 1, 3, "unlatch"),
    drive("lid", 1.5, 4, "close"),
  ]);
  TestValidator.predicate(
    "the first overlapping pair of one degree is refused",
    refused instanceof AutoMovieMotionHumanRefusal &&
      refused.act === "close" &&
      refused.value === "box.lid",
  );
  TestValidator.equals(
    "following drives are admitted",
    admitted([
      drive("lid", 0, 1, "open"),
      drive("latch", 2, 3, "unlatch"),
      drive("lid", 2.5, 4, "close"),
    ]),
    undefined,
  );
}
