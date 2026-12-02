# Audio prompts

Translate the commission or screenplay's sound cues into the chosen [endpoint's](models.md) speech, effects or music inputs. Use supported settings for output format, duration, language and speaker binding.

## Speech

### Spoken text

Give the exact lines in the requested language. Resolve ambiguous numbers, dates and abbreviations into their intended spoken reading. Keep the transcript of a reference recording separate from the new lines.

Use supported pronunciation dictionaries, aliases or phonemes for readings that matter. Check whether a language setting controls normalization, accent or both.

### Voice design

Describe the voice's lasting sound, such as regional pronunciation, pitch, resonance or texture. Keep the current scene's intonation and emphasis in its performance direction.

Keep each accepted voice description with its request. Use a reference when preserving an existing voice.

### Performance and dialogue

<!-- @reference [ElevenLabs speech prompting](https://elevenlabs.io/docs/overview/capabilities/text-to-speech/best-practices), [Gemini speech generation](https://aistudio.google.com/docs/speech-generation#prompting-guide), and the [Scenario audio skill](https://github.com/scenario-labs/skills/blob/0a105d211a153584e697583b1f33d3562bcd6ab9/skills/scenario-audio/SKILL.md#speech-and-dialogue) use different delivery and turn syntax. -->

Describe the line's intent in audible terms. Use the documented delivery field or inline notation. Place breaths, laughs and pauses at the words they modify. Plain transcript fields may read a stage direction or speaker name aloud.

Assign each speaker's voice or reference through the endpoint's roles. Generate an exchange together where it supports the required turn-taking. If timing or overlap is critical, place separate takes against the cut when the endpoint cannot deliver it.

For the line in this example, keep the words unchanged in the transcript. Send the direction through the endpoint's supported delivery input.

> Take the blue cup. Leave the rest.

> Speak quietly and pause briefly after "cup".

Set a duration control when available. Fit the measured take under [take adoption](../acquisition.md#take-adoption).

### First take

Try a complete representative line or exchange with the hardest reading or delivery. Compare voices on the same words when casting. [Listen](../listening.md#listening-and-acceptance) for those cues before batching.

Adopt the accepted take under [take adoption](../acquisition.md#take-adoption), with the request's text, controls and inputs in its record. An accepted designed voice can become the cloning reference for later lines. A seed alone cannot preserve identity.

## Effects and ambience

<!-- @reference [ElevenLabs sound effects](https://elevenlabs.io/docs/overview/capabilities/sound-effects) distinguishes generation controls from requested repetitions. [Stable Audio prompting](https://stability.ai/guides/stable-audio-3-prompt-guide) describes sources, triggers and acoustic perspective. -->

For an effect, describe a source, its action and the sound heard from the listener's position. Specify the attack, decay or material when they matter. For ambience, describe the steady bed and any permitted change in space or level.

> One porcelain cup touches a wooden counter. Close, dry tap with a short bright ring.

> Quiet pottery room from the doorway. Steady ventilation hum and distant rain against the windows. Keep the bed even.

Use the endpoint's duration, loop or picture input when supported. For exact repetitions or contact times, place separate effects in the cut when generation cannot supply the required timing. Check the onset, loop seam or change in perspective during [playback](../listening.md#listening-and-acceptance).

## Music

<!-- @reference The [ElevenLabs composition endpoint](https://elevenlabs.io/docs/api-reference/music/compose) separates prompt and section-plan modes. The [Scenario soundtrack case](https://github.com/scenario-labs/skills/blob/0a105d211a153584e697583b1f33d3562bcd6ab9/skills/scenario-kinetic-film/references/sound.md#1-music-at-the-films-tempo) measures the used passage before placing the edit. -->

Describe the score's role, instruments, pulse and arrangement. Use a documented section plan or tempo and duration fields when the cue needs them. Assign separate lyric text and vocal direction when the endpoint supplies those roles. Check intelligibility when the film requires sung words.

> Instrumental score beneath the kitchen dialogue. Sparse piano and bowed bass hold a slow pulse. The bass falls away after the reply. End on one soft piano note with room for its decay.

Measure the accepted passage before placing a musical hit against a cut. Keep the timing record under [take adoption](../acquisition.md#take-adoption). Use the surrounding passage as context for a supported extension or repair.
