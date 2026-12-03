# Commissioned soundtrack

Record a commissioned soundtrack's tracks in the [delivery profile](../production/project-context.md#the-delivery-profile) with the [loudness](film-sound.md#loudness) target, acquire its material under [acquisition](acquisition.md) and build it under [sound effects](sound-effects.md). Follow [listening](listening.md#listening-and-acceptance) for acceptance.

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

Write the delivery profile's [loudness](film-sound.md#loudness) targets in the delivery intent's `loudness` record, with a separate dialogue target when dialogue sits at its own level. Without the record, the render applies EBU R 128: −23 LUFS, 0.5 LU and −1 dBTP. Check the record against the delivery profile.

The render levels each adopted line to the dialogue target and refuses a line that needs more than 12 dB either way. Regenerate such a line nearer the target. `IAutoMovieLoudnessIntent` sets how the render brings the mix to the targets, and `IAutoMovieDeliveryContentAudit` names the loudness findings that block publication.
