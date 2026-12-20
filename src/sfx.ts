/**
 * Tiny SFX manager. Drop short mp3/ogg files into `public/assets/sfx/`
 * (see assets/sfx/ADR.md for the expected filenames). Missing files fail
 * silently, so the game is fully playable without audio.
 */
const cache = new Map<string, HTMLAudioElement>()

export function play(name: string, volume = 0.5): void {
  try {
    const url = `${import.meta.env.BASE_URL}assets/sfx/${name}.mp3`
    let audio = cache.get(name)
    if (!audio) {
      audio = new Audio(url)
      audio.preload = 'auto'
      cache.set(name, audio)
    }
    audio.volume = volume
    audio.currentTime = 0
    void audio.play().catch(() => {
      /* audio not available — ignore */
    })
  } catch {
    /* ignore */
  }
}
