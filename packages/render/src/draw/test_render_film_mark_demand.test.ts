import type {
  IAutoMovieContactReceipt,
  IAutoMovieInspectionRequest,
  IAutoMovieMark,
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalSupportWrench,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieRenderDrawPlacement,
  AutoMovieRenderFilm,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderDrawSubject,
  type IAutoMovieRenderFilmProduction,
  type IAutoMovieRenderInspectionHandle,
} from "@automovie/render";
import {
  AutoMovieViewerInspector,
  AutoMovieViewerInspectorPlayhead,
  type IAutoMovieViewerInspectorScene,
} from "@automovie/viewer";
import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

import { InspectionScene } from "../../../../tooling/test-runner/src/support/render/InspectionScene";
import { InspectorMountRecording } from "../../../../tooling/test-runner/src/support/viewer/InspectorMountRecording";

/**
 * Film mark readers follow the placed request and clock.
 *
 * Scenarios:
 *
 * 1. Plain placement skips all mark readers. An undeclared custom kind still
 *    admits a colour-only request without reading the film's physical marks.
 * 2. Contact and support requests read only their selected physical families.
 *    An in-place change to a live receipt is present on the next placement.
 * 3. Mount-lifetime histories are prepared once across request changes, later
 *    and repeated reverse seeks. The declarations admit a silent frame, a
 *    contact step ends at its right boundary, and support expires independently.
 * 4. The Inspector discovers kinds at arrival, skips mark readers on a plain
 *    paint, and restores the previous selection when a new request is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the exercised request, source lifetime and seek boundaries.
 * @evidence contracts/development/testing.md#behavioral-verification Mounts the film through its public subject and draw placement, observing the readers it calls and the marks it selects.
 * @evidence contracts/development/testing.md#independent-expectations The authored receipt governs [1, 1.25) and the support row governs [1, 1.5). Their own ids determine the expected mark paths. A counted immutable receipt accessor witnesses repeated preparation.
 */
export async function test_render_film_mark_demand(): Promise<void> {
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const sample: IAutoMovieContactReceipt.ISample = {
    start: 1,
    end: 1.25,
    impulse: 10,
    point: origin,
    normal: { x: 0, y: 1, z: 0 },
    separation: 0,
    compression: 0,
  };
  const a: IAutoMovieContactReceipt["a"] = {
    body: "hero",
    bone: "hand",
    shape: "palm",
    material: "skin",
  };
  let prepared: number = 0;
  const receipt: IAutoMovieContactReceipt = {
    ...sample,
    id: "touch",
    source: "solver",
    get a(): IAutoMovieContactReceipt["a"] {
      ++prepared;
      return a;
    },
    b: { body: "floor", bone: "root", shape: "plane", material: "stone" },
    samples: [sample],
  };
  const receipts: readonly IAutoMovieContactReceipt[] = [receipt];
  const wrench: IAutoMoviePhysicalSupportWrench = {
    body: "hero",
    time: 1,
    origin,
    requested: { force: { x: 0, y: 1, z: 0 }, torque: origin },
    allocated: { force: { x: 0, y: 1, z: 0 }, torque: origin },
    residual: { force: origin, torque: origin },
    pointCount: 1,
  };
  let placed: number = 0;
  const reads: string[] = [];
  const production: IAutoMovieRenderFilmProduction = {
    scene: new THREE.Scene(),
    camera: new THREE.PerspectiveCamera(),
    seek: (seconds: number): void => {
      placed = seconds;
    },
    dispose: (): void => {},
    marks(seconds: number): readonly IAutoMovieMark[] {
      TestValidator.predicate(
        "custom reader stays bound to the film",
        this === production,
      );
      TestValidator.equals(
        "custom reader sees the placed second",
        seconds,
        placed,
      );
      reads.push("custom");
      return [
        InspectionScene.mark("hero/witness", "witness/custom", 0x007bff, {
          type: "arrows",
          origins: [0, 0, 0],
          vectors: [1, 0, 0],
        }),
      ];
    },
    performance: {
      bodies: [],
      frame: (): IAutoMoviePhysicalFrame => {
        reads.push("frame");
        return { time: placed, bodies: {} };
      },
      contacts: (): readonly IAutoMovieContactReceipt[] => {
        reads.push("contact");
        return receipts;
      },
      supports: (): IAutoMovieRenderFilmProduction.ISupportHistory => {
        reads.push("support");
        return { wrenches: [wrench], interval: 0.5 };
      },
      metresPerNewton: 0.01,
      maximumArrowLength: 0.2,
    },
  };
  const subject: IAutoMovieRenderDrawSubject = AutoMovieRenderFilm.subject(
    "marks",
    {
      durationSeconds: 2,
      fps: 4,
      create: async (): Promise<IAutoMovieRenderFilmProduction> => production,
    },
  );
  const instance: IAutoMovieRenderDrawScene = await subject.create();
  const renderer: InspectorMountRecording.Renderer =
    new InspectorMountRecording.Renderer();
  const draw: AutoMovieRenderDrawPlacement = new AutoMovieRenderDrawPlacement(
    "marks",
    instance,
    renderer,
  );

  try {
    await draw.inspect(InspectionScene.ask({}), 1);
    TestValidator.equals("plain draw reads no marks", reads.splice(0), []);
    await draw.inspect(
      InspectionScene.ask({
        color: [{ pattern: "witness/custom", color: 0xc04030 }],
      }),
      1,
    );
    TestValidator.equals(
      "colour admission reads custom marks",
      reads.splice(0),
      ["custom"],
    );
    const contact: IAutoMovieInspectionRequest = InspectionScene.ask({
      marks: ["contact/*"],
    });
    const first: IAutoMovieRenderInspectionHandle = await draw.inspect(
      contact,
      1,
    );
    TestValidator.equals("clamped contact paths", first.selected, [
      "hero/hand/contact/touch",
      "floor/root/contact/touch",
    ]);
    TestValidator.equals(
      "contact request reads its family and custom marks",
      reads.splice(0),
      ["custom", "contact"],
    );
    receipt.id = "replaced";
    TestValidator.equals(
      "a live receipt can change at the same second",
      (await draw.inspect(contact, 1)).selected,
      ["hero/hand/contact/replaced", "floor/root/contact/replaced"],
    );
    reads.splice(0);
    TestValidator.equals(
      "support alone selects the allocation",
      (await draw.inspect(InspectionScene.ask({ marks: ["support/*"] }), 1)).selected,
      ["hero/support/allocated"],
    );
    TestValidator.equals(
      "support request skips contact and skeleton",
      reads.splice(0),
      ["support", "custom"],
    );
  } finally {
    draw.restore();
    instance.dispose();
  }

  let supportPrepared: number = 0;
  const wrenches: readonly IAutoMoviePhysicalSupportWrench[] = [wrench];
  production.performance!.contacts = receipts;
  production.performance!.supports = {
    get wrenches(): readonly IAutoMoviePhysicalSupportWrench[] {
      ++supportPrepared;
      return wrenches;
    },
    interval: 0.5,
  };
  const stable: IAutoMovieRenderDrawScene = await subject.create();
  const playback: AutoMovieRenderDrawPlacement =
    new AutoMovieRenderDrawPlacement("marks", stable, renderer);
  try {
    const both: IAutoMovieInspectionRequest = InspectionScene.ask({
      marks: ["contact", "support"],
    });
    const count = async (seconds: number): Promise<number> =>
      (await playback.inspect(both, seconds)).selected.length;
    TestValidator.equals(
      "declared kinds admit a silent frame",
      await count(0.75),
      0,
    );
    const afterPrepare: number = prepared;
    TestValidator.predicate(
      "the stable receipt was prepared",
      afterPrepare > 0,
    );
    TestValidator.equals(
      "episode and support boundaries survive reverse seeks",
      [await count(1), await count(1.25), await count(1.5), await count(1)],
      [3, 1, 0, 3],
    );
    await playback.inspect(InspectionScene.ask({ marks: ["contact/*"] }), 1);
    TestValidator.equals(
      "stable histories are prepared once",
      [prepared, supportPrepared],
      [afterPrepare, 1],
    );
  } finally {
    playback.restore();
    stable.dispose();
  }

  const host: InspectorMountRecording.Host = new InspectorMountRecording.Host();
  const report: InspectorMountRecording.Report =
    new InspectorMountRecording.Report();
  const mounted: IAutoMovieViewerInspectorScene =
    AutoMovieViewerInspector.mountScene({
      name: "marks",
      subject,
      request: AutoMovieViewerInspector.readAddress("at=1"),
      playhead: new AutoMovieViewerInspectorPlayhead(),
      host,
      report,
    });
  try {
    await host.run(0);
    TestValidator.equals(
      "arrival discovers the custom kind and both physical histories",
      report.facts[0]?.marks.map((mark: IAutoMovieMark): string => mark.kind),
      [
        "witness/custom",
        "contact/clamped",
        "contact/clamped",
        "support/allocated",
      ],
    );
    reads.splice(0);
    await host.run(16);
    TestValidator.equals(
      "plain paint reads the frame only for diagnostics",
      reads.splice(0),
      ["frame"],
    );
    mounted.apply(AutoMovieViewerInspector.readAddress("at=1&marks=contact"));
    await host.run(32);
    const contactLegend: (typeof report.legends)[number] | undefined =
      report.legends.at(-1);
    TestValidator.equals(
      "selected contact shows two arrows",
      contactLegend?.map((entry): number => entry.count),
      [2],
    );
    mounted.apply(AutoMovieViewerInspector.readAddress("at=1&marks=missing"));
    await host.run(48);
    TestValidator.equals(
      "the Inspector refuses the missing kind",
      report.refusals.length,
      1,
    );
    TestValidator.equals(
      "the refused switch preserves the contact legend",
      report.legends.at(-1),
      contactLegend,
    );
    TestValidator.equals(
      "the Inspector completed each paint",
      report.errors,
      [],
    );
  } finally {
    mounted.dispose();
  }
}
