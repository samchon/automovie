# Audio acquisition

Adopt and clear audio sourced apart from the video model, including voice previews, dialogue, beds, scores and commissioned soundtracks.

Before wiring audio, check the installed format and mixing contracts and the delivery host's supported path. Follow [source layout](../development/source-layout.md) for setup and secrets.

## Source choice

Start with the user's recordings or provider. [Research](../story/planning/research.md) reference sounds as needed. Compare libraries, hosted and local generation by language, performance, privacy, cost and time. Reuse connectors and CLI tools.

Check [all rights layers](../production/media-records.md#records) for the intended use. For recorded music in the film, clear composition synchronization and recording master use. Check raw-file distribution when the files will be shared.

Clone or design a voice after a real person only with that person's recorded consent. Use the provider's own voice verification where it has one.

## Voice preview

Make a voice preview only when requested. Select a recording or generate a take under [source choice](#source-choice). Include effects only when requested.

Play the preview alongside the motion hint if available. Record the accepted voice and performance choices.

## Take adoption

Keep accepted bytes and their record under [media records](../production/media-records.md#records). Treat a regeneration as a new take for [listening](listening.md#listening-and-acceptance).

Store each generated line in a direct 3D film's sound list as a mono 32-bit float WAVE file at the model's own rate. Put a version 7 `IAutoMovieProductionTtsReceipt` beside it, whose JSDoc defines its fields. Generate the file once and keep the bytes, because the receipt pins its samples and the render resamples the line itself. Record a line again rather than editing its file or receipt.

Convert a take for any other output to a format the installed packages admit, at the sample rate that output requires, keeping the original.

Measure durations and trims from the accepted bytes, and place dialogue, captions, cuts and cues against them. When a line does not fit, edit the take, script or shot deliberately and [listen](listening.md#listening-and-acceptance) to the result.

Keep the accepted passage's tempo map when music drives screenplay events or cut timing.
