import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanRepeat,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareHumanRepeatedStroke } from "./prepareHumanRepeatedStroke";

test("binds the reached parent window before reading the count or generating events", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, { seed: "3", offset: 8 });
  type Instant = "start" | "prepare" | "voice" | "recover" | "end";
  const phases: IAutoMovieMotionHumanPhases<Instant> = requireMotionValue(
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        { name: "prepare", length: 0.125, fixed: true, event: false },
        { name: "voice", length: 1.26, fixed: true },
        { name: "recover", length: 0.25, fixed: true },
      ],
    }),
  );
  let count: number = 0;
  let collapsed: boolean = true;
  const reads: string[] = [];
  const request: IAutoMovieMotionHumanRepeat.IOf<Instant> = {
    phases: {
      ...phases,
      time(instant: Instant): number {
        reads.push(instant);
        if (instant === "recover") {
          if (collapsed) return phases.time("voice");
          count = 6;
        }
        return phases.time(instant);
      },
    },
    start: "voice",
    end: "recover",
    get count(): number {
      reads.push("count");
      return count;
    },
    get events(): string {
      reads.push("events");
      return "note";
    },
    envelope: "sine2",
    stroke: { type: "joint", angles: { jaw: [15, 0, 0] } },
  };
  const refusal: ReturnType<typeof readMotionFinding> = readMotionFinding(prepareHumanRepeatedStroke(context, request));
  assert.equal(refusal.axis, "end");
  assert.deepEqual(reads, ["voice", "recover"]);

  collapsed = false;
  reads.length = 0;
  const part: IAutoMovieMotionHumanPreparedPart = requireMotionValue(prepareHumanRepeatedStroke(context, request));
  assert.deepEqual(reads.slice(0, 3), ["voice", "recover", "count"]);
  assert.deepEqual(part.events.map(({ name }: IAutoMovieMotionEvent): string => name), [
    "note1", "note2", "note3", "note4", "note5", "note6",
  ]);
  const jaw: IAutoMovieMotionHumanPreparedPart["tracks"][number] = part.tracks[0]!;
  assert.ok(jaw.type === "joint");
  const at: ReturnType<typeof prepareReadPreparedVector> = prepareReadPreparedVector(jaw.angles);
  // A zero-based repeat translated after subdivision moves the second event
  // one binary64 step later. Both times show the same jaw pose.
  const peak: number = 0.4404753410001644;
  const late: number = 0.44047534100016444;
  assert.deepEqual(at(peak), at(late));
  assert.equal(part.events[1]!.time, peak);
  assert.equal(jaw.angles.times[3], peak);
});
