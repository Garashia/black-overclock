# BLACK//OVERCLOCK — Signal Engine 2

Seeded original Black MIDI rhythm game. No character panel, existing songs, or external synthesizer dependencies. Selected freely licensed note samples are bundled.

- 80–500 BPM, 1–64 beats per bar, denominators 4 or 8, five note-density levels, three difficulty levels.
- Industrial FM, gabber, speedcore, breakcore and hybrid arrangements. Repeating rhythmic cells with mutations at phrase boundaries, accents, contrasting sections, and fills.
- Mutant FM: phrase-dependent phase modulation patches, resonant subtractive synth, detuned saw stacks and metallic feedback synthesis. Each can also be selected independently. Drive adjusts modulation depth, saturation and resonance.
- Stereo synthesis, 44.1 kHz; drum saturation, dynamic kick ducking, stereo panning, cross-channel echo and peak control. Original generated audio.
- Live spectrum analyzer, listen-only mode, MIDI export and rendered stereo WAV export (available after synthesis).
- D/F/J/K or touch pads. Space/Escape pauses. Target length rounds to a complete bar.
- MIDI stores notes, tempo and time signature; it does not encode the original DSP timbre. WAV preserves the rendered audio.

## Background reading

- Yuzo Koshiro interview on automated composition, [Red Bull Music Academy](https://daily.redbullmusicacademy.com/2014/09/yuzo-koshiro-interview/) and [Sega-16](https://www.sega-16.com/2008/02/interview-yuzo-koshiro/).
- [FM synthesis, Carnegie Mellon](https://www.cs.cmu.edu/~music/icm-online/readings/fm-synthesis/index.html).
- [Acid synthesis and filter envelopes, Roland](https://articles.roland.com/beyond-acid-pushing-the-tb-303-into-new-sonic-territory/).
- [Hardstyle kick distortion and EQ, Native Instruments](https://www.native-instruments.com/blogs/blog/hardstyle-music).

Open index.html in a modern browser with Web Audio API. Select PLAY or LISTEN.

## Celtic Folk mode
- Original Irish-session-inspired melodic material: AABB sections, modal stepwise motifs, fiddle and tenor-banjo-like voices, tin-whistle ornaments, open-fifth drones and bodhrán-like percussion. Dense diatonic octave cascades become a Black MIDI variation; no tunes or recordings are copied.
- Selecting CELTIC FOLK presets 160 quarter-note BPM, 6/8, FOLK SESSION synthesis. Select 4/4 for a reel-like alternative, or 9/8 for a slip-jig-like pattern. Both 1–64 numerator and /4 or /8 denominator are supported for all genres.
- [Irish traditional music – Indiana University Archives of Traditional Music](https://guides.libraries.indiana.edu/c.php?g=1307364&p=9645126).
- [Barney McKenna – Dictionary of Irish Biography](https://www.dib.ie/biography/mckenna-barney-bernard-noel-banjo-barney-a10003).
- [Irish Traditional Music Archive – Tin-whistle players](https://www.itma.ie/playlists/tin-whistle/).

## Sample-backed folk / Heavy Gabber update
- CELTIC FOLK uses local FluidR3_GM fiddle, banjo, whistle and steel-guitar note samples. AABB phrases with repeated melodic cells, cadences and less masking by Black MIDI layers in the early sections. The sample source and modifications are documented in [SOUND-LICENSE.md](SOUND-LICENSE.md).
- HEAVY GABBER is an original hybrid preset: four-on-the-floor distorted low kick, downtuned guitar-sample power chords and palm-muted-style riffs, fuzz, and breakdown/fill sections. HEAVY TUNE adjusts pitch in semitones (−12 to 0).
- Both genres decode the bundled CC BY samples before playback and render the same sample-backed audio to WAV. Synthesized bodhrán-like percussion, drones and Black MIDI remain part of the mix. No track recordings are included.

## 制作について / AI-generated project

本プロジェクトは、Garashia の指示に基づき、ChatGPT（OpenAI）が生成・実装しました。

This project was generated and developed by ChatGPT (OpenAI) following Garashia's directions.
