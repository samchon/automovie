# Audio models

Choose an endpoint that takes the required input. That can be exact words, a voice reference, an existing performance, a picture or a score plan. Verify the chosen checkpoint and endpoint in their own documentation.

Choose against the requested language, reference material, performance and rights. Check the exact checkpoint's terms under [source choice](../acquisition.md#source-choice), because code and weights can have different licenses.

## Speech

### Voice cloning

[VoxCPM2](https://github.com/OpenBMB/VoxCPM) designs voices from text, clones from reference audio, or continues a reference with its transcript. It supports Korean among 30 languages, with Apache-2.0 code and weights. Earlier VoxCPM releases have different language coverage.

[Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) separates Base checkpoints for reference cloning, VoiceDesign for descriptions, and CustomVoice for provided speakers. Its ten languages include Korean. Its releases use Apache-2.0. Choose Base when cloning an arbitrary reference.

[CosyVoice3](https://github.com/QwenAudio/CosyVoice) offers cross-language reference cloning and performance instructions. The [Fun-CosyVoice3-0.5B-2512 checkpoint](https://huggingface.co/FunAudioLLM/Fun-CosyVoice3-0.5B-2512) supports Korean among nine languages under Apache-2.0. Its [examples](https://github.com/QwenAudio/CosyVoice/blob/main/example.py) distinguish instruction and reference modes.

[GPT-SoVITS](https://github.com/RVC-Boss/GPT-SoVITS) offers reference synthesis and few-shot voice adaptation, including Korean. Adaptation adds preparation of training recordings. The repository is MIT, so check pretrained components and recordings separately.

[Chatterbox](https://github.com/resemble-ai/chatterbox) provides multilingual reference cloning including Korean, while Turbo and Nano target English with smaller models. Its repository declares the research retired and unmaintained since August 2026 while keeping MIT code. Weigh maintenance before adopting it.

[XTTS-v2](https://huggingface.co/coqui/XTTS-v2) clones from one or several references across 17 languages including Korean. Its weights use the Coqui Public Model License, which the maintained [TTS code fork](https://github.com/idiap/coqui-ai-TTS) does not relicense.

### Voice design and dialogue

[MOSS-TTS](https://github.com/OpenMOSS/MOSS-TTS) has separate long-speech, dialogue, voice-design, realtime and effects models. Choose the model built for the task. Its [v1.5 speech checkpoint](https://huggingface.co/OpenMOSS-Team/MOSS-TTS-v1.5) supports reference cloning and duration control across 31 languages including Korean under Apache-2.0.

[MOSS-TTSD](https://github.com/OpenMOSS/MOSS-TTSD) uses speaker-bound references and transcript prefixes for continued dialogue. Its speaker and language support belong to that release, separately from the single-speaker model.

[Fish Drama 3](https://huggingface.co/fishaudio/drama-3) generates multiple characters and long content with reference voices and local revisions. Its [direction guide](https://docs.fish.audio/features/text-to-speech/drama-3) distinguishes line delivery, momentary sounds and word-scoped changes. [S2-Pro](https://github.com/fishaudio/fish-speech) is a smaller previous generation.

Drama 3's license file uses Fish Audio Community terms while model metadata still labels research terms. Inspect the downloaded revision. S2-Pro retains research terms.

[Higgs TTS 3](https://huggingface.co/bosonai/higgs-tts-3-4b) offers conversational reference cloning and inline performance controls, including Korean. Its custom license has a creator-use grant with attribution conditions, separate from hosted or product use. The older Higgs repository is not its runtime.

### Emotion and continuation

[IndexTTS-2.5](https://github.com/index-tts/index-tts) separates speaker and emotion references, with speed and pronunciation controls. It lists Chinese, English, Japanese, Spanish and Arabic, not Korean. Read its Bilibili Model Use License and check which duration controls the chosen release implements.

[F5-TTS](https://github.com/SWivid/F5-TTS) uses flow matching for reference-and-transcript continuation. Its [inference guide](https://github.com/SWivid/F5-TTS/blob/main/src/f5_tts/infer/README.md) covers reference trimming, punctuation and number readings. Code is MIT, while official [weights](https://huggingface.co/SWivid/F5-TTS) use CC-BY-NC-4.0. Verify community checkpoints separately.

### Converting a performance

[OpenVoice V2](https://github.com/myshell-ai/OpenVoice) separates base speech synthesis from tone-color conversion, supporting six languages including Korean under MIT. Use it for performance conversion. Reference-conditioned TTS can choose new timing.

### Other roles

[VibeVoice](https://github.com/microsoft/VibeVoice) separates ASR and realtime synthesis from its original TTS release, whose code Microsoft removed. An available recognizer or experimental speaker does not establish arbitrary-reference cloning.

[ElevenLabs](https://elevenlabs.io/docs/overview/capabilities/text-to-speech/best-practices) uses bracket delivery tags for Eleven v3 and v4. Check pronunciation and pause capabilities by version. [Voice design](https://elevenlabs.io/docs/eleven-creative/voices/voice-design) separates voice traits from preview text. [Voice changer](https://elevenlabs.io/docs/overview/capabilities/voice-changer) converts an existing performance.

[Gemini 3.8 TTS](https://aistudio.google.com/docs/speech-generation#migration) uses structured speaker turns and a style field for sustained delivery. Its inline vocal events use angle brackets. Earlier Gemini TTS examples may place delivery inside the prompt.

## Effects and ambience

[ElevenLabs Sound Effects](https://elevenlabs.io/docs/api-reference/text-to-sound-effects/convert) exposes duration, looping and prompt influence separately from the description. Verify requested repetitions in the returned audio.

[Stable Audio 3](https://github.com/Stability-AI/stable-audio-3) generates effects and instrumental music under Stability's Community License. Its [prompt guide](https://stability.ai/guides/stable-audio-3-prompt-guide) covers sources, acoustic character, stems, audio variations and continuation.

[MOSS-SoundEffect](https://github.com/OpenMOSS/MOSS-TTS) is another purpose-built effects model.

[MMAudio](https://github.com/hkchengrex/MMAudio) conditions sound on a video clip, optionally with text. Code is MIT and checkpoints CC-BY-NC-4.0.

## Music

[ElevenLabs Music](https://elevenlabs.io/docs/api-reference/music/compose) accepts a single prompt or a structured composition plan. Controls for instrumental output and section durations depend on the request mode and model version.

[Lyria](https://aistudio.google.com/docs/music-generation) accepts text or an image for music. The clip and full-song endpoints have different duration behavior.
