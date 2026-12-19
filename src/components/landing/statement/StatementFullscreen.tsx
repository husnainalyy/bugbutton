"use client";

import gsap from "gsap";
import { createPortal } from "react-dom";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { useLenis } from "@/components/providers/SmoothScroll";
import { softOut } from "@/lib/ease";

/* Fullscreen player for the statement video. It opens from the slot's rect and
   collapses back to it. Timings and layers follow nk's DISPLAY_TEXT_VIDEO_FULLSCREEN
   config: expand 0.7s, backdrop 0.4s, media z 10002, chrome z 10003. The chrome
   (close, play, progress, volume, exit) fades out after 1s without pointer input. */
export const FULLSCREEN_VIDEO_SRC = "/videos/bugbutton-film.mp4";

const EXPAND_DURATION = 0.7;
const BACKDROP_DURATION = 0.4;
const CHROME_FADE = "transition-opacity duration-[0.42s] ease-[var(--ease-soft)] motion-reduce:transition-none";
const CHROME_IDLE_MS = 1000;
/* A finger does not hover, so the controls stay long enough to aim at. */
const CHROME_IDLE_TOUCH_MS = 3500;
const SEEK_STEP_SECONDS = 5;
const VOLUME_STEP = 0.05;
const MEDIA_RADIUS = "5px";

const clamp01 = (value: number) => (Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0);

function formatTime(seconds: number) {
  const total = Math.floor(Number.isFinite(seconds) ? Math.max(0, seconds) : 0);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

function reduceMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

type SliderProps = {
  value: number;
  onChange: (value: number) => void;
  label: string;
  keyStep: number;
  vertical?: boolean;
  valueText?: string;
  className?: string;
};

/* Pointer-draggable range with keyboard support (arrows step by keyStep, Shift
   doubles it, Home/End jump to the ends). Stands in for nk's visually hidden range input. */
function Slider({ value, onChange, label, keyStep, vertical = false, valueText, className }: SliderProps) {
  const fraction = (event: ReactPointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    if (box.width <= 0 || box.height <= 0) return value;
    return clamp01(
      vertical ? (box.bottom - event.clientY) / box.height : (event.clientX - box.left) / box.width,
    );
  };
  const dragging = useRef(false);

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const step = keyStep * (event.shiftKey ? 2 : 1);
    let next: number;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") next = value + step;
    else if (event.key === "ArrowLeft" || event.key === "ArrowDown") next = value - step;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = 1;
    else return;
    event.preventDefault();
    onChange(clamp01(next));
  };

  const fill = vertical ? { height: `${value * 100}%` } : { width: `${value * 100}%` };

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-orientation={vertical ? "vertical" : "horizontal"}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      aria-valuetext={valueText}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        event.currentTarget.focus({ preventScroll: true });
        dragging.current = true;
        onChange(fraction(event));
      }}
      onPointerMove={(event) => {
        if (dragging.current) onChange(fraction(event));
      }}
      onPointerUp={(event) => {
        dragging.current = false;
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }
      }}
      onPointerCancel={() => {
        dragging.current = false;
      }}
      onKeyDown={onKeyDown}
      className={`relative flex h-full w-full touch-none items-center justify-center select-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${className ?? ""}`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute rounded-full bg-gray-300/40 ${
          vertical ? "top-0 bottom-0 left-1/2 w-[2.5px] -translate-x-1/2" : "inset-x-0 top-1/2 h-[2.5px] -translate-y-1/2"
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute rounded-full bg-white ${
          vertical ? "bottom-0 left-1/2 w-[2.5px] -translate-x-1/2" : "top-1/2 left-0 h-[2.5px] -translate-y-1/2"
        }`}
        style={fill}
      />
    </div>
  );
}

function ControlButton({
  label,
  onClick,
  expanded,
  children,
}: {
  label: string;
  onClick: () => void;
  expanded?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-expanded={expanded}
      onClick={onClick}
      className="relative inline-flex size-[44px] lg:size-[40px] shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-[5px] bg-white/10 text-white backdrop-blur-[7px] transition-colors duration-[0.42s] ease-[var(--ease-soft)] hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-reduce:transition-none"
    >
      <span className="relative z-[1] inline-flex items-center justify-center">{children}</span>
    </button>
  );
}

function PlayIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 14 14" className="size-[14px]" fill="currentColor">
      <path d="M4 2.5v9l8-4.5z" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 14 14" className="size-[14px]" fill="currentColor">
      <rect x="3.5" y="2.5" width="2.5" height="9" rx="0.5" />
      <rect x="8" y="2.5" width="2.5" height="9" rx="0.5" />
    </svg>
  );
}

function VolumeIcon({ muted }: { muted: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 14 14" className="size-[14px]" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 5.25h2.2L7.5 2.5v9L4.2 8.75H2z" fill="currentColor" />
      {muted ? (
        <path d="M9.5 5l3 4M12.5 5l-3 4" />
      ) : (
        <>
          <path d="M9.75 4.75a3 3 0 0 1 0 4.5" />
          <path d="M11.5 3a5.25 5.25 0 0 1 0 8" />
        </>
      )}
    </svg>
  );
}

function ExitIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 14 14" className="size-[14px]" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2.69727 5.42773V3.92773C2.69727 3.37545 3.14498 2.92773 3.69727 2.92773H5.19727" />
      <path d="M10.6973 8.42773V9.92773C10.6973 10.48 10.2496 10.9277 9.69727 10.9277H8.19727" />
      <path d="M8.19727 2.92773H9.69727C10.2496 2.92773 10.6973 3.37545 10.6973 3.92773V5.42773" />
      <path d="M5.19727 10.9277H3.69727C3.14498 10.9277 2.69727 10.48 2.69727 9.92773V8.42773" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 13 13" className="size-[13px]" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
      <path d="M1.5 1.5l10 10M11.5 1.5l-10 10" />
    </svg>
  );
}

type FullscreenProps = {
  /* Returns where the slot currently sits, so the player collapses back to it. */
  getOrigin: () => DOMRect | null;
  onClose: () => void;
};

export function StatementFullscreen({ getOrigin, onClose }: FullscreenProps) {
  const lenis = useLenis();
  const rootRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const volumeRef = useRef<HTMLDivElement>(null);
  const idleTimer = useRef<number>(0);
  const closingRef = useRef(false);

  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(true);
  const [volume, setVolume] = useState(1);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [chromeVisible, setChromeVisible] = useState(true);
  const [volumeOpen, setVolumeOpen] = useState(false);
  // The player only mounts after a click, so there is always a window here.
  const [touch] = useState(() => window.matchMedia("(pointer: coarse)").matches);

  /* Lenis stays stopped while the player is open. */
  useEffect(() => {
    lenis?.stop();
    return () => {
      lenis?.start();
    };
  }, [lenis]);

  /* Expand from the slot: backdrop fades in, the media grows to the viewport. */
  useLayoutEffect(() => {
    const media = mediaRef.current;
    const backdrop = backdropRef.current;
    const video = videoRef.current;
    if (!media || !backdrop || !video) return;

    const end = { top: 0, left: 0, width: window.innerWidth, height: window.innerHeight };
    const origin = getOrigin();
    const start = origin
      ? { top: origin.top, left: origin.left, width: origin.width, height: origin.height }
      : end;
    gsap.set(media, { ...start, borderRadius: MEDIA_RADIUS });
    video.muted = true;

    // Once open it follows the screen, so turning the phone makes the film bigger.
    const fill = () => gsap.set(media, { width: "100%", height: "100%" });

    if (reduceMotion()) {
      gsap.set(backdrop, { opacity: 1 });
      gsap.set(media, { ...end, width: "100%", height: "100%" });
    } else {
      gsap.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: BACKDROP_DURATION, ease: softOut });
      gsap.to(media, { ...end, duration: EXPAND_DURATION, ease: softOut, onComplete: fill });
    }
    void video.play().catch(() => {});

    return () => {
      gsap.killTweensOf([media, backdrop]);
    };
    // The expand runs once, when the player mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Chrome shows on pointer movement and fades after 1s of stillness. */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const show = () => {
      setChromeVisible(true);
      window.clearTimeout(idleTimer.current);
      idleTimer.current = window.setTimeout(() => setChromeVisible(false), touch ? CHROME_IDLE_TOUCH_MS : CHROME_IDLE_MS);
    };
    const onPointerDown = (event: PointerEvent) => {
      show();
      if (volumeRef.current && !volumeRef.current.contains(event.target as Node)) setVolumeOpen(false);
    };
    show();
    root.addEventListener("pointermove", show, { passive: true });
    root.addEventListener("pointerdown", onPointerDown);
    return () => {
      root.removeEventListener("pointermove", show);
      root.removeEventListener("pointerdown", onPointerDown);
      window.clearTimeout(idleTimer.current);
    };
  }, [touch]);

  const close = () => {
    if (closingRef.current) return;
    closingRef.current = true;
    setVolumeOpen(false);
    const finish = () => {
      lenis?.start();
      onClose();
    };
    const media = mediaRef.current;
    const backdrop = backdropRef.current;
    const origin = getOrigin();
    if (!media || !backdrop || !origin || reduceMotion()) {
      finish();
      return;
    }
    gsap.to(backdrop, { opacity: 0, duration: BACKDROP_DURATION, ease: softOut });
    gsap.to(media, {
      top: origin.top,
      left: origin.left,
      width: origin.width,
      height: origin.height,
      duration: EXPAND_DURATION,
      ease: softOut,
      onComplete: finish,
    });
  };

  /* Escape closes. The ref keeps the listener pointed at the latest close. */
  const closeRef = useRef<() => void>(() => {});
  useEffect(() => {
    closeRef.current = close;
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) void video.play().catch(() => {});
    else video.pause();
  };

  /* Phones set the volume with their own buttons, so there this only turns the sound on and off. */
  const toggleMute = () => {
    const video = videoRef.current;
    if (video) video.muted = !video.muted;
  };

  const seekFraction = (fraction: number) => {
    const video = videoRef.current;
    if (!video || !Number.isFinite(video.duration) || video.duration <= 0) return;
    video.currentTime = clamp01(fraction) * video.duration;
    setTime(video.currentTime);
  };

  const setVolumeLevel = (next: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.volume = clamp01(next);
    video.muted = video.volume === 0;
    setVolume(video.volume);
    setMuted(video.muted);
  };

  const chromeClass = chromeVisible ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0";
  const progress = duration > 0 ? clamp01(time / duration) : 0;

  return createPortal(
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label="Full screen video"
      className="fixed inset-0 z-[10001] overflow-hidden"
    >
      <div
        ref={backdropRef}
        aria-hidden="true"
        className="absolute inset-0 bg-black/30 opacity-0 backdrop-blur-[15px]"
      />

      <div ref={mediaRef} className="absolute overflow-hidden bg-black">
        <video
          ref={videoRef}
          src={FULLSCREEN_VIDEO_SRC}
          aria-label="BugButton film"
          autoPlay
          loop
          playsInline
          preload="auto"
          onPlay={() => setPaused(false)}
          onPause={() => setPaused(true)}
          onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
          onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
          onDurationChange={(event) => setDuration(event.currentTarget.duration)}
          onVolumeChange={(event) => {
            setMuted(event.currentTarget.muted);
            setVolume(event.currentTarget.volume);
          }}
          className="size-full object-contain lg:object-cover"
        />
      </div>

      {/* Top chrome: safe-area gradient and the CLOSE control at 27px from the top. */}
      <div className={`absolute inset-x-0 top-0 h-[128px] ${CHROME_FADE} ${chromeClass}`}>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/30 to-transparent" />
        <button
          type="button"
          aria-label="Close fullscreen video"
          onClick={close}
          className="absolute top-[16px] right-[14px] lg:top-[27px] lg:right-[40px] flex cursor-pointer items-center gap-[4px] p-[10px] text-[20px] leading-[28px] font-bold tracking-[-0.02em] text-white uppercase transition-opacity duration-[0.42s] ease-[var(--ease-soft)] hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-reduce:transition-none"
        >
          <span>CLOSE</span>
          <span aria-hidden="true" className="flex size-[21.92px] items-center justify-center">
            <CloseIcon />
          </span>
        </button>
      </div>

      {/* Bottom chrome: safe-area gradient, then play, progress, volume and exit. */}
      <div className={`absolute inset-x-0 bottom-0 h-[131px] ${CHROME_FADE} ${chromeClass}`}>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent to-black/40" />
        <div className="absolute inset-x-[20px] bottom-[24px] lg:inset-x-[40px] lg:bottom-[30px] flex items-center gap-[15px]">
          <ControlButton label={paused ? "Play video" : "Pause video"} onClick={togglePlay}>
            {paused ? <PlayIcon /> : <PauseIcon />}
          </ControlButton>

          <div className="relative flex h-[44px] lg:h-[40px] min-w-px flex-1 items-center px-[12.6px]">
            <Slider
              value={progress}
              onChange={seekFraction}
              label="Video progress"
              keyStep={duration > 0 ? SEEK_STEP_SECONDS / duration : 0}
              valueText={duration > 0 ? `${formatTime(time)} / ${formatTime(duration)}` : undefined}
            />
          </div>

          <div className="flex shrink-0 items-start gap-[10px]">
            <div ref={volumeRef} className="relative">
              <ControlButton
                label={touch ? (muted ? "Turn sound on" : "Turn sound off") : volumeOpen ? "Hide volume" : "Show volume"}
                expanded={touch ? undefined : volumeOpen}
                onClick={touch ? toggleMute : () => setVolumeOpen((open) => !open)}
              >
                <VolumeIcon muted={muted || volume === 0} />
              </ControlButton>
              <div
                aria-hidden={!volumeOpen}
                className={`absolute left-1/2 flex -translate-x-1/2 items-end justify-center transition-opacity duration-[0.42s] ease-[var(--ease-soft)] motion-reduce:transition-none ${
                  volumeOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
                }`}
                style={{ bottom: "calc(100% + 10px)", width: 40, height: 80 }}
              >
                <div className="h-full w-full rounded-[5px] bg-white/10 backdrop-blur-[7px]">
                  <Slider
                    vertical
                    value={muted ? 0 : volume}
                    onChange={setVolumeLevel}
                    label="Volume"
                    keyStep={VOLUME_STEP}
                  />
                </div>
              </div>
            </div>
            <ControlButton label="Exit fullscreen video" onClick={close}>
              <ExitIcon />
            </ControlButton>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
