import type { IAutoMovieInspectionPick } from "@automovie/interface";
import {
  AutoMovieViewerInspector,
  AutoMovieViewerInspectorPlayhead,
} from "@automovie/viewer";
import { TestValidator } from "../../../../test/src/support/TestValidator";
import * as THREE from "three";

import { describeInspectorPicks } from "../../src/internal/inspection/describeInspectorPicks";
import { InspectorMountRecording } from "../../../../test/src/features/internal/InspectorMountRecording";

/**
 * The inspector shows the picks of the request it draws: each point marked on
 * the picture by its order and its ordered hits listed for the panel.
 *
 * Scenarios:
 *
 * 1. A paused clay picture of two quads, `hero` at x = -2 and `prop` at x = 2,
 *    picks three points across the middle row. The mount reports the hero, then
 *    nothing, then the prop, each with its delivered `MeshBasicMaterial` though
 *    the clay shade is applied, which stays applied after the query.
 * 2. The description marks each point at its fractions of the picture with its
 *    order and lists each hit's path, node, material, opacity, depth and
 *    point.
 * 3. Playing clears the report once and then reports nothing.
 *
 * Guards: a mount that picks through the applied inspection reports the clay
 * `MeshLambertMaterial`; one that never reports leaves the panel unanswered.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Drives the real scene mount with the recording host and reads what its report receives, then the panel's own description of it.
 * @evidence contracts/development/testing.md#independent-expectations The camera stands 8 m back on +Z with a 40 degree vertical field at 16:9, so u = 0.3 is the ray through x = -0.4 * 8 tan 20 deg * 16 / 9 on the quads' plane at depth 8, inside the hero's [-3, -1]; u = 0.5 passes between the quads.
 */
export async function test_viewer_inspector_picks(): Promise<void> {
  const subject = new InspectorMountRecording.Subject(4);
  const host = new InspectorMountRecording.Host();
  const report = new PickReport();
  const playhead = new AutoMovieViewerInspectorPlayhead();
  const request = AutoMovieViewerInspector.readAddress(
    "at=0&shade=clay&pick=0.3:0.5,0.5:0.5,0.7:0.5",
  );
  const mounted = AutoMovieViewerInspector.mountScene({
    subject,
    name: "quads",
    request,
    playhead,
    host,
    report,
  });
  try {
    await subject.arrive();
    await host.run(0);
    TestValidator.equals("errors", report.errors, []);
    TestValidator.equals("one report", report.picked.length, 1);
    const [{ picks, seconds }] = report.picked as [IPicked];
    TestValidator.equals("second", seconds, 0);
    TestValidator.equals(
      "points",
      picks.map((pick: IAutoMovieInspectionPick) => pick.point),
      [
        { u: 0.3, v: 0.5 },
        { u: 0.5, v: 0.5 },
        { u: 0.7, v: 0.5 },
      ],
    );
    TestValidator.equals(
      "hit paths",
      picks.map((pick: IAutoMovieInspectionPick) =>
        pick.hits.map((hit) => [
          hit.path,
          hit.node,
          hit.material,
          hit.materialType,
          hit.opaque,
        ]),
      ),
      [
        [["hero", "hero", null, "MeshBasicMaterial", true]],
        [],
        [["prop", "prop", null, "MeshBasicMaterial", true]],
      ],
    );
    const hit = picks[0]!.hits[0]!;
    const x: number = -0.4 * 8 * Math.tan(Math.PI / 9) * (16 / 9);
    TestValidator.predicate(
      "hero depth and point",
      Math.abs(hit.depth - 8) < 1e-9 &&
        Math.abs(hit.point.x - x) < 1e-9 &&
        Math.abs(hit.point.y) < 1e-9 &&
        Math.abs(hit.point.z) < 1e-9,
    );
    const hero = subject.instance!.scene.getObjectByName("hero") as THREE.Mesh;
    TestValidator.equals(
      "clay stays applied",
      (hero.material as THREE.Material).type,
      "MeshLambertMaterial",
    );

    TestValidator.equals(
      "described",
      describeInspectorPicks(request.inspection.pick, picks),
      [
        {
          label: "1",
          left: "30%",
          top: "50%",
          point: "u 0.3, v 0.5",
          hits: [
            `hero · node hero · material (unnamed) MeshBasicMaterial · opaque · depth 8 m · at ${Number(x.toFixed(3))}, 0, 0`,
          ],
          skipped: [],
        },
        {
          label: "2",
          left: "50%",
          top: "50%",
          point: "u 0.5, v 0.5",
          hits: [],
          skipped: [],
        },
        {
          label: "3",
          left: "70%",
          top: "50%",
          point: "u 0.7, v 0.5",
          hits: [
            `prop · node prop · material (unnamed) MeshBasicMaterial · opaque · depth 8 m · at ${Number((-x).toFixed(3))}, 0, 0`,
          ],
          skipped: [],
        },
      ],
    );
    TestValidator.equals(
      "unanswered while no pick is reported",
      describeInspectorPicks(request.inspection.pick, []).map(
        (entry) => entry.hits,
      ),
      [null, null, null],
    );

    playhead.play();
    await host.run(100);
    await host.run(200);
    TestValidator.equals(
      "cleared once when playing",
      report.picked.slice(1).map((entry: IPicked) => entry.picks),
      [[]],
    );
  } finally {
    mounted.dispose();
  }
}

/** The recording report, also keeping every picks report. */
class PickReport extends InspectorMountRecording.Report {
  /** Every picks report, in order. */
  public readonly picked: IPicked[] = [];

  /** Keep the picks and their second. */
  public picks(
    picks: readonly IAutoMovieInspectionPick[],
    seconds: number,
  ): void {
    this.picked.push({ picks, seconds });
  }
}

/** One picks report. */
interface IPicked {
  picks: readonly IAutoMovieInspectionPick[];
  seconds: number;
}
