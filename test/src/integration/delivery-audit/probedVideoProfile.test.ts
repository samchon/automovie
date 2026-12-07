import {
  AutoMovieRenderDelivery,
  AutoMovieRenderMp4SrgbColour,
} from "@automovie/render";
import { AutoMovieCliDelivery } from "automovie";
import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import { writeDeliveryMp4Header } from "../../support/cli/writeDeliveryMp4Header";

/*
 * The CLI probe reads an MP4 file's boxes and Render's delivery profile judges
 * them. Only a real file, probed by the CLI and judged by Render, shows that
 * each nonconforming header is refused at its own field.
 */
void describe("probed video profile", () => {
  void test("passes a conforming file and refuses each changed header at its field", async () => {
    const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-probe-profile-"));
    try {
      // 241 frames at 24 fps, full-range sRGB.
      const video = {
        timescale: 24,
        frames: 241,
        delta: 1,
        movieDuration: 241,
        width: 64,
        height: 48,
        colour: { primaries: 1, transfer: 13, matrix: 1, fullRange: true },
      };
      const profile = AutoMovieRenderDelivery.resolveVideoProfile({
        width: 64,
        height: 48,
        frameRate: { numerator: 24, denominator: 1 },
      });
      async function refusal(header: typeof video & Record<string, unknown>): Promise<string> {
        const file: string = path.join(root, "probe.mp4");
        await fs.writeFile(file, writeDeliveryMp4Header({ movieTimescale: 24, video: header }));
        const actual = (await AutoMovieCliDelivery.readProbe(file, AutoMovieRenderMp4SrgbColour)).video;
        try {
          AutoMovieRenderDelivery.assertVideoProfile({ expected: profile, actual });
          return "";
        } catch (error) {
          return error instanceof Error ? error.message.split(":")[0]! : String(error);
        }
      }
      assert.deepEqual(
        [
          await refusal(video),
          await refusal({ ...video, colour: undefined as never }),
          await refusal({ ...video, matrix: [0, 65_536, 0, -65_536, 0, 0, 0, 0, 1_073_741_824] }),
          await refusal({ ...video, edit: { segment: 241, mediaTime: 1024 } }),
          await refusal({ ...video, aspect: [1, 1], offsets: Array.from({ length: 241 }, (): number => 1) }),
        ],
        [
          "",
          "unsupported-video-profile.color.container.kind",
          "unsupported-video-profile.trackMatrix",
          "unsupported-video-profile.presentation.edits",
          "unsupported-video-profile.samples.firstCts",
        ],
      );
    } finally {
      await fs.rm(root, { recursive: true });
    }
  });
});
