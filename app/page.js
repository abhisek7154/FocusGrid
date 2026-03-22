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
        // Keep original aspect ratio without zoom/crop so backgrounds stay visually faithful.
        backgroundSize: "contain",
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
    "rounded-full bg-gradient-to-br from-fuchsia-500 via-blue-500 to-emerald-500 p-2.5 text-white shadow-sm ring-1 ring-white/45 transition hover:brightness-110";
  const floatingCardClass = useGlassUi
    ? highContrastGlass
      ? "rounded-2xl border border-white/85 bg-white/78 px-3 py-2 shadow-lg backdrop-blur-xl"
      : "rounded-2xl border border-white/50 bg-white/20 px-3 py-2 shadow-lg backdrop-blur-xl"
    : "rounded-2xl border border-gray-200 bg-white px-3 py-2 shadow-sm";

  return (
    <main
      style={pageBackgroundStyle}
      className={`relative min-h-screen ${hasCustomBackground ? "bg-gray-900" : "bg-gray-50"}`}
    >
      {/* Layout-only update: components are repositioned to match the reference zones. */}
      <div className="relative z-10 min-h-screen">
        <div className="fixed left-4 top-4 z-30 w-56">
          <div className={floatingCardClass}>
            <h1 className="bg-gradient-to-r from-fuchsia-500 via-blue-500 to-emerald-500 bg-clip-text text-4xl font-black tracking-tight text-transparent drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]">
              FocusGrid
            </h1>
          </div>
        </div>

        <div className="fixed left-1/2 top-4 z-20 w-[min(42rem,calc(100vw-9rem))] -translate-x-1/2">
          <ProgressBar
            completedTasks={completedTasks}
            totalTasks={totalTasks}
            completionPercent={completionPercent}
            useGlass={useGlassUi}
            glassContrast={highContrastGlass ? "strong" : "normal"}
          />
        </div>

        <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center px-4 pb-32 pt-24">
          <div className="pointer-events-auto w-full max-w-md">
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

        <div className="fixed right-4 top-1/2 z-30 flex -translate-y-1/2 flex-col gap-3">
          <button
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            aria-label="Open Settings"
            className={settingsButtonClass}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.3"
              className="h-5 w-5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M10.325 4.317a1 1 0 011.35-.936l.86.344a1 1 0 00.93-.094l.768-.513a1 1 0 011.31.13l1.152 1.152a1 1 0 01.13 1.31l-.513.768a1 1 0 00-.094.93l.344.86a1 1 0 01-.936 1.35h-1.086a1 1 0 00-.95.684l-.256.768a1 1 0 00.208 1.012l.768.768a1 1 0 010 1.414l-.768.768a1 1 0 00-.208 1.012l.256.768a1 1 0 00.95.684h1.086a1 1 0 01.936 1.35l-.344.86a1 1 0 00.094.93l.513.768a1 1 0 01-.13 1.31l-1.152 1.152a1 1 0 01-1.31.13l-.768-.513a1 1 0 00-.93-.094l-.86.344a1 1 0 01-1.35-.936v-1.086a1 1 0 00-.684-.95l-.768-.256a1 1 0 00-1.012.208l-.768.768a1 1 0 01-1.414 0l-.768-.768a1 1 0 00-1.012-.208l-.768.256a1 1 0 00-.684.95v1.086a1 1 0 01-1.35.936l-.86-.344a1 1 0 00-.93.094l-.768.513a1 1 0 01-1.31-.13L2.6 19.4a1 1 0 01-.13-1.31l.513-.768a1 1 0 00.094-.93l-.344-.86a1 1 0 01.936-1.35h1.086a1 1 0 00.95-.684l.256-.768a1 1 0 00-.208-1.012l-.768-.768a1 1 0 010-1.414l.768-.768a1 1 0 00.208-1.012l-.256-.768a1 1 0 00-.95-.684H3.67a1 1 0 01-.936-1.35l.344-.86a1 1 0 00-.094-.93l-.513-.768a1 1 0 01.13-1.31L3.752 2.9a1 1 0 011.31-.13l.768.513a1 1 0 00.93.094l.86-.344a1 1 0 011.35.936v1.086a1 1 0 00.684.95l.768.256a1 1 0 001.012-.208l.768-.768z"
              />
              <circle cx="12" cy="12" r="3.25" />
            </svg>
          </button>
        </div>

        <div className="fixed bottom-0 left-0 right-0 z-30 px-2 pb-2">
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
        totalTasks={totalTasks}
        completedTasks={completedTasks}
        hasCustomBackground={hasCustomBackground}
        highContrastGlass={highContrastGlass}
        anchorClass="left-4 top-24"
      />

      {isSettingsOpen ? (
        <div
          className="fixed inset-0 z-40 flex items-start justify-end bg-black/15 p-3 sm:p-4"
          onClick={() => setIsSettingsOpen(false)}
        >
          <div className="w-full max-w-sm" onClick={(event) => event.stopPropagation()}>
            <div className="mb-2 flex justify-end">
              <button
                type="button"
                aria-label="Close Settings"
                onClick={() => setIsSettingsOpen(false)}
                className={
                  useGlassUi
                    ? highContrastGlass
                      ? "rounded-md border border-white/90 bg-white/85 px-2 py-1 text-sm text-gray-900 hover:bg-white"
                      : "rounded-md border border-white/55 bg-white/30 px-2 py-1 text-sm text-white hover:bg-white/40"
                    : "rounded-md border border-gray-300 bg-white px-2 py-1 text-sm text-gray-700 hover:bg-gray-100"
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
            />
          </div>
        </div>
      ) : null}
    </main>
  );
}
