import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { slotAttributes } from "@simplix-react/ui/design";

import { sliderValueAt } from "../form/slider";
import { createVideoSource, type SiteVideoSource, type VideoSourceAdapter } from "./video-source";
import {
  siteVideoPlayerButtonStyle,
  siteVideoPlayerCoverDiscStyle,
  siteVideoPlayerCoverStyle,
  siteVideoPlayerDockStyle,
  siteVideoPlayerFrameStyle,
  siteVideoPlayerGaugeRowStyle,
  siteVideoPlayerGaugeStyle,
  siteVideoPlayerGlyphStyle,
  siteVideoPlayerGroupStyle,
  siteVideoPlayerKnobStyle,
  siteVideoPlayerMainStyle,
  siteVideoPlayerPercentStyle,
  siteVideoPlayerPlayedStyle,
  siteVideoPlayerScrubStyle,
  siteVideoPlayerSeenStyle,
  siteVideoPlayerStageStyle,
  siteVideoPlayerStyle,
  siteVideoPlayerTimeStyle,
  siteVideoPlayerTipStyle,
  siteVideoPlayerTotalStyle,
  siteVideoPlayerTrackStyle,
  siteVideoPlayerOpeningStyle,
  siteVideoPlayerWaitDiscStyle,
  siteVideoPlayerWaitRingStyle,
  siteVideoPlayerWaitStyle,
  siteVideoPlayerWaitTextStyle,
} from "./video-player.style";
import {
  advance,
  allowedSeek,
  clockText,
  durationKnown,
  gaugeOf,
  reachedEnd,
  rebase,
  seekTarget,
  startWatch,
  STEP_SECONDS,
  WATCH_TOLERANCE_SECONDS,
  watchedPercent,
  type WatchState,
} from "./watch-rule";

/** How far an arrow key moves the position on the gauge, in seconds. */
export const VIDEO_ARROW_SECONDS = 5;
/** How long the tip that says a move was held back stays up, in milliseconds. */
export const VIDEO_TIP_MS = 1800;
/** How often a playing file is asked whether it waits for its data, in milliseconds. */
export const VIDEO_DATA_TICK_MS = 250;

/** What the player reports on every change of the position, the watched part or the playing state. */
export interface SiteVideoProgress {
  watchedSeconds: number;
  positionSeconds: number;
  /** The length in seconds, 0 while it is not known. */
  durationSeconds: number;
  /** The watched share as a whole percent, 0 while the length is not known. */
  percent: number;
  playing: boolean;
}

/** What a product's rule answers of a file's wait for its data ({@link SiteVideoPlayerProps.dataWait}). */
export interface SiteVideoDataWait {
  /** The mark of waiting is drawn, and `labels.waiting` said. */
  readonly shown: boolean;
  /** The file stopped coming: its playback ends as one that failed. */
  readonly stopped: boolean;
}

/** Props for {@link SiteVideoPlayer}. */
export interface SiteVideoPlayerProps {
  readonly source: SiteVideoSource;
  /**
   * What the video is called (the course's name): it names the video's element or its service's
   * frame, which a screen reader otherwise reads as a bare 「frame」.
   */
  readonly title?: string;
  /** Seconds already counted as watched when the player opens. */
  readonly watchedSeconds?: number;
  /** Second the player starts at; never past watchedSeconds while restricted. */
  readonly startSeconds?: number;
  /**
   * The share of the length the server already stores as watched, 0 to 100. A share needs the
   * length, so it is applied once the length is known: the watched part becomes the further of it
   * and `watchedSeconds`, and a player given no start (neither `startSeconds` nor a YouTube link's
   * own) then moves to the watched point, or stays at the beginning when that is the end.
   */
  readonly storedPercent?: number;
  /** false for a completed course: free seeking, no rate lock, no percent. */
  readonly restricted: boolean;
  readonly autoPlay?: boolean;
  readonly labels: {
    play: string;
    pause: string;
    back10: string;
    forward10: string;
    mute: string;
    unmute: string;
    fullscreen: string;
    exitFullscreen: string;
    position: string;
    seekBlocked: string;
    /**
     * What the player waits for: drawn under a turning ring until a service's player is there, and said
     * to a screen reader then and while the mark of a waiting file is drawn. Give it with `dataWait` and
     * for a source of YouTube or Vimeo.
     */
    waiting?: string;
  };
  /**
   * The product's rule for a playing file that waits for its data: how soon the wait is shown, and how
   * long no byte may come before the file is given up. It is asked every {@link VIDEO_DATA_TICK_MS} while
   * the file plays, with its own last answer (null when playing begins), whether the file waits, a
   * number that changes with every byte, and the time in milliseconds. A file given up is paused and
   * told to `onError` as one that failed. Without it no wait is judged and none is drawn; the frames of
   * YouTube and Vimeo draw their own and are never asked.
   */
  dataWait?(held: SiteVideoDataWait | null, now: { waiting: boolean; received: number; at: number }): SiteVideoDataWait;
  readonly onProgress?: (state: SiteVideoProgress) => void;
  /** Only when the end was reached by watching. */
  readonly onEnded?: () => void;
  readonly onError?: (wasPlaying: boolean) => void;
  readonly onSeekBlocked?: () => void;
}

/** What the dock draws, from the source's last report. */
interface PlayerView {
  position: number;
  duration: number;
  watched: number;
  playing: boolean;
}

/** The start a player was asked for: `startSeconds`, otherwise a YouTube link's own; undefined for none. */
function askedStart(props: SiteVideoPlayerProps): number | undefined {
  return props.startSeconds ?? (props.source.kind === "youtube" ? props.source.start : undefined);
}

/** The second a player opens at: the asked one, never past the watched part while restricted. */
function openingSecond(props: SiteVideoPlayerProps): number {
  const asked = askedStart(props) ?? 0;
  const from = asked > 0 ? asked : 0;
  const watched = props.watchedSeconds ?? 0;
  return props.restricted && from > watched ? watched : from;
}

/** The share of the length `seconds` stands at, as a CSS width; 0 while the length is not known. */
function shareOf(seconds: number, duration: number): string {
  if (!durationKnown(duration) || !Number.isFinite(seconds)) return "0%";
  const share = (seconds * 100) / duration;
  return `${String(share < 0 ? 0 : share > 100 ? 100 : share)}%`;
}

/** The key a source is drawn again under: a change of any of its values opens a new player. */
const sourceKey = (source: SiteVideoSource) => JSON.stringify(source);

/**
 * A course video player: an uploaded file, a YouTube video or a Vimeo video under one dock drawn
 * below the video (nothing is drawn over a service's player). The dock is one row: play and pause,
 * 10 seconds back, 10 seconds forward, the clock, one gauge (the part watched, the position and the
 * rest) with the watched share at its end, sound and full screen. A narrow player wraps it into a thin
 * gauge row under the video and a button row below it.
 *
 * While `restricted`, a viewer moves (by the gauge, the buttons, the arrow keys or the service's
 * own controls where they show) no further than the furthest point watched in real time: a move
 * past it stops there and says `labels.seekBlocked` for a moment, and a rate other than 1 is put
 * back. The page going hidden pauses the video. A completed course (`restricted` false) moves
 * freely, keeps any rate and shows no share.
 *
 * The player of a service takes a while to come, and its place says so until it can be driven, by a
 * ring and `labels.waiting` under its frame. A file whose data comes late says so by a turning mark
 * over the picture, and one whose data stops ends as a playback that failed, both by the product's
 * rule (`dataWait`).
 */
export function SiteVideoPlayer(props: SiteVideoPlayerProps) {
  const { source, restricted, labels } = props;
  const latest = useRef(props);
  latest.current = props;
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLSpanElement>(null);
  const player = useRef<VideoSourceAdapter | null>(null);
  const watch = useRef<WatchState>(startWatch(props.watchedSeconds ?? 0));
  const playing = useRef(false);
  const mutedNow = useRef(false);
  const dragging = useRef(false);
  const tipTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [view, setView] = useState<PlayerView>(() => ({ position: openingSecond(props), duration: Number.NaN, watched: watch.current.watched, playing: false }));
  const [muted, setMuted] = useState(false);
  const [dragAt, setDragAt] = useState<number | null>(null);
  const [tip, setTip] = useState(false);
  const [waiting, setWaiting] = useState(false);
  // A service's player that cannot be driven yet: its place is empty until then.
  const [coming, setComing] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);

  const publish = (position: number) => {
    const adapter = player.current;
    if (!adapter) return;
    const duration = adapter.duration();
    const state = watch.current;
    setView({ position, duration, watched: state.watched, playing: playing.current });
    latest.current.onProgress?.({
      watchedSeconds: state.watched,
      positionSeconds: position,
      durationSeconds: durationKnown(duration) ? duration : 0,
      percent: watchedPercent(state, duration),
      playing: playing.current,
    });
  };

  const tellBlocked = () => {
    setTip(true);
    clearTimeout(tipTimer.current);
    tipTimer.current = setTimeout(() => setTip(false), VIDEO_TIP_MS);
    latest.current.onSeekBlocked?.();
  };

  const seekTo = (want: number) => {
    const adapter = player.current;
    if (!adapter) return;
    const result = seekTarget(watch.current, want, adapter.duration(), !latest.current.restricted);
    adapter.seek(result.to);
    watch.current = rebase(watch.current, result.to, Date.now());
    if (result.blocked) tellBlocked();
    publish(result.to);
  };

  const key = sourceKey(source);
  useEffect(() => {
    const host = stage.current;
    if (!host) return;
    const opening = latest.current;
    const adapter = createVideoSource(opening.source, opening.title);
    player.current = adapter;
    watch.current = startWatch(opening.watchedSeconds ?? 0);
    playing.current = false;
    adapter.load(host);
    if (mutedNow.current) adapter.setMuted(true);
    setComing(adapter.ready?.() === false);
    const start = openingSecond(opening);
    if (start > 0) {
      adapter.seek(start);
      watch.current = rebase(watch.current, start, Date.now());
    }
    setView({ position: start, duration: Number.NaN, watched: watch.current.watched, playing: false });
    if (opening.autoPlay) adapter.play();

    // Only time that passed while the video played counts: a report while it stands still (a
    // service's own scrubber moved during a pause) only becomes the new starting point.
    const credit = (position: number, now: number) => {
      watch.current = playing.current ? advance(watch.current, position, now) : rebase(watch.current, position, now);
    };
    // The stored share is counted once the length is known, and a player asked for no start moves
    // to the watched point then. Answers the position the player stands at afterwards.
    let shareApplied = opening.storedPercent === undefined;
    const applyShare = (position: number, now: number) => {
      const duration = adapter.duration();
      if (shareApplied || !durationKnown(duration)) return position;
      shareApplied = true;
      const share = (Math.min(100, Math.max(0, opening.storedPercent ?? 0)) * duration) / 100;
      if (share > watch.current.watched) watch.current = { ...watch.current, watched: share };
      if (askedStart(opening) !== undefined || reachedEnd(watch.current, duration)) return position;
      const to = watch.current.watched;
      if (to <= position) return position;
      adapter.seek(to);
      watch.current = rebase(watch.current, to, now);
      return to;
    };
    const settle = () => {
      const position = applyShare(adapter.position(), Date.now());
      credit(position, Date.now());
      return position;
    };
    // The wait of a playing file for its data, as the product's rule judged it last.
    let wait: SiteVideoDataWait | null = null;
    let waitTimer: ReturnType<typeof setInterval> | undefined;
    const endWait = () => {
      clearInterval(waitTimer);
      waitTimer = undefined;
      wait = null;
      setWaiting(false);
    };
    const failed = () => {
      const wasPlaying = playing.current;
      const position = settle();
      playing.current = false;
      endWait();
      setComing(false);
      publish(position);
      latest.current.onError?.(wasPlaying);
    };
    const judgeWait = () => {
      const data = adapter.data?.();
      const judged = data && latest.current.dataWait?.(wait, { ...data, at: performance.now() });
      if (!judged) return;
      wait = judged;
      setWaiting(judged.shown);
      if (!judged.stopped) return;
      failed();
      adapter.pause();
    };
    const offs = [
      adapter.on("time", () => {
        const now = Date.now();
        const at = adapter.position();
        let position = applyShare(at, now);
        if (position === at) credit(position, now);
        if (latest.current.restricted) {
          // A jump the service's own controls made past the watched part goes back to its edge.
          const to = allowedSeek(watch.current, position);
          if (to < position) {
            adapter.seek(to);
            watch.current = rebase(watch.current, to, now);
            position = to;
            tellBlocked();
          }
        }
        publish(position);
        // The picture goes on: the mark leaves with the report and not at the next judgement.
        if (waitTimer !== undefined) judgeWait();
      }),
      adapter.on("play", () => {
        // The pause before it is no time watched: counting starts again where the video stands.
        const position = applyShare(adapter.position(), Date.now());
        watch.current = rebase(watch.current, position, Date.now());
        playing.current = true;
        publish(position);
        endWait();
        waitTimer = setInterval(judgeWait, VIDEO_DATA_TICK_MS);
        judgeWait();
      }),
      adapter.on("pause", () => {
        const position = settle();
        playing.current = false;
        endWait();
        publish(position);
      }),
      adapter.on("ended", () => {
        const position = settle();
        playing.current = false;
        endWait();
        publish(position);
        if (reachedEnd(watch.current, adapter.duration())) latest.current.onEnded?.();
      }),
      // A move or a stall: the time until the next report is no time watched.
      adapter.on("rebase", () => {
        watch.current = rebase(watch.current, adapter.position(), Date.now());
      }),
      adapter.on("rate", () => {
        if (latest.current.restricted && adapter.rate() !== 1) adapter.setRate(1);
      }),
      adapter.on("ready", () => setComing(false)),
      adapter.on("error", failed),
    ];
    return () => {
      for (const off of offs) off();
      adapter.destroy();
      player.current = null;
      endWait();
      clearTimeout(tipTimer.current);
      setTip(false);
    };
    // The player is opened again only for another video; every other prop is read when it is used.
  }, [key]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") player.current?.pause();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    setCanFullscreen(document.fullscreenEnabled === true);
    const onChange = () => setFullscreen(document.fullscreenElement !== null && document.fullscreenElement === root.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const known = durationKnown(view.duration);
  const shown = dragAt ?? view.position;
  const free = !restricted;
  const atWatchedEdge = restricted && shown >= view.watched - WATCH_TOLERANCE_SECONDS;
  const percent = restricted ? (gaugeOf({ watched: view.watched, lastPosition: null, lastAt: null }, shown, view.duration, false).label ?? "0%") : null;
  const seenWidth = free ? (known ? "100%" : "0%") : shareOf(view.watched, view.duration);
  const playedWidth = shareOf(shown, view.duration);
  const clock = `${clockText(shown)} / ${clockText(known ? view.duration : 0)}`;

  const valueAtPointer = (event: PointerEvent<HTMLElement>) => {
    const box = track.current?.getBoundingClientRect();
    return box === undefined ? view.position : sliderValueAt(event.clientX, box.left, box.width, { min: 0, max: view.duration, step: 0 });
  };
  const onPointerDown = (event: PointerEvent<HTMLSpanElement>) => {
    if (event.button !== 0 || !known) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.focus();
    dragging.current = true;
    setDragAt(seekTarget(watch.current, valueAtPointer(event), view.duration, free).to);
  };
  const onPointerMove = (event: PointerEvent<HTMLSpanElement>) => {
    if (!dragging.current) return;
    setDragAt(seekTarget(watch.current, valueAtPointer(event), view.duration, free).to);
  };
  const onPointerUp = (event: PointerEvent<HTMLSpanElement>) => {
    if (!dragging.current) return;
    dragging.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    setDragAt(null);
    seekTo(valueAtPointer(event));
  };
  const onPointerCancel = () => {
    dragging.current = false;
    setDragAt(null);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLSpanElement>) => {
    const target = (() => {
      switch (event.key) {
        case "ArrowRight":
        case "ArrowUp":
          return view.position + VIDEO_ARROW_SECONDS;
        case "ArrowLeft":
        case "ArrowDown":
          return view.position - VIDEO_ARROW_SECONDS;
        case "Home":
          return 0;
        case "End":
          return known ? view.duration : null;
        default:
          return null;
      }
    })();
    if (target === null) return;
    event.preventDefault();
    seekTo(target);
  };

  const toggle = () => {
    if (view.playing) player.current?.pause();
    else player.current?.play();
  };
  const toggleMuted = () => {
    const next = !muted;
    mutedNow.current = next;
    setMuted(next);
    player.current?.setMuted(next);
  };
  // A refused request (no full screen allowed in a frame) changes nothing: `fullscreenchange`
  // alone says what the page shows.
  const toggleFullscreen = () => {
    const asked = fullscreen ? document.exitFullscreen() : root.current?.requestFullscreen();
    asked?.catch(() => undefined);
  };

  const tipAt = { "--video-player-tip-at": shareOf(view.watched, view.duration) } as CSSProperties;
  return (
    <div {...slotAttributes(siteVideoPlayerStyle, { fullscreen })} ref={root}>
      <div {...slotAttributes(siteVideoPlayerFrameStyle, { fullscreen })}>
        <div {...slotAttributes(siteVideoPlayerStageStyle, { fullscreen })} ref={stage}>
          {source.kind === "file" && !view.playing ? (
            <button {...slotAttributes(siteVideoPlayerCoverStyle, {})} type="button" aria-label={labels.play} onClick={toggle}>
              <span {...slotAttributes(siteVideoPlayerCoverDiscStyle, {})}>
                <PlayGlyph />
              </span>
            </button>
          ) : null}
          {coming ? (
            <span {...slotAttributes(siteVideoPlayerOpeningStyle, {})} aria-hidden="true">
              <span {...slotAttributes(siteVideoPlayerWaitRingStyle, {})} />
              {labels.waiting}
            </span>
          ) : null}
          {waiting && view.playing ? (
            <span {...slotAttributes(siteVideoPlayerWaitStyle, {})} aria-hidden="true">
              <span {...slotAttributes(siteVideoPlayerWaitDiscStyle, {})}>
                <span {...slotAttributes(siteVideoPlayerWaitRingStyle, {})} />
              </span>
            </span>
          ) : null}
        </div>
        <div {...slotAttributes(siteVideoPlayerDockStyle, {})}>
          <div {...slotAttributes(siteVideoPlayerGroupStyle, { place: "lead" })}>
            <button {...slotAttributes(siteVideoPlayerMainStyle, {})} type="button" aria-label={view.playing ? labels.pause : labels.play} onClick={toggle}>
              {view.playing ? <PauseGlyph /> : <PlayGlyph />}
            </button>
            <button {...slotAttributes(siteVideoPlayerButtonStyle, { mark: "step" })} type="button" aria-label={labels.back10} onClick={() => seekTo(view.position - STEP_SECONDS)}>
              <StepGlyph forward={false} />
            </button>
            <button
              {...slotAttributes(siteVideoPlayerButtonStyle, { mark: "step" })}
              type="button"
              aria-label={labels.forward10}
              disabled={atWatchedEdge}
              onClick={() => seekTo(view.position + STEP_SECONDS)}
            >
              <StepGlyph forward />
            </button>
          </div>
          <div {...slotAttributes(siteVideoPlayerGaugeRowStyle, {})}>
            <span {...slotAttributes(siteVideoPlayerTimeStyle, {})}>{clockText(shown)}</span>
            <span {...slotAttributes(siteVideoPlayerScrubStyle, {})} style={tipAt}>
              <span
                {...slotAttributes(siteVideoPlayerGaugeStyle, { known })}
                role="slider"
                tabIndex={0}
                aria-label={labels.position}
                aria-valuemin={0}
                aria-valuemax={known ? Math.floor(view.duration) : 0}
                aria-valuenow={Math.floor(Number.isFinite(shown) ? shown : 0)}
                aria-valuetext={clock}
                aria-orientation="horizontal"
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerCancel}
                onKeyDown={onKeyDown}
              >
                <span {...slotAttributes(siteVideoPlayerTrackStyle, {})} ref={track}>
                  <span {...slotAttributes(siteVideoPlayerSeenStyle, {})} style={{ width: seenWidth }} />
                  <span {...slotAttributes(siteVideoPlayerPlayedStyle, {})} style={{ width: playedWidth }} />
                  <span {...slotAttributes(siteVideoPlayerKnobStyle, {})} style={{ left: playedWidth }} />
                </span>
              </span>
              <span {...slotAttributes(siteVideoPlayerTipStyle, { shown: tip })} role="status">
                {tip ? labels.seekBlocked : ""}
              </span>
            </span>
            <span {...slotAttributes(siteVideoPlayerTotalStyle, {})}>{clockText(known ? view.duration : 0)}</span>
            {percent !== null ? <span {...slotAttributes(siteVideoPlayerPercentStyle, {})}>{percent}</span> : null}
          </div>
          <div {...slotAttributes(siteVideoPlayerGroupStyle, { place: "end" })}>
            <button {...slotAttributes(siteVideoPlayerButtonStyle, { mark: "icon" })} type="button" aria-label={muted ? labels.unmute : labels.mute} onClick={toggleMuted}>
              <SoundGlyph muted={muted} />
            </button>
            {canFullscreen ? (
              <button
                {...slotAttributes(siteVideoPlayerButtonStyle, { mark: "icon" })}
                type="button"
                aria-label={fullscreen ? labels.exitFullscreen : labels.fullscreen}
                onClick={toggleFullscreen}
              >
                <FullscreenGlyph exit={fullscreen} />
              </button>
            ) : null}
          </div>
        </div>
      </div>
      {/* The region stands before its words do, so a screen reader hears them come. */}
      <span {...slotAttributes(siteVideoPlayerWaitTextStyle, {})} role="status">
        {coming || (waiting && view.playing) ? labels.waiting : ""}
      </span>
    </div>
  );
}

function PlayGlyph() {
  return (
    <svg {...slotAttributes(siteVideoPlayerGlyphStyle, {})} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 4.6v14.8a.8.8 0 0 0 1.2.7l11.6-7.4a.8.8 0 0 0 0-1.4L9.2 3.9A.8.8 0 0 0 8 4.6z" fill="currentColor" />
    </svg>
  );
}

function PauseGlyph() {
  return (
    <svg {...slotAttributes(siteVideoPlayerGlyphStyle, {})} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M6.7 4h2.1A1.2 1.2 0 0 1 10 5.2v13.6a1.2 1.2 0 0 1-1.2 1.2H6.7a1.2 1.2 0 0 1-1.2-1.2V5.2A1.2 1.2 0 0 1 6.7 4zm8.5 0h2.1a1.2 1.2 0 0 1 1.2 1.2v13.6a1.2 1.2 0 0 1-1.2 1.2h-2.1a1.2 1.2 0 0 1-1.2-1.2V5.2A1.2 1.2 0 0 1 15.2 4z"
        fill="currentColor"
      />
    </svg>
  );
}

/** A turning arrow with 10 in it, drawn in strokes so it needs no font. */
function StepGlyph({ forward }: { readonly forward: boolean }) {
  const arrow = forward ? "M22.5 7.5A11 11 0 1 0 27 16M21.5 3 23 7.8l-4.9 1.4" : "M9.5 7.5A11 11 0 1 1 5 16M10.5 3 9 7.8l4.9 1.4";
  const ten = forward ? "M11.8 14.2 13.6 13v7M18.3 13a2.1 3.5 0 1 0 0 7a2.1 3.5 0 1 0 0-7z" : "M12.4 14.2 14.2 13v7M18.9 13a2.1 3.5 0 1 0 0 7a2.1 3.5 0 1 0 0-7z";
  return (
    <svg {...slotAttributes(siteVideoPlayerGlyphStyle, {})} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={arrow} />
      <path d={ten} strokeWidth={1.8} />
    </svg>
  );
}

function SoundGlyph({ muted }: { readonly muted: boolean }) {
  return (
    <svg {...slotAttributes(siteVideoPlayerGlyphStyle, {})} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
      <path d={muted ? "M16 9.5l5 5M21 9.5l-5 5" : "M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11"} />
    </svg>
  );
}

function FullscreenGlyph({ exit }: { readonly exit: boolean }) {
  return (
    <svg {...slotAttributes(siteVideoPlayerGlyphStyle, {})} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={exit ? "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" : "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"} />
    </svg>
  );
}
