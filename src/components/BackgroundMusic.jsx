import { useCallback, useEffect, useRef, useState } from 'react';
import { Music, VolumeX } from 'lucide-react';

const AUDIO_SRC = '/meaningful_love.mp3';
// The intro of the track is skipped: start at 0:05.30 (5.3s) and loop 5.3s → end.
const START_TIME = 5.3;
const TARGET_VOLUME = 0.45;
const FADE_MS = 900;
const STORAGE_KEY = 'pp-music-muted';
const GESTURE_EVENTS = ['pointerdown', 'click', 'keydown', 'touchstart', 'touchend'];

function readMuted() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

// 5.3s offset, unless the loaded track is too short to have that much music left.
function startTimeFor(audio) {
  const { duration } = audio;
  return Number.isFinite(duration) && duration <= START_TIME + 0.5 ? 0 : START_TIME;
}

export default function BackgroundMusic({ active = true }) {
  const audioRef = useRef(null);
  const fadeRef = useRef(0);
  const enabledRef = useRef(false);
  const wantPlayRef = useRef(false);
  const [enabled, setEnabled] = useState(() => !readMuted());
  const [playing, setPlaying] = useState(false);

  const fadeTo = useCallback((target, ms) => {
    const audio = audioRef.current;
    if (!audio) return;
    window.cancelAnimationFrame(fadeRef.current);
    const from = audio.volume;
    const startedAt = performance.now();

    const tick = (now) => {
      const progress = Math.min(1, (now - startedAt) / ms);
      audio.volume = Math.min(1, Math.max(0, from + (target - from) * progress));
      if (progress < 1) fadeRef.current = window.requestAnimationFrame(tick);
    };

    fadeRef.current = window.requestAnimationFrame(tick);
  }, []);

  const startPlayback = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !enabledRef.current || !audio.paused) return;

    // Never start from 0:00 when the media is ready.
    if (audio.readyState >= 1 && audio.currentTime < START_TIME) {
      try {
        audio.currentTime = startTimeFor(audio);
      } catch {
        /* not seekable yet — loadedmetadata will place the playhead */
      }
    }

    audio.volume = 0;
    const attempt = audio.play();
    if (attempt && typeof attempt.then === 'function') {
      attempt
        .then(() => {
          if (enabledRef.current) fadeTo(TARGET_VOLUME, FADE_MS);
        })
        .catch(() => {
          /* Autoplay blocked — the gesture listener retries on first interaction. */
        });
    } else {
      fadeTo(TARGET_VOLUME, FADE_MS);
    }
  }, [fadeTo]);

  // Media events + fallbacks that stay attached for the lifetime of the page.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return undefined;

    const seekToStart = () => {
      try {
        audio.currentTime = startTimeFor(audio);
      } catch {
        /* ignore */
      }
    };

    const onLoadedMetadata = () => {
      if (audio.currentTime < START_TIME) seekToStart();
    };

    // Loop from 0:05.30 back to the end, never back to 0:00.
    const onEnded = () => {
      seekToStart();
      if (wantPlayRef.current && enabledRef.current) {
        audio.play().catch(() => {});
      }
    };

    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);

    const onGesture = (event) => {
      if (!wantPlayRef.current || !enabledRef.current) return;
      // The toggle handles its own clicks so enabling can start playback directly.
      if (event.target instanceof Element && event.target.closest('[data-music-toggle]')) return;
      if (audio.paused) startPlayback();
    };

    const onVisibility = () => {
      if (!wantPlayRef.current || !enabledRef.current) return;
      if (document.hidden) {
        audio.pause();
      } else if (audio.paused) {
        audio.play().catch(() => {});
      }
    };

    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    GESTURE_EVENTS.forEach((name) =>
      window.addEventListener(name, onGesture, { passive: true })
    );
    document.addEventListener('visibilitychange', onVisibility);

    if (audio.readyState >= 1) onLoadedMetadata();

    return () => {
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      GESTURE_EVENTS.forEach((name) => window.removeEventListener(name, onGesture));
      document.removeEventListener('visibilitychange', onVisibility);
      window.cancelAnimationFrame(fadeRef.current);
      audio.pause();
    };
  }, [startPlayback]);

  // Wait for the intro to finish (active), then start automatically; follow the
  // user's mute preference (enabled).
  useEffect(() => {
    const audio = audioRef.current;
    enabledRef.current = enabled;
    const shouldPlay = active && enabled;
    wantPlayRef.current = shouldPlay;

    if (!audio) return;
    if (!shouldPlay) {
      window.cancelAnimationFrame(fadeRef.current);
      audio.pause();
      return;
    }
    startPlayback();
  }, [active, enabled, startPlayback]);

  const toggle = () => {
    const audio = audioRef.current;
    const next = !enabled;
    enabledRef.current = next;
    setEnabled(next);

    try {
      window.localStorage.setItem(STORAGE_KEY, next ? '0' : '1');
    } catch {
      /* storage unavailable — the toggle still works for this session */
    }

    if (!next) {
      window.cancelAnimationFrame(fadeRef.current);
      audio?.pause();
    } else if (active) {
      wantPlayRef.current = true;
      // Called synchronously inside the click so mobile browsers allow playback.
      startPlayback();
    }
  };

  return (
    <>
      <audio ref={audioRef} src={AUDIO_SRC} preload="auto" aria-hidden="true" />
      <button
        type="button"
        data-music-toggle
        onClick={toggle}
        aria-pressed={enabled}
        aria-label={enabled ? 'Turn background music off' : 'Turn background music on'}
        title={enabled ? 'Music on — click to mute' : 'Music off — click to play'}
        className="fixed right-5 bottom-5 z-40 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-line bg-paper text-ink shadow-[0_12px_30px_-14px_rgba(23,20,17,0.5)] transition-colors duration-200 hover:border-ink hover:bg-ink hover:text-paper sm:right-6 sm:bottom-6"
      >
        {!enabled ? (
          <VolumeX size={18} aria-hidden="true" />
        ) : playing ? (
          <span className="music-eq" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        ) : (
          <Music size={18} aria-hidden="true" />
        )}
      </button>
    </>
  );
}
