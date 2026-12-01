# Commissioned soundtrack

Record a commissioned soundtrack's tracks in the [delivery profile](../production/project-context.md#the-delivery-profile) with the [loudness](film-sound.md#loudness) target, acquire its material under [acquisition](acquisition.md) and build it under [sound effects](sound-effects.md). Have the user listen at every acceptance [listening](listening.md#user-listening) names.

A direct 3D film's dialogue belongs to its soundtrack, and [direct film](../video/direct-film.md#faces-and-speech) times the mouths to it.

Write a generated score's request under [music prompts](diffusion/prompts.md#music), then adopt its take under acquisition.

## Sound list

Declare a direct 3D film's adopted lines, cues, speaker-to-actor bindings and any score ducking as its production's `sound` member. That member is an `IAutoMovieFilmSound`, whose JSDoc defines each field. The render command mixes it into the soundtrack it encodes. Adopt each line's file and receipt under [take adoption](acquisition.md#take-adoption). Leave `delivery.audio.path` unset, because the render refuses a film that declares both. Check the sound list against the screenplay.

Give a dialogue scene without an ambience recording seeded `roomTone` beds. A bed at −50 dBFS or louder keeps the pauses between lines out of the delivery's silence check. Beds that meet on one frame crossfade.

A line plays at its own length from its start frame, so leave room before the next line and the film's end.

Each contact event and each footstep the performance records plays foley from the struck materials, their sizes and the impact speed. Give each prop and set model its `acoustic` class, each cast model its `footwear` class and each walkable surface its `acoustic` class. An omitted class sounds as `soft`. Have the user hear the contacts at the passage's [listening](listening.md#user-listening).

## Loudness record

Write the delivery profile's [loudness](film-sound.md#loudness) targets in the delivery intent's `loudness` record, with a separate dialogue target when dialogue sits at its own level. Without the record, the render applies EBU R 128: −23 LUFS, 0.5 LU and −1 dBTP. Check the record against the delivery profile.

The render levels each adopted line to the dialogue target and refuses a line that needs more than 12 dB either way. Regenerate such a line nearer the target. `IAutoMovieLoudnessIntent` sets how the render brings the mix to the targets, and `IAutoMovieDeliveryContentAudit` names the loudness findings that block publication.
