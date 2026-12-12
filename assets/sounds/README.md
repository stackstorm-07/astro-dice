# Sound files

Put your own audio here using **exactly these file names** (MP3, ideally under 200 KB each).
A missing file is skipped silently, so the game works with any subset, or with none.

| File name          | When it plays                                         | Suggested length |
|--------------------|-------------------------------------------------------|------------------|
| `click.mp3`        | Ordinary button press, inspiration chip               | < 0.3 s |
| `start.mp3`        | "Play" on the start screen                            | 1–2 s |
| `detect.mp3`       | The question's context (domain › sub-domain) changes  | < 0.4 s, soft |
| `error.mp3`        | Question too short                                    | < 0.5 s |
| `dice-shake.mp3`   | Dice rattle in the hand before the throw              | ~0.6 s |
| `dice-roll.mp3`    | Dice tumbling across the cushion                      | ~2 s |
| `dice-hit.mp3`     | A die bounces off a screen edge or another die        | < 0.2 s |
| `dice-land.mp3`    | Each die comes to rest (plays 3 times)                | < 0.4 s |
| `reveal.mp3`       | The result panel opens                                | 1–2 s |
| `message.mp3`      | The central message starts typing                     | 1–3 s, chime |
| `close.mp3`        | The result panel is closed                            | < 0.5 s |
| `save.mp3`         | (reserved) reading saved                              | < 1 s |
| `reset.mp3`        | Restart game / clear history                          | < 1 s |
| `ambient-loop.mp3` | Background music, loops at 22 % volume                | 30–120 s, seamless |

To rename a file or add a sound, edit `SOUND_FILES` in `js/audio.js`.
Free sources: freesound.org, pixabay.com/sound-effects (check each licence).
