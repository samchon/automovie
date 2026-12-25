import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieHumanBodyAnatomy, IAutoMovieHumanHeadIdentity } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createPhotoFace } from "../internal/test/createPhotoFace";
import { createPhotoHead } from "../internal/test/createPhotoHead";
import { requireRecoveryValue } from "../internal/test/requireRecoveryValue";
import { fit, type IEdges, type IPhotoFace, type IPhotoFacePoint, type IPhotoRecovery } from "./index";

type Torso = readonly [chest: number, chestDepth: number, waist: number, waistDepth: number, hip: number, buttockDepth: number];
type Chords = readonly [cheek: number, jaw: number, mouth: number];

/** Derive the live default male torso at 1750 mm stature from the compiler SDK. */
function defaultTorso(): Torso {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const subject = { target: "human", id: "baseline" } as const;
    const added = compiler.add({
      type: "human",
      id: subject.id,
      parameters: { body: { anatomy: { sex: "male", stature: 1750 } } },
      prior: { type: "mass", massKg: 78, ageYears: 30 },
    });
    if (!added.success) assert.fail(JSON.stringify(added.errors));
    const survey = compiler.model.product(subject, { type: "anthropometry" });
    if (!survey.success) assert.fail(JSON.stringify(survey.errors));
    const keys = [
      "chestBreadth",
      "chestDepth",
      "waistBreadth",
      "waistDepth",
      "hipBreadth",
      "buttockDepth",
    ] as const;
    return keys.map((key): number => {
      const entry = survey.value[key];
      if (entry.type === "missing") assert.fail(`Missing baseline ${key}`);
      return entry.value;
    }) as unknown as Torso;
  } finally {
    compiler.close();
  }
}

const DEFAULT_TORSO: Torso = defaultTorso();

function chords(head: IAutoMovieHumanHeadIdentity): Chords {
  return [head.faceWidth, head.mandibularWidth, head.face.mouth.width];
}

// Only the transverse dimensions vary. Keep the fixture's vertical and
// depth coordinates fixed across subjects and use a different camera at test.
function portrait([cheek, jaw, mouth]: Chords, yaw: number, pixelsPerCentimetre: number): IPhotoFace {
  return createPhotoFace({
    yaw, pixelsPerCentimetre, origin: { x: 500, y: 115 },
    sites: {
      234: [-cheek / 20, 0.7, -2.4], 454: [cheek / 20, 0.7, -2.4],
      172: [-jaw / 20, -6.2, -0.6], 397: [jaw / 20, -6.2, -0.6],
      61: [-mouth / 20, -4.3, 4.3], 291: [mouth / 20, -4.3, 4.3],
    },
  });
}

function recover(body: Torso, face: Chords): IPhotoRecovery {
  // A half-pixel uncertainty at each marked edge in a 2 mm/px front
  // view and a 2.5 mm/px side view. The face crop keeps subpixel sites.
  function span(width: number, mmPerPixel: number, row: number): IEdges {
    const radius: number = Math.round(width / (2 * mmPerPixel));
    return { left: 500 - radius, right: 500 + radius, y: 50 + row / mmPerPixel };
  }
  const front: IPhotoFace = portrait(face, 4, 5);
  return requireRecoveryValue(fit({
    stature: 1750,
    baseline: { sex: "male", head: createPhotoHead() },
    portrait: { index: 0, region: front.region },
    views: [
      {
        type: "front", face: front,
        marks: {
          levels: { stature: 50, floor: 925 },
          spans: {
            chestBreadth: span(body[0], 2, 500),
            waistBreadth: span(body[2], 2, 700),
            hipBreadth: span(body[4], 2, 900),
          },
        },
      },
      {
        type: "side", face: null,
        marks: {
          levels: { stature: 50, floor: 750 },
          spans: {
            chestDepth: span(body[1], 2.5, 500),
            waistDepth: span(body[3], 2.5, 700),
            buttockDepth: span(body[5], 2.5, 900),
          },
        },
      },
    ],
  }));
}

// A synthetic torso loft with centered elliptical sections at one row per
// millimetre. Project its perimeter samples to form the held-out mask.
// Score predictions by the analytic support of an ellipse along the camera
// horizontal. Both masks share the known vertical range and centreline.
function prepareOverlap(truth: Torso, yaw: number): (proposal: Torso) => number {
  const angle: number = yaw * Math.PI / 180;
  const x: number = Math.cos(angle);
  const z: number = Math.sin(angle);
  const perimeter: [number, number][] = Array.from({ length: 360 }, (_, degree: number): [number, number] => {
    const phase: number = degree * Math.PI / 180;
    return [x * Math.cos(phase), z * Math.sin(phase)];
  });
  function radius(body: Torso, row: number, axis: number): number {
    const station: number = row < 200 ? 0 : 2;
    const t: number = (row % 200 + 0.5) / 200;
    const i: number = station + axis;
    return ((1 - t) * body[i]! + t * body[i + 2]!) / 2;
  }
  const mask: number[] = Array.from({ length: 400 }, (_, row: number): number => {
    const a: number = radius(truth, row, 0);
    const b: number = radius(truth, row, 1);
    let right: number = 0;
    for (const [u, v] of perimeter) right = Math.max(right, a * u + b * v);
    return Math.round(right);
  });
  return (proposal: Torso): number => {
    let intersection: number = 0;
    let union: number = 0;
    for (const [row, expected] of mask.entries()) {
      const predicted: number = Math.round(Math.hypot(
        x * radius(proposal, row, 0), z * radius(proposal, row, 1),
      ));
      intersection += Math.min(expected, predicted);
      union += Math.max(expected, predicted);
    }
    return intersection / union;
  };
}

interface IScore {
  mae: number;
  rms: number;
  iou: number;
}

interface ISubject {
  body: Torso;
  face: Chords;
  yaw: number;
}

const subjects: ISubject[] = [
  { body: [353, 269, 317, 238, 363, 267], face: [153, 119, 53], yaw: 35 },
  { body: [295, 217, 263, 187, 326, 219], face: [128, 99, 39], yaw: -48 },
];

for (const { body, face, yaw } of subjects)
  test(`front and side marks improve the held-out ${yaw} degree projection over defaults`, (): void => {
    const { parameters } = recover(body, face);
    const anatomy: IAutoMovieHumanBodyAnatomy = parameters.body.anatomy;
    const fitted: Torso = [
      anatomy.chestBreadth!, anatomy.chestDepth!, anatomy.waistBreadth!,
      anatomy.waistDepth!, anatomy.hipBreadth!, anatomy.buttockDepth!,
    ];
    const held: IPhotoFace = portrait(face, yaw, 10);
    const overlap: (proposal: Torso) => number = prepareOverlap(body, yaw);
    const truth: number[] = [...body, ...face];
    function score(torso: Torso, head: IAutoMovieHumanHeadIdentity): IScore {
      const widths: Chords = chords(head);
      const predicted: number[] = [...torso, ...widths];
      const mae: number = predicted.reduce(
        (sum: number, value: number, i: number): number => sum + Math.abs(value - truth[i]!), 0,
      ) / truth.length;
      const projected: IPhotoFace = portrait(widths, yaw, 10);
      const landmarks: number[] = [234, 454, 172, 397, 61, 291];
      const error: number = landmarks.reduce((sum: number, id: number): number => {
        const p: IPhotoFacePoint = projected.points[id]!;
        const q: IPhotoFacePoint = held.points[id]!;
        return sum + (p.x - q.x) ** 2 + (p.y - q.y) ** 2;
      }, 0);
      return { mae, rms: Math.sqrt(error / landmarks.length), iou: overlap(torso) };
    }
    const baseline: IScore = score(DEFAULT_TORSO, createPhotoHead());
    const result: IScore = score(fitted, parameters.head);
    console.info({ yaw, baseline, result });
    // Edge rounding contributes at most one pixel per span. The subpixel
    // mirrored chords have only floating-point reprojection error.
    assert.ok(result.mae <= (3 * 2 + 3 * 2.5) / 9 + 1e-9 && result.mae < baseline.mae);
    assert.ok(result.rms < 1e-9 && result.rms < baseline.rms);
    assert.ok(result.iou > baseline.iou);
  });
