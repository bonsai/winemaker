Place short audio files (ogg/mp3) in this folder with the following filenames to match the SFX manager:

- click.mp3 (or .ogg)
- spawn.mp3
- evaporate.mp3
- photosynthesis.mp3
- fermentation.mp3
- pest_destroy.mp3
- swap.mp3

Prefer short, UI-friendly clips (50-500ms). If you want overlapping playbacks, keep files short and low-latency.

Example: copy your files here and ensure the build/static server will serve `./assets/sfx/<name>.mp3` at runtime.