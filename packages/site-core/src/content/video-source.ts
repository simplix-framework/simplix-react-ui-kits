import type VimeoPlayer from "@vimeo/player";

/**
 * The sources a site video player drives: an uploaded file in a `<video>` element, a YouTube video
 * through the IFrame Player API and a Vimeo video through its player SDK. Each draws only the video
 * itself, with the service's own controls and keyboard turned off, and answers one interface, so
 * the player draws one control dock for all three.
 */

/**
 * The events a source reports: the position moved, it started or stopped, it ended, its rate changed,
 * it failed, or `rebase`: the position was moved or the video stalled, so the time until the next
 * report is no time watched and counting starts again where the video stands. `ready` is a service's
 * alone: its player can be driven from here on ({@link VideoSourceAdapter.ready}).
 */
export type VideoSourceEvent = "time" | "play" | "pause" | "ended" | "rate" | "error" | "rebase" | "ready";

/** How a playing video stands with its data. */
export interface VideoSourceData {
  /** It plays, and has no picture to go on with. A paused or an ended video waits for nothing. */
  waiting: boolean;
  /** A number that is another one once more of the file came; what it counts says nothing. */
  received: number;
}

/** One playing video, whatever plays it. */
export interface VideoSourceAdapter {
  /**
   * Draws the video inside `element` as its first child, under whatever the element already holds.
   * Calls made before the service is ready are carried out once it is.
   */
  load(element: HTMLElement): void;
  play(): void;
  pause(): void;
  /** Moves the position to `seconds`. */
  seek(seconds: number): void;
  setMuted(muted: boolean): void;
  /** The position in seconds. */
  position(): number;
  /** The length in seconds, `NaN` while it is not known. */
  duration(): number;
  /** The playback rate, 1 at normal speed. */
  rate(): number;
  /** Puts the rate back to normal speed. */
  setRate(rate: 1): void;
  /**
   * How a playing video stands with its data now. Only a file answers it: the frame of a service draws
   * its own mark while it waits, and ends its own load.
   */
  data?(): VideoSourceData;
  /**
   * Whether the service's player is there to be driven. Only a service answers it: until it does, its
   * place holds no picture and no word of its own, where a file shows its cover from the start.
   */
  ready?(): boolean;
  /** Listens to `event` until the returned function is called. */
  on(event: VideoSourceEvent, listener: () => void): () => void;
  /** Stops listening and takes the video out of the page. */
  destroy(): void;
}

/**
 * A video a site plays: a file it serves, or a video of YouTube or Vimeo by its id. A YouTube link's
 * own start (`start`, in seconds) is where the player opens when it is given no `startSeconds`; an
 * unlisted Vimeo video carries its `hash`.
 */
export type SiteVideoSource =
  | { kind: "file"; src: string }
  | { kind: "youtube"; videoId: string; start?: number }
  | { kind: "vimeo"; videoId: string; hash?: string };

/** The listeners of one source and the call that tells them. */
function listeners() {
  const byEvent = new Map<VideoSourceEvent, Set<() => void>>();
  return {
    on(event: VideoSourceEvent, listener: () => void) {
      const set = byEvent.get(event) ?? new Set<() => void>();
      set.add(listener);
      byEvent.set(event, set);
      return () => {
        set.delete(listener);
      };
    },
    emit(event: VideoSourceEvent) {
      for (const listener of byEvent.get(event) ?? []) listener();
    },
    clear() {
      byEvent.clear();
    },
  };
}

/**
 * Puts a source's element into the stage as its first child. The player draws in the same stage (the
 * play cover of a paused file), and of two children laid over each other the later one is painted on
 * top: the video comes first, so a press on the middle of the stage reaches the cover and not the
 * video. Every source places its element through this one function.
 */
function placeUnder(stage: HTMLElement, media: HTMLElement): void {
  stage.prepend(media);
}

/** What a viewer asked of a service that was not ready yet, carried out in this order once it is. */
interface Asked {
  muted?: boolean;
  seek?: number;
  playing?: boolean;
}

/**
 * The language the screen around `element` is drawn in, as the document says it (`<html lang>`), or
 * undefined for a document that says none.
 */
function screenLanguage(element: HTMLElement): string | undefined {
  return element.ownerDocument.documentElement.lang || undefined;
}

/** `HTMLMediaElement.HAVE_FUTURE_DATA`: from here on the element holds a picture to go on with. */
const HAVE_FUTURE_DATA = 3;

/**
 * An uploaded file, played by the browser's own video element with none of its controls; `title`
 * names the element.
 */
export function fileSource(src: string, title?: string): VideoSourceAdapter {
  const events = listeners();
  let video: HTMLVideoElement | undefined;
  const forwarded: ReadonlyArray<readonly [string, VideoSourceEvent]> = [
    ["timeupdate", "time"],
    ["durationchange", "time"],
    ["play", "play"],
    ["pause", "pause"],
    ["ended", "ended"],
    ["ratechange", "rate"],
    ["error", "error"],
    // A stall plays nothing however long it lasts, and a move is no playback.
    ["waiting", "rebase"],
    ["seeking", "rebase"],
  ];
  const handlers = forwarded.map(([name, event]) => [name, () => events.emit(event)] as const);
  // The browser reports `progress` for bytes alone, before the length is known too, when `buffered` is
  // still empty: a file that comes slowly is told from one that stopped by it.
  let reports = 0;
  const cameMore = () => void (reports += 1);
  // The browser's own menu would offer to save the file.
  const noMenu = (event: Event) => event.preventDefault();
  return {
    load(element) {
      const created = element.ownerDocument.createElement("video");
      created.setAttribute("src", src);
      created.setAttribute("controlslist", "nodownload noplaybackrate");
      if (title) created.setAttribute("aria-label", title);
      created.preload = "metadata";
      created.playsInline = true;
      created.disablePictureInPicture = true;
      for (const [name, handler] of handlers) created.addEventListener(name, handler);
      created.addEventListener("progress", cameMore);
      created.addEventListener("contextmenu", noMenu);
      placeUnder(element, created);
      video = created;
    },
    play() {
      // A refused start (a browser that blocks playback with sound) leaves the element paused, which
      // its own `pause` state already says; the rejection carries nothing more to draw.
      video?.play().catch(() => undefined);
    },
    pause() {
      video?.pause();
    },
    seek(seconds) {
      if (video) video.currentTime = seconds;
    },
    setMuted(muted) {
      if (video) video.muted = muted;
    },
    position: () => video?.currentTime ?? 0,
    duration: () => video?.duration ?? Number.NaN,
    rate: () => video?.playbackRate ?? 1,
    data() {
      if (!video) return { waiting: false, received: reports };
      const { buffered } = video;
      const end = buffered.length > 0 ? buffered.end(buffered.length - 1) : 0;
      return { waiting: !video.paused && !video.ended && video.readyState < HAVE_FUTURE_DATA, received: reports + end };
    },
    setRate(rate) {
      if (video) video.playbackRate = rate;
    },
    on: events.on,
    destroy() {
      events.clear();
      if (!video) return;
      for (const [name, handler] of handlers) video.removeEventListener(name, handler);
      video.removeEventListener("progress", cameMore);
      video.removeEventListener("contextmenu", noMenu);
      video.pause();
      // Without a source and a fresh load the element would keep the connection to the file open.
      video.removeAttribute("src");
      video.load();
      video.remove();
      video = undefined;
    },
  };
}

/** The part of a YouTube IFrame API player the source uses. */
export interface YouTubePlayerLike {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  /** Loads a video's thumbnail and holds it until `playVideo`, which starts it at `startSeconds`. */
  cueVideoById(options: { videoId: string; startSeconds?: number }): void;
  mute(): void;
  unMute(): void;
  getCurrentTime(): number;
  /** 0 until the video's metadata has arrived. */
  getDuration(): number;
  getPlaybackRate(): number;
  setPlaybackRate(rate: number): void;
  /** The address of the video the frame holds now (`…watch?v=<id>`). */
  getVideoUrl(): string;
  /** The id of the video the frame holds now; the API answers it without documenting it. */
  getVideoData?(): { video_id?: string };
  destroy(): void;
}

/** The options a YouTube player is built with. */
export interface YouTubePlayerOptions {
  videoId: string;
  width: string;
  height: string;
  /** `hl` is the language of YouTube's own words, `cc_lang_pref` that of the captions. */
  playerVars: { controls: 0; disablekb: 1; fs: 0; rel: 0; playsinline: 1; origin: string; hl?: string; cc_lang_pref?: string };
  events: {
    onReady: () => void;
    /** -1 unstarted, 0 ended, 1 playing, 2 paused, 3 buffering, 5 cued. */
    onStateChange: (event: { data: number }) => void;
    onPlaybackRateChange: () => void;
    onError: (event: { data: number }) => void;
  };
}

/** The part of the IFrame API (`window.YT`) the source uses. */
export interface YouTubeApi {
  Player: new (element: HTMLElement, options: YouTubePlayerOptions) => YouTubePlayerLike;
}

/** What loads the IFrame API: {@link loadYouTubeApi} on a page, a stand-in in a test. */
export type YouTubeLoader = () => Promise<YouTubeApi>;

/** The address of the IFrame API script; the page's `script-src` has to allow `https://www.youtube.com`. */
export const YOUTUBE_API_SCRIPT = "https://www.youtube.com/iframe_api";

/** How often a YouTube source reports its position: the API has no event for it. */
export const YOUTUBE_TIME_INTERVAL_MS = 250;

/**
 * How long each of the API's two scripts may take, in milliseconds, before the API counts as one that
 * cannot be loaded. The script a page adds only adds a second one, and where that one is refused or
 * never comes nothing says so: the page gets no event and no call. It is the limit the visitor portal
 * gives any read, since on a slow phone a script of this size takes longer than a few seconds.
 */
export const YOUTUBE_API_WAIT_MS = 15_000;

interface YouTubeWindow {
  YT?: Partial<YouTubeApi>;
  onYouTubeIframeAPIReady?: () => void;
}

let youtubeApi: Promise<YouTubeApi> | undefined;

/**
 * Loads the IFrame API once per page: an API the page already holds is answered at once; otherwise
 * the first call adds its script, and every call answers the same promise, settled when the API calls
 * `onYouTubeIframeAPIReady`. A script that cannot be loaded rejects it, and so does an API that did not
 * call within {@link YOUTUBE_API_WAIT_MS}; the next player to open adds the script again. An API that
 * arrives after that is the page's own, and is answered to that player at once.
 */
export function loadYouTubeApi(): Promise<YouTubeApi> {
  const page = window as unknown as YouTubeWindow;
  if (page.YT?.Player) return Promise.resolve(page.YT as YouTubeApi);
  if (youtubeApi) return youtubeApi;
  youtubeApi = new Promise<YouTubeApi>((resolve, reject) => {
    const script = document.createElement("script");
    let wait: ReturnType<typeof setTimeout> | undefined;
    const fail = () => {
      clearTimeout(wait);
      script.remove();
      // The script adds its second one only to a page without a `YT`, which the first try left half made.
      page.YT = undefined;
      youtubeApi = undefined;
      reject(new Error(`The YouTube IFrame API could not be loaded from ${YOUTUBE_API_SCRIPT}`));
    };
    const waitOn = () => {
      clearTimeout(wait);
      wait = setTimeout(fail, YOUTUBE_API_WAIT_MS);
    };
    const earlier = page.onYouTubeIframeAPIReady;
    page.onYouTubeIframeAPIReady = () => {
      clearTimeout(wait);
      earlier?.();
      resolve(page.YT as YouTubeApi);
    };
    script.src = YOUTUBE_API_SCRIPT;
    script.async = true;
    script.addEventListener("load", waitOn);
    script.addEventListener("error", fail);
    document.head.append(script);
    waitOn();
  });
  return youtubeApi;
}

/** The id of the video a YouTube frame holds now, from its video data or else its address. */
function heldVideoId(player: YouTubePlayerLike): string | undefined {
  const fromData = player.getVideoData?.().video_id;
  if (fromData) return fromData;
  return /[?&]v=([^&#]+)/.exec(player.getVideoUrl())?.[1];
}

/**
 * A YouTube video with YouTube's controls, keyboard, full screen button and related videos turned
 * off, reporting its position every {@link YOUTUBE_TIME_INTERVAL_MS}. Nothing may be drawn over a
 * YouTube player, so the player's dock stands below it.
 *
 * A move made before the video first plays cues it at that point instead of seeking: the IFrame API
 * starts a video that has not played yet when it is sought, so a course opened at its stored
 * position would play by itself. Until it plays, the position is the cued point.
 *
 * The position and the length are read only while the frame holds `videoId`: once it holds another
 * video (one the frame moved to by itself), the source pauses it, reports `error` once and reports
 * nothing more, keeping the last position and length of its own video.
 */
export function youtubeSource(videoId: string, load: YouTubeLoader = loadYouTubeApi): VideoSourceAdapter {
  const events = listeners();
  const asked: Asked = {};
  let player: YouTubePlayerLike | undefined;
  let ready = false;
  let gone = false;
  let ticker: ReturnType<typeof setInterval> | undefined;
  let holder: HTMLElement | undefined;
  let strayed = false;
  let ownAt = 0;
  let ownLength = Number.NaN;
  // The point the frame is cued at, until the video first plays; the frame reports 0 meanwhile.
  let cuedAt: number | undefined;
  // Whether the video has played, or was told to: from then on a move is a seek.
  let starting = false;

  /** Moves the frame to `seconds`: cued while the video has not been told to play, sought after. */
  const moveTo = (built: YouTubePlayerLike, seconds: number) => {
    if (starting) {
      built.seekTo(seconds, true);
      return;
    }
    built.cueVideoById({ videoId, startSeconds: seconds });
    cuedAt = seconds;
  };

  /** Whether the frame still holds its own video; the first time it does not, stops and says so. */
  const holdsOwn = (built: YouTubePlayerLike) => {
    if (strayed) return false;
    const held = heldVideoId(built);
    if (held !== undefined && held !== videoId) {
      strayed = true;
      if (ticker !== undefined) clearInterval(ticker);
      built.pauseVideo();
      events.emit("error");
      return false;
    }
    ownAt = built.getCurrentTime();
    const length = built.getDuration();
    if (length > 0) ownLength = length;
    return true;
  };

  const onReady = (built: YouTubePlayerLike) => {
    if (gone) return;
    ready = true;
    if (asked.muted === true) built.mute();
    else if (asked.muted === false) built.unMute();
    if (asked.playing === true) starting = true;
    if (asked.seek !== undefined) moveTo(built, asked.seek);
    if (asked.playing === true) built.playVideo();
    events.emit("ready");
    ticker = setInterval(() => {
      if (holdsOwn(built)) events.emit("time");
    }, YOUTUBE_TIME_INTERVAL_MS);
  };
  const live = () => (ready && !gone && !strayed ? player : undefined);

  return {
    load(element) {
      holder = element.ownerDocument.createElement("div");
      placeUnder(element, holder);
      const target = holder;
      // The words YouTube draws in its frame and the captions it picks follow the screen's language;
      // told none, it follows the browser's account or the place the page is opened from.
      const language = screenLanguage(element);
      const spoken = language === undefined ? {} : { hl: language, cc_lang_pref: language.split("-")[0] };
      load().then(
        (api) => {
          if (gone) return;
          const built: YouTubePlayerLike = new api.Player(target, {
            videoId,
            width: "100%",
            height: "100%",
            playerVars: { controls: 0, disablekb: 1, fs: 0, rel: 0, playsinline: 1, origin: window.location.origin, ...spoken },
            events: {
              onReady: () => onReady(built),
              onStateChange: ({ data }) => {
                if (!holdsOwn(built)) return;
                if (data === 1) {
                  starting = true;
                  cuedAt = undefined;
                  events.emit("play");
                } else if (data === 2) events.emit("pause");
                else if (data === 0) events.emit("ended");
              },
              onPlaybackRateChange: () => {
                if (holdsOwn(built)) events.emit("rate");
              },
              onError: () => {
                if (!strayed) events.emit("error");
              },
            },
          });
          player = built;
        },
        () => {
          if (!gone) events.emit("error");
        },
      );
    },
    play() {
      const current = live();
      if (!current) {
        asked.playing = true;
        return;
      }
      starting = true;
      current.playVideo();
    },
    pause() {
      const current = live();
      if (current) current.pauseVideo();
      else asked.playing = false;
    },
    seek(seconds) {
      const current = live();
      if (current) moveTo(current, seconds);
      else asked.seek = seconds;
    },
    setMuted(muted) {
      const current = live();
      if (!current) asked.muted = muted;
      else if (muted) current.mute();
      else current.unMute();
    },
    position() {
      const current = live();
      if (current) return cuedAt ?? current.getCurrentTime();
      return strayed ? ownAt : (asked.seek ?? 0);
    },
    duration() {
      const current = live();
      if (!current) return strayed ? ownLength : Number.NaN;
      const length = current.getDuration();
      return length > 0 ? length : Number.NaN;
    },
    rate: () => live()?.getPlaybackRate() ?? 1,
    ready: () => ready,
    setRate(rate) {
      live()?.setPlaybackRate(rate);
    },
    on: events.on,
    destroy() {
      gone = true;
      events.clear();
      if (ticker !== undefined) clearInterval(ticker);
      player?.destroy();
      holder?.remove();
    },
  };
}

/** The part of a Vimeo SDK player the source uses. */
export type VimeoPlayerLike = Pick<VimeoPlayer, "on" | "getDuration" | "play" | "pause" | "setCurrentTime" | "setMuted" | "setPlaybackRate" | "destroy">;

/**
 * What builds a Vimeo player on the frame the source made: the SDK on a page, a stand-in in a test.
 * It answers the player once it is ready, and rejects when it never gets ready.
 */
export type VimeoFactory = (frame: HTMLIFrameElement) => Promise<VimeoPlayerLike>;

/**
 * Builds a player with `@vimeo/player`, loaded the first time a Vimeo video opens, on a frame the
 * source already made: given a frame, the SDK asks Vimeo's oEmbed address for nothing, so a page
 * whose `connect-src` names no Vimeo host still plays it. A player that never gets ready rejects.
 */
export const createVimeoPlayer: VimeoFactory = async (frame) => {
  const { default: Player } = await import("@vimeo/player");
  const player = new Player(frame);
  await player.ready();
  return player;
};

/**
 * The address of a Vimeo video's player with Vimeo's controls, keyboard, picture-in-picture and speed
 * menu turned off, with the `hash` of an unlisted video.
 */
export function vimeoPlayerAddress(videoId: string, hash?: string): string {
  const address = new URL(`https://player.vimeo.com/video/${encodeURIComponent(videoId)}`);
  if (hash) address.searchParams.set("h", hash);
  for (const [name, value] of [["controls", "0"], ["keyboard", "0"], ["playsinline", "1"], ["pip", "0"], ["speed", "0"]]) {
    address.searchParams.set(name, value);
  }
  return address.toString();
}

// A call the SDK refuses (a start the browser blocks) changes nothing the player draws: the SDK's
// own events report what did happen.
const refusedChangesNothing = () => undefined;

/** The names Vimeo gives a video this page may not show. */
const VIMEO_WITHHELD: readonly string[] = ["PasswordError", "PrivacyError"];
/** The names of a start the browser held back, or that another command overtook: the video still stands. */
const VIMEO_START_HELD: readonly string[] = ["NotAllowedError", "AbortError"];

/**
 * Whether an `error` of a Vimeo player says that the video cannot be shown. Vimeo reports the refusal of a command as
 * the same event, with the command's name beside it (`method`): a start the browser held back leaves the video where
 * it was, for the viewer to press again, and a move or a volume the player refused stops nothing. Told as failures,
 * they had a video loaded again that could be played.
 */
function vimeoFailed({ method, name = "" }: { readonly method?: string; readonly name?: string } = {}): boolean {
  if (!method || VIMEO_WITHHELD.includes(name)) return true;
  return method === "play" && !VIMEO_START_HELD.includes(name);
}

/**
 * A Vimeo video with Vimeo's controls, keyboard, picture-in-picture and speed menu turned off, in a
 * frame the source makes itself ({@link vimeoPlayerAddress}). An unlisted video is opened with its
 * `hash`. A player that never gets ready reports `error`, and a refused command alone does not. Vimeo
 * honours `controls: false` only for a video whose owner's plan allows it; elsewhere its own bar shows,
 * and a move made there is held to what was watched by the player as any other. The frame is named
 * `title`, or by the service's name while none is given: a frame without a name is read as a bare 「frame」.
 */
export function vimeoSource(videoId: string, hash?: string, create: VimeoFactory = createVimeoPlayer, title?: string): VideoSourceAdapter {
  const events = listeners();
  const asked: Asked = {};
  let player: VimeoPlayerLike | undefined;
  let gone = false;
  let at = 0;
  let length = Number.NaN;
  let speed = 1;
  let holder: HTMLElement | undefined;

  const read = (data: { seconds: number; duration: number }) => {
    at = data.seconds;
    if (data.duration > 0) length = data.duration;
  };
  const live = () => (gone ? undefined : player);

  return {
    load(element) {
      const frame = element.ownerDocument.createElement("iframe");
      frame.src = vimeoPlayerAddress(videoId, hash);
      frame.title = title || "Vimeo";
      // `encrypted-media` lets a protected video start in this frame: without it the SDK answers the
      // frame's `drminitfailed` by adding it and reloading the frame, which forgets the player's events.
      frame.setAttribute("allow", "autoplay; fullscreen; encrypted-media");
      frame.setAttribute("frameborder", "0");
      frame.style.width = "100%";
      frame.style.height = "100%";
      frame.style.border = "0";
      placeUnder(element, frame);
      holder = frame;
      create(frame).then(
        (built) => {
          if (gone) {
            built.destroy().catch(refusedChangesNothing);
            return;
          }
          player = built;
          events.emit("ready");
          built.on("timeupdate", (data) => {
            read(data);
            events.emit("time");
          });
          // A move made in Vimeo's frame is no playback: counting starts again where it landed.
          built.on("seeked", (data) => {
            read(data);
            events.emit("rebase");
            events.emit("time");
          });
          built.on("play", () => events.emit("play"));
          built.on("pause", () => events.emit("pause"));
          built.on("ended", (data) => {
            read(data);
            events.emit("ended");
          });
          built.on("playbackratechange", (data) => {
            speed = data.playbackRate;
            events.emit("rate");
          });
          built.on("error", (data) => {
            if (vimeoFailed(data)) events.emit("error");
          });
          // The length is known before the first play, so a returning viewer's share shows at once.
          built.getDuration().then((seconds) => {
            if (gone || !(seconds > 0)) return;
            length = seconds;
            events.emit("time");
          }, refusedChangesNothing);
          if (asked.muted !== undefined) built.setMuted(asked.muted).catch(refusedChangesNothing);
          if (asked.seek !== undefined) built.setCurrentTime(asked.seek).catch(refusedChangesNothing);
          if (asked.playing === true) built.play().catch(refusedChangesNothing);
        },
        () => {
          if (!gone) events.emit("error");
        },
      );
    },
    play() {
      const current = live();
      if (current) current.play().catch(refusedChangesNothing);
      else asked.playing = true;
    },
    pause() {
      const current = live();
      if (current) current.pause().catch(refusedChangesNothing);
      else asked.playing = false;
    },
    seek(seconds) {
      at = seconds;
      const current = live();
      if (current) current.setCurrentTime(seconds).catch(refusedChangesNothing);
      else asked.seek = seconds;
    },
    setMuted(muted) {
      const current = live();
      if (current) current.setMuted(muted).catch(refusedChangesNothing);
      else asked.muted = muted;
    },
    position: () => at,
    duration: () => length,
    rate: () => speed,
    ready: () => player !== undefined,
    setRate(rate) {
      speed = rate;
      live()?.setPlaybackRate(rate).catch(refusedChangesNothing);
    },
    on: events.on,
    destroy() {
      gone = true;
      events.clear();
      player?.destroy().catch(refusedChangesNothing);
      holder?.remove();
    },
  };
}

/**
 * The source of `source`: the file in a video element, or the service's player. `title` is what the
 * video is called; YouTube names its own frame by the video's title.
 */
export function createVideoSource(source: SiteVideoSource, title?: string): VideoSourceAdapter {
  switch (source.kind) {
    case "file":
      return fileSource(source.src, title);
    case "youtube":
      return youtubeSource(source.videoId);
    case "vimeo":
      return vimeoSource(source.videoId, source.hash, createVimeoPlayer, title);
  }
}
