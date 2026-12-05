import { TestValidator } from "@nestia/e2e";

import { countCameraOcclusionPixels } from "../../../../../packages/render/src/internal/camera-inspection/countCameraOcclusionPixels";

/**
 * The native pixel counter packs only the isolated mask needed by a later pass.
 *
 * Scenarios:
 *
 * 1. Three white pixels in a ten-pixel row have the same single-pass count
 *    and packed count. Their occupancy crosses a byte boundary.
 * 2. A composite checks membership in that isolated mask without retaining its
 *    own occupancy, and refuses a pixel outside it.
 * 3. Factor two counts multiple white samples in one delivered pixel once and
 *    still refuses an invalid sample after a white sample has established coverage.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes packing demand, composite membership and reduced-pixel admission.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the actual binary-mask counter with opaque RGBA buffers in all three pass modes.
 * @evidence contracts/development/testing.md#independent-expectations White pixels at indices 0, 7 and 8 set bits 0 and 7 of the first byte and bit 0 of the second byte. The factor-two sample coordinates place three white samples in exactly two delivered pixels.
 */
export function test_render_scene_count_camera_occlusion_pixels(): void {
  const row: Uint8Array = binaryPixels(10, [0, 7, 8]);
  const single: ReturnType<typeof countCameraOcclusionPixels> = countCameraOcclusionPixels(
    {
      bytes: row,
      sampleWidth: 10,
      sampleHeight: 1,
      factor: 1,
      pack: false,
    },
  );
  TestValidator.equals("single pass counts without packing", single, {
    count: 3,
    occupancy: undefined,
  });

  const isolated: ReturnType<typeof countCameraOcclusionPixels> = countCameraOcclusionPixels(
    {
      bytes: row,
      sampleWidth: 10,
      sampleHeight: 1,
      factor: 1,
      pack: true,
    },
  );
  TestValidator.equals("isolated pass count", isolated?.count, 3);
  TestValidator.equals(
    "isolated pass packs bits in raster order",
    Array.from(isolated?.occupancy ?? []),
    [129, 1],
  );

  for (const [label, white, expected] of [
    ["composite subset", [7, 8], { count: 2, occupancy: undefined }],
    ["composite outside isolated mask", [9], undefined],
  ] as const)
    TestValidator.equals(
      label,
      countCameraOcclusionPixels({
        bytes: binaryPixels(10, white),
        sampleWidth: 10,
        sampleHeight: 1,
        factor: 1,
        pack: false,
        isolated: isolated?.occupancy,
      }),
      expected,
    );

  const samples: Uint8Array = binaryPixels(8, [0, 4, 6]);
  const reduced: Parameters<typeof countCameraOcclusionPixels>[0] = {
    bytes: samples,
    sampleWidth: 4,
    sampleHeight: 2,
    factor: 2,
    pack: false,
  };
  TestValidator.equals(
    "factor two counts delivered pixels rather than native samples",
    countCameraOcclusionPixels(reduced),
    { count: 2, occupancy: undefined },
  );
  samples[7] = 254;
  TestValidator.equals(
    "a later non-opaque sample still invalidates a covered pixel",
    countCameraOcclusionPixels(reduced),
    undefined,
  );
}

function binaryPixels(count: number, white: readonly number[]): Uint8Array {
  const bytes: Uint8Array = new Uint8Array(count * 4);
  for (let pixel: number = 0; pixel < count; ++pixel)
    bytes[pixel * 4 + 3] = 255;
  for (const pixel of white) bytes.fill(255, pixel * 4, pixel * 4 + 3);
  return bytes;
}
