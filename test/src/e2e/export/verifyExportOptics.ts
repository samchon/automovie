import assert from "node:assert/strict";

import type { IExportOptics } from "./IExportOptics";

/** Checked in this order, so a misbound sun stream fails before the point light. */
const CHANNELS = [
  "fov",
  "spot energy",
  "spot color",
  "spot angle",
  "spot blend",
  "spot range",
  "sun",
  "bulb energy",
  "bulb range",
] as const;

type Channel = typeof CHANNELS[number];

/** The Object Model reading and, for a disclosed recipient defect, the reading it produces instead. */
interface IExpectation {
  spec: number[] | null;
  defect?: number[] | null;
}

const f: (x: number) => number = Math.fround;

/**
 * Compare importer readings of createExportOptics with the glTF Object
 * Model. Each channel must apply the recipient's own static conversion to
 * the linearly interpolated pointer value. A disclosed channel must instead
 * reproduce its documented recipient defect and differ from the Object
 * Model at some sampled instant, so a recipient repair fails this check
 * until the disclosure is updated. Godot reports the static import first.
 *
 * @returns The largest deviation from the Object Model of each disclosed
 *   channel, or null where the recipient drops the channel.
 */
export function verifyExportOptics(
  reader: "Blender" | "Godot",
  readings: readonly IExportOptics[],
  seconds: readonly number[],
): Record<string, number | null> {
  const godot: boolean = reader === "Godot";
  assert.equal(
    readings.length,
    seconds.length + (godot ? 1 : 0),
    reader + " readings",
  );
  const rest: IExportOptics | undefined = godot ? readings[0] : undefined;
  if (rest) verifyGodotRest(rest);
  const expect: (t: number) => Record<Channel, IExpectation> = rest
    ? (t: number): Record<Channel, IExpectation> =>
        expectGodot(t, rest.spot.angle)
    : expectBlender;
  // Each disclosed channel maps to its largest deviation, null when dropped.
  const losses: Map<Channel, number | null> = new Map();
  const disclosed: Channel[] = CHANNELS.filter(
    (channel: Channel): boolean => expect(0)[channel].defect !== undefined,
  );
  for (const [index, t] of seconds.entries()) {
    const reading: IExportOptics = readings[index + (godot ? 1 : 0)]!;
    const table: Record<Channel, IExpectation> = expect(t);
    for (const channel of CHANNELS) {
      const { spec, defect }: IExpectation = table[channel];
      const actual: number[] | null = read(reading, channel);
      const details: string = JSON.stringify({ actual, spec, defect });
      if (defect === undefined) {
        assert.ok(
          near(actual, spec),
          `${reader} ${channel} at ${t} s: ${details}`,
        );
        continue;
      }
      assert.ok(
        near(actual, defect),
        `${reader} ${channel} defect at ${t} s: ${details}`,
      );
      if (near(actual, spec)) continue;
      const deviation: number | null = actual && spec
        ? Math.max(
            ...actual.map((value: number, k: number): number => Math.abs(value - spec[k]!)),
          )
        : null;
      const previous: number | null | undefined = losses.get(channel);
      losses.set(
        channel,
        deviation === null || previous === null
          ? null
          : Math.max(previous ?? 0, deviation),
      );
    }
  }
  for (const channel of disclosed)
    assert.ok(losses.has(channel), `${reader} ${channel} now follows the Object Model`);
  return Object.fromEntries([...losses].map((
    [channel, loss]: [Channel, number | null],
  ): [string, number | null] =>
    [`${reader} ${channel}`, loss]));
}

/** Blender 5.2.6 io_scene_gltf2 PBR_WATTS_TO_LUMENS. */
const LUMENS_PER_WATT: number = 683;

/** Writer keys at 0 and 1 s in binary32, interpolated linearly as glTF LINEAR requires. */
function source(t: number): Record<"yfov" | "lamp" | "outer" | "inner" | "range" | "sun" | "bulb" | "reach", number>
  & { color: number[] } {
  return {
    yfov: lerp(f(Math.PI / 2), f(Math.PI / 2 - Math.PI / 6), t),
    lamp: lerp(4, 8, t),
    color: [1, t, 0.5],
    // Exchange derives the inner angle from the 0.25 penumbra before narrowing.
    outer: lerp(f(0.4), f(0.8), t),
    inner: lerp(f(0.4 * 0.75), f(0.8 * 0.75), t),
    range: lerp(2, 8, t),
    sun: lerp(10, 2, t),
    bulb: lerp(30, 60, t),
    reach: lerp(1, 3, t),
  };
}

/**
 * Blender 5.2.6 imports yfov as angle_y, punctual intensity at 683 lm/W
 * with 4π sr for spot and point lights, spot_size as twice the outer angle
 * and spot_blend as 1 − inner/outer. It imports no range, even statically.
 */
function expectBlender(t: number): Record<Channel, IExpectation> {
  const s: ReturnType<typeof source> = source(t);
  const start: number = source(0).yfov;
  const end: number = source(1).yfov;
  return {
    // animation_pointer.py keys `lens` = (sensor / 2) / tan(yfov / 2) and
    // interpolates it linearly, so only interior instants leave the arc.
    fov: { spec: [s.yfov], defect: [2 * Math.atan(1 / lerp(1 / Math.tan(start / 2), 1 / Math.tan(end / 2), t))] },
    // Its pointer path compares the lowercase glTF type with "SPOT" and
    // "POINT", so animated spot and point lights take the directional rule.
    "spot energy": { spec: [s.lamp * 4 * Math.PI / LUMENS_PER_WATT], defect: [s.lamp / LUMENS_PER_WATT] },
    "spot color": { spec: s.color },
    // blender_gltf.py dispatches only "spot.outerConeAngle", never the
    // standard /spot/outerConeAngle, so the static 30° cone stays.
    "spot angle": { spec: [2 * s.outer], defect: [2 * 30 * Math.PI / 180] },
    "spot blend": { spec: [1 - s.inner / s.outer] },
    "spot range": { spec: [s.range], defect: null },
    sun: { spec: [s.sun / LUMENS_PER_WATT] },
    "bulb energy": { spec: [s.bulb * 4 * Math.PI / LUMENS_PER_WATT], defect: [s.bulb / LUMENS_PER_WATT] },
    "bulb range": { spec: [s.reach], defect: null },
  };
}

/**
 * Godot 4.8 GLTFLight::to_node and GLTFCamera::to_node convert radians to
 * degrees, linear to sRGB colour and the cone ratio to angle attenuation.
 */
function expectGodot(t: number, angle: number): Record<Channel, IExpectation> {
  const s: ReturnType<typeof source> = source(t);
  // The innerConeAngle expression reads the node's spot_angle while the
  // animation is imported, which is the static outer angle.
  const outer: number = angle * Math.PI / 180;
  return {
    fov: { spec: [s.yfov * 180 / Math.PI] },
    "spot energy": { spec: [s.lamp] },
    // import_object_model_property animates light_color without the
    // linear_to_srgb conversion of the static import.
    "spot color": { spec: s.color.map(srgb), defect: s.color },
    // It animates the degree property spot_angle with raw radians.
    "spot angle": { spec: [s.outer * 180 / Math.PI], defect: [s.outer] },
    "spot blend": {
      spec: [attenuate(s.inner / s.outer)],
      defect: [lerp(attenuate(f(0.4 * 0.75) / outer), attenuate(f(0.8 * 0.75) / outer), t)],
    },
    "spot range": { spec: [s.range] },
    sun: { spec: [s.sun] },
    "bulb energy": { spec: [s.bulb] },
    "bulb range": { spec: [s.reach] },
  };
}

/** Reproduce the binary32 static import of the 30° spot with a 0.25 penumbra and the 90° camera. */
function verifyGodotRest(rest: IExportOptics): void {
  const degrees: (radians: number) => number = (radians: number): number => f(
    f(radians) * f(180 / Math.PI),
  );
  const outer: number = f(30 * Math.PI / 180);
  const inner: number = f(30 * Math.PI / 180 * 0.75);
  const ratio: number = f(inner / outer);
  const blend: number = f(1 / f(f(f(0.2) / f(1 - ratio)) - f(0.1)));
  const expected: IExportOptics = {
    fov: degrees(Math.PI / 2),
    spot: {
      energy: 4,
      color: [1, 0, 0.5].map(srgb),
      angle: degrees(30 * Math.PI / 180),
      blend,
      range: 3,
    },
    sun: 10,
    bulb: { energy: 30, range: 4 },
  };
  for (const channel of CHANNELS)
    assert.ok(near(read(rest, channel), read(expected, channel)),
      `Godot static ${channel}: ${JSON.stringify({ actual: read(rest, channel), expected: read(expected, channel) })}`);
}

function read(reading: IExportOptics, channel: Channel): number[] | null {
  switch (channel) {
    case "fov":
      return [reading.fov];
    case "spot energy":
      return [reading.spot.energy];
    case "spot color":
      return reading.spot.color;
    case "spot angle":
      return [reading.spot.angle];
    case "spot blend":
      return [reading.spot.blend];
    case "spot range":
      return reading.spot.range === null ? null : [reading.spot.range];
    case "sun":
      return [reading.sun];
    case "bulb energy":
      return [reading.bulb.energy];
    case "bulb range":
      return reading.bulb.range === null ? null : [reading.bulb.range];
  }
}

/** Eight binary32 steps of the expected magnitude cover each importer's single-precision storage. */
function near(actual: number[] | null, expected: number[] | null): boolean {
  if (actual === null || expected === null) return actual === expected;
  return actual.length === expected.length && actual.every((
    value: number,
    k: number,
  ): boolean =>
    Math.abs(value - expected[k]!) <= 8 * 2 ** -23 * Math.max(Math.abs(expected[k]!), 2 ** -10));
}

/** Godot 4.8 Color::linear_to_srgb. */
function srgb(linear: number): number {
  return linear < 0.0031308
    ? 12.92 * linear
    : 1.055 * Math.pow(linear, 1 / 2.4) - 0.055;
}

/** Godot 4.8 GLTFLight::to_node maps the inner/outer ratio to spot_angle_attenuation. */
function attenuate(ratio: number): number {
  return 1 / (0.2 / (1 - ratio) - 0.1);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
