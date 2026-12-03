# Film sound

Finish the film's sound across takes. Source any additional beds, effects and score through [acquisition](acquisition.md).

## Sound across cuts

<!-- @reference [Vimeo's guide to film cuts](https://vimeo.com/blog/post/guide-to-film-cuts) on J-cuts and L-cuts. -->

When sound drives a reveal or response, track when the character hears it, when the audience hears it and when its source appears. Check that order in the delivered cut with picture and sound together.

## Separation

<!-- @reference [Sound Demixing Challenge 2023](https://arxiv.org/html/2308.06981v4) evaluates film stems. [AudioShake](https://www.audioshake.ai/products/dialogue-music-effects-separation) is a commercial implementation. -->

When a mixed take needs a line or bed replaced, isolate the affected material and remix it. Choose a separator by the following criteria.

- separates dialogue, music and effects stems
  - A voice-only tool discards the bed.
- proven on real film mixes, where effects are the hardest stem
  - Synthetic mixes alone are insufficient.
- returns stems that sum back to the original mix at its level;
- is licensed for commercial use in its weights, not only its code;
- supports the film's sample rate and channels.

Test it on the affected take. [Listen](listening.md#listening-and-acceptance) for lost expression, residual sound and damage to the bed in the repaired mix.

## Ambience and score

For a continuous space, carry its ambience across cuts. Keep usable take audio and replace or bridge a discontinuity only where the edit calls for it. When adding a score, keep it on its own track.

## Loudness

Record the release's integrated loudness target and tolerance, measurement scope and true-peak limit in the [delivery profile](../production/project-context.md#the-delivery-profile). Ask the user which release specification applies, such as [EBU R 128](https://tech.ebu.ch/publications/r128).

A direct 3D film sets these targets in its render loudness record.

Measure loudness and true peak on the decoded mix. [Listen](listening.md#listening-and-acceptance) for the intelligibility and masking the beat requires. Measure by [ITU-R BS.1770](https://www.itu.int/rec/R-REC-BS.1770), with dialogue gating where the target asks for it.

When editing sound separately or delivering stems, keep dialogue, music and effects on separate tracks. Separate a generated mix when those tracks are needed.
