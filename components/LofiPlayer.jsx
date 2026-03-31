"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const LOFI_STREAM_URL = "https://ice2.somafm.com/groovesalad-128-mp3";
const LOFI_METADATA_URL = "https://somafm.com/channels.json";
const LOFI_CHANNEL_ID = "groovesalad";
const LOFI_GIF_URL =
  "https://media4.giphy.com/media/v1.Y2lkPTc5MGI3NjExdmY2b2RjYTNyemtkMXFmMmdqcW13ZnNxN2s5bmFlajh4c2V5NzZpMSZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/ssq8oGi0pPO5rMLrEV/giphy.gif";

export default function LofiPlayer({ useGlass = false, glassContrast = "normal" }) {
  const audioRef = useRef(null);
  const shouldKeepPlayingRef = useRef(false);
  const reconnectTimeoutRef = useRef(null);
  const reconnectDelayRef = useRef(1200);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(60);
  const [isMuted, setIsMuted] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [nowPlayingText, setNowPlayingText] = useState("Lofi Radio");

  const isStrongGlass = glassContrast === "strong";

  const barClass = useGlass
    ? isStrongGlass
      ? "w-full rounded-xl border border-white/85 bg-white/74 p-2.5 shadow-sm backdrop-blur-md md:shadow-md"
      : "w-full rounded-xl border border-white/45 bg-white/24 p-2.5 shadow-sm backdrop-blur-md md:shadow-md"
    : "w-full rounded-xl border border-gray-200 bg-white p-2.5 shadow-sm md:shadow-md";

  const titleClass = useGlass
    ? isStrongGlass
      ? "text-sm font-semibold text-gray-900"
      : "text-sm font-semibold text-white"
    : "text-sm font-semibold text-gray-900";

  const helperClass = useGlass
    ? isStrongGlass
      ? "text-xs text-gray-700"
      : "text-xs text-white/85"
    : "text-xs text-gray-600";

  const playButtonClass = useGlass
    ? isStrongGlass
      ? "h-10 w-10 rounded-full bg-blue-600 p-2 text-white transition hover:bg-blue-700"
      : "h-10 w-10 rounded-full bg-sky-300 p-2 text-slate-900 transition hover:bg-sky-200"
    : "h-10 w-10 rounded-full bg-blue-600 p-2 text-white transition hover:bg-blue-700";

  const iconButtonClass = useGlass
    ? isStrongGlass
      ? "h-10 w-10 rounded-md border border-white/90 bg-white/85 p-1.5 text-gray-800 transition hover:bg-white"
      : "h-10 w-10 rounded-md border border-white/60 bg-white/30 p-1.5 text-white transition hover:bg-white/40"
    : "h-10 w-10 rounded-md border border-gray-300 bg-white p-1.5 text-gray-700 transition hover:bg-gray-100";

  const pillClass = useGlass
    ? isStrongGlass
      ? "rounded-full bg-white/85 px-3 py-1 text-xs font-semibold text-gray-800"
      : "rounded-full bg-white/28 px-3 py-1 text-xs font-semibold text-white"
    : "rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700";

  const sliderClass = useGlass
    ? isStrongGlass
      ? "h-1.5 w-full max-w-[180px] accent-blue-600 md:w-28"
      : "h-1.5 w-full max-w-[180px] accent-sky-300 md:w-28"
    : "h-1.5 w-full max-w-[180px] accent-blue-600 md:w-28";

  const progressTrackClass = useGlass
    ? isStrongGlass
      ? "mt-1 h-1.5 w-full max-w-[380px] overflow-hidden rounded-full bg-white/55"
      : "mt-1 h-1.5 w-full max-w-[380px] overflow-hidden rounded-full bg-white/28"
    : "mt-1 h-1.5 w-full max-w-[380px] overflow-hidden rounded-full bg-gray-200";

  const progressFillClass = useGlass
    ? "h-full rounded-full bg-gradient-to-r from-sky-200 to-emerald-200 transition-all duration-500"
    : "h-full rounded-full bg-blue-600 transition-all duration-500";

  const gifFrameClass = useGlass
    ? isStrongGlass
      ? "h-10 w-10 shrink-0 overflow-hidden rounded-md border border-white/90 bg-white/80"
      : "h-10 w-10 shrink-0 overflow-hidden rounded-md border border-white/60 bg-white/25"
    : "h-10 w-10 shrink-0 overflow-hidden rounded-md border border-gray-300 bg-white";

  const statusClass = useGlass
    ? isStrongGlass
      ? "rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-700"
      : "rounded-full bg-white/30 px-2 py-0.5 text-xs font-semibold text-white"
    : "rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-700";

  const clearReconnectTimer = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
  }, []);

  const scheduleReconnect = useCallback(() => {
    if (!shouldKeepPlayingRef.current) return;

    clearReconnectTimer();

    reconnectTimeoutRef.current = setTimeout(async () => {
      const audio = audioRef.current;
      if (!audio || !shouldKeepPlayingRef.current) return;

      audio.volume = volume / 100;
      audio.muted = isMuted;

      try {
        // Reloading helps recover live stream interruptions from buffering/network stalls.
        audio.load();
        await audio.play();
        reconnectDelayRef.current = 1200;
        setIsPlaying(true);
        setErrorMessage("");
      } catch {
        setIsPlaying(false);
        setErrorMessage("Reconnecting stream...");
        reconnectDelayRef.current = Math.min(reconnectDelayRef.current + 1200, 8000);
        scheduleReconnect();
      }
    }, reconnectDelayRef.current);
  }, [clearReconnectTimer, volume, isMuted]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleRecovered = () => {
      if (!shouldKeepPlayingRef.current) return;
      clearReconnectTimer();
      reconnectDelayRef.current = 1200;
      setIsPlaying(true);
      setErrorMessage("");
    };

    const handleInterrupted = () => {
      if (!shouldKeepPlayingRef.current) return;
      setIsPlaying(false);
      setErrorMessage("Reconnecting stream...");
      scheduleReconnect();
    };

    audio.addEventListener("playing", handleRecovered);
    audio.addEventListener("stalled", handleInterrupted);
    audio.addEventListener("ended", handleInterrupted);
    audio.addEventListener("error", handleInterrupted);
    audio.addEventListener("abort", handleInterrupted);
    audio.addEventListener("emptied", handleInterrupted);
    audio.addEventListener("pause", handleInterrupted);

    return () => {
      audio.removeEventListener("playing", handleRecovered);
      audio.removeEventListener("stalled", handleInterrupted);
      audio.removeEventListener("ended", handleInterrupted);
      audio.removeEventListener("error", handleInterrupted);
      audio.removeEventListener("abort", handleInterrupted);
      audio.removeEventListener("emptied", handleInterrupted);
      audio.removeEventListener("pause", handleInterrupted);
    };
  }, [clearReconnectTimer, scheduleReconnect]);

  useEffect(() => {
    return () => {
      shouldKeepPlayingRef.current = false;
      clearReconnectTimer();
    };
  }, [clearReconnectTimer]);

  const fetchNowPlaying = useCallback(async () => {
    try {
      const response = await fetch(LOFI_METADATA_URL, { cache: "no-store" });
      if (!response.ok) {
        setNowPlayingText("Lofi Radio");
        return;
      }

      const payload = await response.json();
      const channels = Array.isArray(payload?.channels) ? payload.channels : [];
      const currentChannel = channels.find((channel) => channel?.id === LOFI_CHANNEL_ID);
      const latestTrack = typeof currentChannel?.lastPlaying === "string"
        ? currentChannel.lastPlaying.trim()
        : "";

      setNowPlayingText(latestTrack || "Lofi Radio");
    } catch {
      setNowPlayingText("Lofi Radio");
    }
  }, []);

  useEffect(() => {
    fetchNowPlaying();

    // Poll every 12s to keep "Now Playing" fresh without over-fetching.
    const intervalId = setInterval(fetchNowPlaying, 12000);
    return () => clearInterval(intervalId);
  }, [fetchNowPlaying]);

  const togglePlayPause = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      shouldKeepPlayingRef.current = false;
      clearReconnectTimer();
      audio.pause();
      setIsPlaying(false);
      setErrorMessage("");
      return;
    }

    // Do not autoplay: playback starts only on user click.
    audio.volume = volume / 100;
    audio.muted = isMuted;
    setErrorMessage("");
    shouldKeepPlayingRef.current = true;
    reconnectDelayRef.current = 1200;

    try {
      await audio.play();
      setIsPlaying(true);
      clearReconnectTimer();
    } catch {
      setErrorMessage("Unable to start stream. Reconnecting...");
      setIsPlaying(false);
      scheduleReconnect();
    }
  };

  const toggleMute = () => {
    const audio = audioRef.current;
    if (!audio) return;

    const nextMuted = !isMuted;
    audio.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  const handleVolumeChange = (event) => {
    const nextVolume = Number(event.target.value);
    setVolume(nextVolume);

    const audio = audioRef.current;
    if (!audio) return;

    audio.volume = nextVolume / 100;
  };

  const nowPlayingLabel = `Now Playing: ${nowPlayingText || "Lofi Radio"}`;

  return (
    <section className={barClass}>
      <audio
        ref={audioRef}
        src={LOFI_STREAM_URL}
        preload="none"
        playsInline
        onError={() => {
          setIsPlaying(false);
          if (shouldKeepPlayingRef.current) {
            setErrorMessage("Reconnecting stream...");
            scheduleReconnect();
            return;
          }
          setErrorMessage("Stream unavailable right now.");
        }}
      />

      {/* Three-part horizontal bar layout: left info, center controls, right volume/media utility. */}
      <div className="flex w-full flex-col gap-3 md:flex-row md:items-center">
        <div className="flex w-full items-center gap-3 md:min-w-[210px] md:w-auto">
          <span className={pillClass}>Lofi</span>
          <div className="min-w-0">
            <p className={titleClass}>Lofi Radio</p>
            <p className={`${helperClass} break-words`}>{nowPlayingLabel}</p>
          </div>
        </div>

        <div className="flex w-full flex-col items-center justify-center md:min-w-[280px] md:flex-1">
          <div className="flex items-center">
            <button
              type="button"
              onClick={togglePlayPause}
              className={playButtonClass}
              aria-label={isPlaying ? "Pause lofi stream" : "Play lofi stream"}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                className="h-4 w-4"
                aria-hidden="true"
              >
                {isPlaying ? (
                  <>
                    <path d="M8 6v12" strokeLinecap="round" />
                    <path d="M16 6v12" strokeLinecap="round" />
                  </>
                ) : (
                  <path d="M8 6l10 6-10 6z" fill="currentColor" stroke="none" />
                )}
              </svg>
            </button>
          </div>

          <div className={progressTrackClass}>
            <div
              style={{ width: isPlaying ? "62%" : "34%" }}
              className={progressFillClass}
              aria-hidden="true"
            />
          </div>
        </div>

        <div className="flex w-full items-center justify-between gap-2 md:ml-auto md:min-w-[240px] md:w-auto md:justify-end">
          <button type="button" onClick={toggleMute} className={iconButtonClass} aria-label="Toggle mute">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-4 w-4"
            >
              {isMuted ? (
                <>
                  <path d="M11 5L6 9H3v6h3l5 4V5z" />
                  <path d="M23 9l-6 6" />
                  <path d="M17 9l6 6" />
                </>
              ) : (
                <>
                  <path d="M11 5L6 9H3v6h3l5 4V5z" />
                  <path d="M15.5 8.5a5 5 0 010 7" />
                  <path d="M18.5 6a8.5 8.5 0 010 12" />
                </>
              )}
            </svg>
          </button>

          <input
            type="range"
            min="0"
            max="100"
            value={volume}
            onChange={handleVolumeChange}
            className={sliderClass}
            aria-label="Lofi volume"
          />

          <div className={gifFrameClass}>
            <img
              src={LOFI_GIF_URL}
              alt="Lofi animation"
              className={`h-full w-full object-cover transition duration-500 ${
                isPlaying ? "opacity-100" : "opacity-60"
              }`}
            />
          </div>

          <span className={statusClass}>{isPlaying ? "Live" : "Paused"}</span>
        </div>
      </div>

      {errorMessage ? <p className={`mt-2 ${helperClass}`}>{errorMessage}</p> : null}
    </section>
  );
}
