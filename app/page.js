"use client";

import { useEffect, useMemo, useState } from "react";
import LofiPlayer from "../components/LofiPlayer";
import MatrixWidget from "../components/MatrixWidget";
import PomodoroTimer from "../components/PomodoroTimer";
import ProgressBar from "../components/ProgressBar";
import SettingsPanel from "../components/SettingsPanel";

const TASKS_STORAGE_KEY = "focusgrid.tasks";
const SETTINGS_STORAGE_KEY = "focusgrid.settings";

// Color palette per quadrant for a simple but colorful matrix.
const QUADRANTS = [
  {
    id: "ui",
    title: "Urgent & Important",
    subtitle: "Do first",
    accentClass: "border-rose-500",
    surfaceClass: "bg-rose-50",
    dotClass: "bg-rose-500",
    subtitleClass: "text-rose-700",
    buttonClass: "bg-rose-600 hover:bg-rose-700 text-white"
  },
  {
    id: "nui",
    title: "Not Urgent & Important",
    subtitle: "Schedule",
    accentClass: "border-blue-500",
    surfaceClass: "bg-blue-50",
    dotClass: "bg-blue-500",
    subtitleClass: "text-blue-700",
    buttonClass: "bg-blue-600 hover:bg-blue-700 text-white"
  },
  {
    id: "uni",
    title: "Urgent & Not Important",
    subtitle: "Delegate",
    accentClass: "border-amber-500",
    surfaceClass: "bg-amber-50",
    dotClass: "bg-amber-500",
    subtitleClass: "text-amber-700",
    buttonClass: "bg-amber-500 hover:bg-amber-600 text-white"
  },
  {
    id: "nuni",
    title: "Not Urgent & Not Important",
    subtitle: "Eliminate",
    accentClass: "border-emerald-500",
    surfaceClass: "bg-emerald-50",
    dotClass: "bg-emerald-500",
    subtitleClass: "text-emerald-700",
    buttonClass: "bg-emerald-600 hover:bg-emerald-700 text-white"
  }
];

const INITIAL_TASKS = {
  ui: [],
  nui: [],
  uni: [],
  nuni: []
};

const INITIAL_SETTINGS = {
  backgroundUrl: "",
  focusMinutes: 25,
  breakMinutes: 5,
  autoSwitch: true,
  soundEnabled: true,
  soundVolume: 70,
  beepCount: 3
};

const clampNumber = (rawValue, fallbackValue, minValue, maxValue) => {
  const parsedValue = Number.parseInt(rawValue, 10);
  if (Number.isNaN(parsedValue)) return fallbackValue;
  return Math.min(maxValue, Math.max(minValue, parsedValue));
};

const normalizeSettings = (rawSettings) => {
  const safeSettings = { ...INITIAL_SETTINGS, ...rawSettings };

  return {
    ...safeSettings,
    backgroundUrl: typeof safeSettings.backgroundUrl === "string" ? safeSettings.backgroundUrl : "",
    focusMinutes: clampNumber(safeSettings.focusMinutes, 25, 1, 120),
    breakMinutes: clampNumber(safeSettings.breakMinutes, 5, 1, 120),
    autoSwitch: Boolean(safeSettings.autoSwitch),
    soundEnabled: Boolean(safeSettings.soundEnabled),
    soundVolume: clampNumber(safeSettings.soundVolume, 70, 0, 100),
    beepCount: clampNumber(safeSettings.beepCount, 3, 1, 10)
  };
};

const isQuotaExceededError = (error) => {
  if (!error) return false;

  if (error instanceof DOMException) {
    return (
      error.name === "QuotaExceededError" ||
      error.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
      error.code === 22 ||
      error.code === 1014
    );
  }

  return false;
};

const estimateImageBrightness = (imageUrl) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.referrerPolicy = "no-referrer";

    image.onload = () => {
      try {
        const sampleWidth = 40;
        const sampleHeight = 40;
        const canvas = document.createElement("canvas");
        canvas.width = sampleWidth;
        canvas.height = sampleHeight;
        const context = canvas.getContext("2d");
        if (!context) {
          reject(new Error("Canvas context unavailable"));
          return;
        }

        context.drawImage(image, 0, 0, sampleWidth, sampleHeight);
        const data = context.getImageData(0, 0, sampleWidth, sampleHeight).data;

        let luminanceSum = 0;
        let count = 0;

        for (let index = 0; index < data.length; index += 4) {
          const red = data[index];
          const green = data[index + 1];
          const blue = data[index + 2];
          luminanceSum += red * 0.2126 + green * 0.7152 + blue * 0.0722;
          count += 1;
        }

        resolve(count === 0 ? 128 : luminanceSum / count);
      } catch {
        reject(new Error("Could not read image brightness"));
      }
    };

    image.onerror = () => reject(new Error("Image load failed"));
    image.src = imageUrl;
  });

export default function HomePage() {
  const [tasksByQuadrant, setTasksByQuadrant] = useState(INITIAL_TASKS);
  const [appSettings, setAppSettings] = useState(INITIAL_SETTINGS);
  const [hasLoadedTasks, setHasLoadedTasks] = useState(false);
  const [hasLoadedSettings, setHasLoadedSettings] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [highContrastGlass, setHighContrastGlass] = useState(false);
  const [settingsGearSpinTick, setSettingsGearSpinTick] = useState(0);

  useEffect(() => {
    const savedTasks = localStorage.getItem(TASKS_STORAGE_KEY);

    if (savedTasks) {
      try {
        const parsed = JSON.parse(savedTasks);
        setTasksByQuadrant({ ...INITIAL_TASKS, ...parsed });
      } catch {
        setTasksByQuadrant(INITIAL_TASKS);
      }
    }

    setHasLoadedTasks(true);
  }, []);

  useEffect(() => {
    if (!hasLoadedTasks) return;

    try {
      localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasksByQuadrant));
    } catch (error) {
      if (!isQuotaExceededError(error)) return;
      // Prevents runtime crash if browser storage is full.
      console.warn("FocusGrid: could not save tasks because localStorage quota was exceeded.");
    }
  }, [tasksByQuadrant, hasLoadedTasks]);

  useEffect(() => {
    const savedSettings = localStorage.getItem(SETTINGS_STORAGE_KEY);

    if (savedSettings) {
      try {
        const parsed = JSON.parse(savedSettings);
        setAppSettings(normalizeSettings(parsed));
      } catch {
        setAppSettings(INITIAL_SETTINGS);
      }
    }

    setHasLoadedSettings(true);
  }, []);

  useEffect(() => {
    if (!hasLoadedSettings) return;

    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(appSettings));
      return;
    } catch (error) {
      if (!isQuotaExceededError(error)) return;

      // Safety fallback: if a large uploaded image still exceeds quota, drop background only.
      if (!appSettings.backgroundUrl.startsWith("data:")) {
        console.warn("FocusGrid: localStorage quota exceeded while saving settings.");
        return;
      }

      const fallbackSettings = { ...appSettings, backgroundUrl: "" };

      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(fallbackSettings));
      } catch {
        // Ignore secondary storage failure to avoid interrupting UI.
      }

      setAppSettings((previousSettings) =>
        previousSettings.backgroundUrl
          ? normalizeSettings({ ...previousSettings, backgroundUrl: "" })
          : previousSettings
      );
    }
  }, [appSettings, hasLoadedSettings]);

  const updateSettings = (partialSettings) => {
    setAppSettings((previousSettings) =>
      normalizeSettings({ ...previousSettings, ...partialSettings })
    );
  };

  const addTask = (quadrantId, taskText) => {
    const cleanedText = taskText.trim();
    if (!cleanedText) return;

    const newTask = {
      id: Date.now(),
      text: cleanedText,
      completed: false
    };

    setTasksByQuadrant((previousTasks) => ({
      ...previousTasks,
      [quadrantId]: [...previousTasks[quadrantId], newTask]
    }));
  };

  const toggleTask = (quadrantId, taskId) => {
    setTasksByQuadrant((previousTasks) => ({
      ...previousTasks,
      [quadrantId]: previousTasks[quadrantId].map((task) =>
        task.id === taskId ? { ...task, completed: !task.completed } : task
      )
    }));
  };

  const clearAllTasks = () => {
    setTasksByQuadrant({
      ui: [],
      nui: [],
      uni: [],
      nuni: []
    });
  };

  const clearQuadrantTasks = (quadrantId) => {
    setTasksByQuadrant((previousTasks) => ({
      ...previousTasks,
      [quadrantId]: []
    }));
  };

  const totalTasks = useMemo(
    () => Object.values(tasksByQuadrant).reduce((sum, quadrantTasks) => sum + quadrantTasks.length, 0),
    [tasksByQuadrant]
  );

  const completedTasks = useMemo(
    () =>
      Object.values(tasksByQuadrant).reduce(
        (sum, quadrantTasks) => sum + quadrantTasks.filter((task) => task.completed).length,
        0
      ),
    [tasksByQuadrant]
  );

  const completionPercent = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  const hasCustomBackground = appSettings.backgroundUrl.trim().length > 0;
  const useGlassUi = hasCustomBackground;
  const pageBackgroundStyle = hasCustomBackground
    ? {
        backgroundImage: `url(${appSettings.backgroundUrl})`,
        // Fill the full viewport while preserving aspect ratio (no stretching/distortion).
        backgroundSize: "cover",
        backgroundPosition: "center center",
        backgroundRepeat: "no-repeat"
      }
    : undefined;

  useEffect(() => {
    if (!hasCustomBackground) {
      setHighContrastGlass(false);
      return;
    }

    let isCancelled = false;

    // Adaptive readability: brighter backgrounds automatically get stronger glass contrast.
    estimateImageBrightness(appSettings.backgroundUrl)
      .then((brightness) => {
        if (isCancelled) return;
        setHighContrastGlass(brightness > 145);
      })
      .catch(() => {
        if (isCancelled) return;
        // Safe fallback keeps text readable when brightness can't be detected (CORS, etc.).
        setHighContrastGlass(true);
      });

    return () => {
      isCancelled = true;
    };
  }, [appSettings.backgroundUrl, hasCustomBackground]);

  // UI polish: replace plain boxed settings icon with a bold colorful circular action button.
  const settingsButtonClass =
    "h-10 w-10 rounded-full bg-gradient-to-br from-fuchsia-500 via-blue-500 to-emerald-500 text-white shadow-sm ring-1 ring-white/45 transition hover:brightness-110 active:scale-95 md:shadow-md";
  const floatingCardClass = useGlassUi
    ? highContrastGlass
      ? "rounded-2xl border border-white/85 bg-white/78 px-3 py-2 shadow-lg backdrop-blur-xl"
      : "rounded-2xl border border-white/50 bg-white/20 px-3 py-2 shadow-lg backdrop-blur-xl"
    : "rounded-2xl border border-gray-200 bg-white px-3 py-2 shadow-sm";

  return (
    <main
      style={pageBackgroundStyle}
      className={`relative min-h-screen max-w-full overflow-x-hidden ${
        hasCustomBackground ? "bg-gray-900" : "bg-gray-50"
      }`}
    >
      {/* Layout-only update: components are repositioned to match the reference zones. */}
      <div className="relative z-10 flex min-h-screen max-w-full flex-col gap-3 overflow-x-hidden px-3 sm:px-4 md:flex-row md:flex-wrap md:gap-6 md:px-6">
        <div className="z-30 w-full max-w-full md:fixed md:left-4 md:top-4 md:w-56">
          <div className={floatingCardClass}>
            <h1 className="bg-gradient-to-r from-fuchsia-500 via-blue-500 to-emerald-500 bg-clip-text text-3xl font-black tracking-tight text-transparent drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)] md:text-4xl">
              FocusGrid
            </h1>
          </div>
        </div>

        <div className="z-20 w-full max-w-full md:fixed md:left-1/2 md:top-4 md:w-[min(42rem,calc(100vw-9rem))] md:-translate-x-1/2">
          <ProgressBar
            completedTasks={completedTasks}
            totalTasks={totalTasks}
            completionPercent={completionPercent}
            useGlass={useGlassUi}
            glassContrast={highContrastGlass ? "strong" : "normal"}
          />
        </div>

        <div className="z-20 flex w-full items-center justify-center px-0 md:pointer-events-none md:fixed md:inset-0 md:px-4 md:pb-32 md:pt-24">
          <div className="w-full max-w-md md:pointer-events-auto">
            <PomodoroTimer
              focusMinutes={appSettings.focusMinutes}
              breakMinutes={appSettings.breakMinutes}
              autoSwitch={appSettings.autoSwitch}
              soundEnabled={appSettings.soundEnabled}
              soundVolume={appSettings.soundVolume}
              beepCount={appSettings.beepCount}
              useGlass={useGlassUi}
              glassContrast={highContrastGlass ? "strong" : "normal"}
            />
          </div>
        </div>

        <div className="z-30 flex w-full justify-end md:fixed md:right-4 md:top-1/2 md:w-auto md:-translate-y-1/2 md:flex-col md:gap-3">
          <button
            type="button"
            onClick={() => {
              setSettingsGearSpinTick((previousTick) => previousTick + 1);
              setIsSettingsOpen(true);
            }}
            aria-label="Open Settings"
            className={settingsButtonClass}
          >
            <svg
              key={settingsGearSpinTick}
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className={`mx-auto h-5 w-5 ${settingsGearSpinTick > 0 ? "gear-click-spin" : ""}`}
            >
              <circle cx="12" cy="12" r="3" />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09a1.65 1.65 0 001.51-1 1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33h.1a1.65 1.65 0 001-.95V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82v.1a1.65 1.65 0 00.95 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z"
              />
            </svg>
          </button>
        </div>

        <div className="z-30 w-full max-w-full md:fixed md:bottom-0 md:left-0 md:right-0 md:px-2 md:pb-2">
          <LofiPlayer
            useGlass={useGlassUi}
            glassContrast={highContrastGlass ? "strong" : "normal"}
          />
        </div>
      </div>

      <MatrixWidget
        quadrants={QUADRANTS}
        tasksByQuadrant={tasksByQuadrant}
        onAddTask={addTask}
        onToggleTask={toggleTask}
        onClearAllTasks={clearAllTasks}
        onClearQuadrantTasks={clearQuadrantTasks}
        totalTasks={totalTasks}
        completedTasks={completedTasks}
        hasCustomBackground={hasCustomBackground}
        highContrastGlass={highContrastGlass}
        anchorClass="md:left-4 md:top-24"
      />

      {isSettingsOpen ? (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/20 p-0 md:items-start md:justify-end md:p-4"
          onClick={() => setIsSettingsOpen(false)}
        >
          <div
            className="fixed bottom-0 left-0 right-0 w-full md:relative md:bottom-auto md:left-auto md:right-auto md:max-w-sm"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-2 flex justify-end px-3 pt-3 md:px-0 md:pt-0">
              <button
                type="button"
                aria-label="Close Settings"
                onClick={() => setIsSettingsOpen(false)}
                className={
                  useGlassUi
                    ? highContrastGlass
                      ? "h-10 rounded-xl border border-white/90 bg-white/85 px-3 py-1 text-sm text-gray-900 shadow-sm transition hover:bg-white md:shadow-md"
                      : "h-10 rounded-xl border border-white/55 bg-white/30 px-3 py-1 text-sm text-white shadow-sm transition hover:bg-white/40 md:shadow-md"
                    : "h-10 rounded-xl border border-gray-300 bg-white px-3 py-1 text-sm text-gray-700 shadow-sm transition hover:bg-gray-100 md:shadow-md"
                }
              >
                Close
              </button>
            </div>
            <SettingsPanel
              settings={appSettings}
              onUpdateSettings={updateSettings}
              useGlass={useGlassUi}
              glassContrast={highContrastGlass ? "strong" : "normal"}
              className="max-h-[80vh] overflow-y-auto rounded-t-xl md:rounded-xl"
            />
          </div>
        </div>
      ) : null}
    </main>
  );
}
