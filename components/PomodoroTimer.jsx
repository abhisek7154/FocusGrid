import { useCallback, useEffect, useMemo, useState } from "react";

const STATS_STORAGE_KEY = "focusgrid.pomodoro.stats";

const createTodayKey = () => {
  return new Date().toLocaleDateString("en-CA");
};

const createEmptyStats = (dateKey) => ({
  date: dateKey,
  pomodorosCompleted: 0,
  breaksCompleted: 0
});

const normalizeStats = (rawStats, todayKey) => {
  if (!rawStats || typeof rawStats !== "object") {
    return createEmptyStats(todayKey);
  }

  if (rawStats.date !== todayKey) {
    return createEmptyStats(todayKey);
  }

  return {
    date: todayKey,
    pomodorosCompleted: Number.isFinite(rawStats.pomodorosCompleted)
      ? Math.max(0, Math.floor(rawStats.pomodorosCompleted))
      : 0,
    breaksCompleted: Number.isFinite(rawStats.breaksCompleted)
      ? Math.max(0, Math.floor(rawStats.breaksCompleted))
      : 0
  };
};

const wait = (milliseconds) =>
  new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });

const getModeDurationSeconds = (mode, focusMinutes, breakMinutes) => {
  if (mode === "focus") return focusMinutes * 60;
  if (mode === "shortBreak") return breakMinutes * 60;
  return breakMinutes * 3 * 60;
};

export default function PomodoroTimer({
  focusMinutes,
  breakMinutes,
  autoSwitch,
  soundEnabled,
  soundVolume,
  beepCount,
  useGlass = false,
  glassContrast = "normal"
}) {
  const [mode, setMode] = useState("focus");
  const [secondsLeft, setSecondsLeft] = useState(() =>
    getModeDurationSeconds("focus", focusMinutes, breakMinutes)
  );
  const [isRunning, setIsRunning] = useState(false);
  const [dailyStats, setDailyStats] = useState(() => createEmptyStats(createTodayKey()));
  const [hasLoadedStats, setHasLoadedStats] = useState(false);

  useEffect(() => {
    const todayKey = createTodayKey();
    const savedStats = localStorage.getItem(STATS_STORAGE_KEY);

    if (savedStats) {
      try {
        setDailyStats(normalizeStats(JSON.parse(savedStats), todayKey));
      } catch {
        setDailyStats(createEmptyStats(todayKey));
      }
    } else {
      setDailyStats(createEmptyStats(todayKey));
    }

    setHasLoadedStats(true);
  }, []);

  useEffect(() => {
    if (!hasLoadedStats) return;

    localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(dailyStats));
  }, [dailyStats, hasLoadedStats]);

  useEffect(() => {
    if (isRunning) return;
    setSecondsLeft(getModeDurationSeconds(mode, focusMinutes, breakMinutes));
  }, [focusMinutes, breakMinutes, mode, isRunning]);

  const playBeep = useCallback(
    (volumeMultiplier = 1) =>
      new Promise((resolve) => {
        if (!soundEnabled || soundVolume <= 0) {
          resolve();
          return;
        }

        const beepAudio = new Audio("/beep.wav");
        beepAudio.volume = Math.min(1, Math.max(0, (soundVolume / 100) * volumeMultiplier));
        beepAudio.onended = () => resolve();
        beepAudio.onerror = () => resolve();
        beepAudio.play().catch(() => resolve());
      }),
    [soundEnabled, soundVolume]
  );

  const playClickSound = useCallback(() => {
    void playBeep(0.45);
  }, [playBeep]);

  const playBeepSequence = useCallback(async () => {
    const safeBeeps = Math.min(10, Math.max(1, beepCount));

    for (let index = 0; index < safeBeeps; index += 1) {
      await playBeep(1);
      await wait(120);
    }
  }, [beepCount, playBeep]);

  const incrementCompletedCount = useCallback((completedMode) => {
    setDailyStats((previousStats) => {
      const todayKey = createTodayKey();
      const baseStats =
        previousStats.date === todayKey ? previousStats : createEmptyStats(todayKey);

      if (completedMode === "focus") {
        return {
          ...baseStats,
          pomodorosCompleted: baseStats.pomodorosCompleted + 1
        };
      }

      return {
        ...baseStats,
        breaksCompleted: baseStats.breaksCompleted + 1
      };
    });
  }, []);

  useEffect(() => {
    if (!isRunning) return;

    const intervalId = setInterval(() => {
      setSecondsLeft((currentSeconds) => {
        if (currentSeconds <= 1) {
          const completedMode = mode;
          const nextMode = completedMode === "focus" ? "shortBreak" : "focus";
          const nextSeconds = getModeDurationSeconds(nextMode, focusMinutes, breakMinutes);

          incrementCompletedCount(completedMode === "focus" ? "focus" : "break");
          void playBeepSequence();

          setMode(nextMode);
          if (!autoSwitch) {
            setIsRunning(false);
          }

          return nextSeconds;
        }

        return currentSeconds - 1;
      });
    }, 1000);

    return () => clearInterval(intervalId);
  }, [
    isRunning,
    mode,
    focusMinutes,
    breakMinutes,
    autoSwitch,
    incrementCompletedCount,
    playBeepSequence
  ]);

  const displayTime = useMemo(() => {
    const minutes = Math.floor(secondsLeft / 60);
    const seconds = secondsLeft % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }, [secondsLeft]);

  const startTimer = () => {
    playClickSound();
    setIsRunning(true);
  };

  const resetTimer = () => {
    playClickSound();
    setIsRunning(false);
    setMode("focus");
    setSecondsLeft(getModeDurationSeconds("focus", focusMinutes, breakMinutes));
  };

  const changeMode = (nextMode) => {
    playClickSound();
    setIsRunning(false);
    setMode(nextMode);
    setSecondsLeft(getModeDurationSeconds(nextMode, focusMinutes, breakMinutes));
  };

  const isStrongGlass = glassContrast === "strong";

  const modeSelectorClass = useGlass
    ? isStrongGlass
      ? "inline-flex items-center gap-1 rounded-2xl border border-white/85 bg-white/60 p-1 backdrop-blur-md"
      : "inline-flex items-center gap-1 rounded-2xl border border-white/35 bg-black/20 p-1 backdrop-blur-md"
    : "inline-flex items-center gap-1 rounded-2xl border border-gray-200 bg-white/90 p-1";

  const modeButtonBase = "rounded-xl px-5 py-2 text-sm font-semibold transition";
  const getModeButtonClass = (targetMode) => {
    if (targetMode === mode) {
      return useGlass
        ? isStrongGlass
          ? `${modeButtonBase} bg-white text-gray-900 shadow-sm`
          : `${modeButtonBase} bg-white/95 text-gray-900 shadow-sm`
        : `${modeButtonBase} bg-white text-gray-900 shadow-sm`;
    }

    return useGlass
      ? isStrongGlass
        ? `${modeButtonBase} text-gray-700 hover:bg-white/50`
        : `${modeButtonBase} text-white/90 hover:bg-white/15`
      : `${modeButtonBase} text-gray-600 hover:bg-gray-100`;
  };

  const timerTextClass = useGlass
    ? isStrongGlass
      ? "text-[clamp(5rem,12vw,8rem)] font-black tracking-tight text-gray-900 drop-shadow-[0_2px_16px_rgba(255,255,255,0.5)]"
      : "text-[clamp(5rem,12vw,8rem)] font-black tracking-tight text-white drop-shadow-[0_2px_20px_rgba(0,0,0,0.6)]"
    : "text-[clamp(5rem,12vw,8rem)] font-black tracking-tight text-gray-900";

  const primaryButtonClass = useGlass
    ? isStrongGlass
      ? "rounded-xl border border-white/85 bg-white/80 px-8 py-2 text-2xl font-semibold text-gray-900 shadow-sm backdrop-blur-md transition hover:bg-white"
      : "rounded-xl border border-white/45 bg-white/22 px-8 py-2 text-2xl font-semibold text-white backdrop-blur-md transition hover:bg-white/30"
    : "rounded-xl border border-gray-300 bg-white px-8 py-2 text-2xl font-semibold text-gray-900 shadow-sm transition hover:bg-gray-100";

  const secondaryButtonClass = useGlass
    ? isStrongGlass
      ? "rounded-xl border border-white/85 bg-white/55 px-8 py-2 text-2xl font-semibold text-gray-900 backdrop-blur-md transition hover:bg-white/75"
      : "rounded-xl border border-white/45 bg-white/14 px-8 py-2 text-2xl font-semibold text-white backdrop-blur-md transition hover:bg-white/22"
    : "rounded-xl border border-gray-300 bg-white px-8 py-2 text-2xl font-semibold text-gray-900 shadow-sm transition hover:bg-gray-100";

  return (
    <section className="flex w-full flex-col items-center text-center">
      {/* Minimal floating mode selector, no outer card container. */}
      <div className={modeSelectorClass}>
        <button type="button" onClick={() => changeMode("focus")} className={getModeButtonClass("focus")}>
          Pomodoro
        </button>
        <button
          type="button"
          onClick={() => changeMode("shortBreak")}
          className={getModeButtonClass("shortBreak")}
        >
          Short Break
        </button>
        <button
          type="button"
          onClick={() => changeMode("longBreak")}
          className={getModeButtonClass("longBreak")}
        >
          Long Break
        </button>
      </div>

      <div className="mt-4">
        <span className={timerTextClass}>{displayTime}</span>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <button type="button" onClick={startTimer} className={primaryButtonClass}>
          Start
        </button>
        <button type="button" onClick={resetTimer} className={secondaryButtonClass}>
          Reset
        </button>
      </div>
    </section>
  );
}
