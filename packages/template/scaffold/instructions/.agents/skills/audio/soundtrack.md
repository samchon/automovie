# Commissioned soundtrack

Record a commissioned soundtrack's tracks and [loudness](film-sound.md#loudness) target in the [delivery profile](../production/project-context.md#the-delivery-profile). Follow [acquisition](acquisition.md) for material, [sound effects](sound-effects.md) for cue design and [listening](listening.md#listening-and-acceptance) for acceptance.

A direct 3D film's dialogue belongs to its soundtrack. Follow [direct film speech](../video/rendering/speech.md#faces-and-speech) to time the mouths.

Write a generated score's request under [music prompts](diffusion/prompts.md#music), then adopt its take under acquisition.

## Sound list

<!-- @reference `IAutoMovieFilmSound` and `IAutoMovieDeliveryContentAudit.IAllowance` in `@automovie/interface`. -->

For an internal mix, give the film its `IAutoMovieFilmSound` in `sound`. Each `lines` entry needs an adopted synthesis file and receipt under [take adoption](acquisition.md#take-adoption). Place accepted live recordings as supported audio cues. Bind synthesized lines to their speakers and set any score ducking.

For a separately finished mix, use `delivery.audio.path`. Choose one mix source. The render refuses both together. Check the played lines and cues against the screenplay.

Use seeded `roomTone` if the scene needs a room bed and has no ambience recording. Beds that meet on one frame crossfade.

For deliberate quiet that triggers the render's silence check, put a `silence` interval in `delivery.allowances`. Listen to the decoded mix to confirm the intended effect.

A line plays at its own length from its start frame, so leave room before the next line and the film's end.

Place adopted foley cues at the action's played events. To synthesize footsteps or contacts from material, size and speed, use a sound plan that binds those events. The film's `sound` list mixes its declared cues and does not synthesize events. Check the contacts during the passage's [listening](listening.md#listening-and-acceptance).

For a commissioned silent cut, omit `sound` and `delivery.audio.path`. Leave `delivery.audio.required` false. Verify the resulting streams against the profile.

## Loudness record

Record the delivery profile's [loudness](film-sound.md#loudness) targets in the delivery intent's `loudness` record. Give dialogue its separate target when the profile calls for one. For a supplied soundtrack, master it to the declared target before rendering.

For an internal `sound` mix without a declared target, the mixer applies EBU R 128 (−23 LUFS, 0.5 LU and −1 dBTP). The internal mixer levels synthesized lines to the dialogue target. It rejects a line that requires more than 12 dB of correction. Record such a line again nearer the target. `IAutoMovieLoudnessIntent` defines the targets. `IAutoMovieDeliveryContentAudit` names the loudness findings that block publication.
