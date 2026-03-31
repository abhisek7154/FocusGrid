import { useEffect, useState } from "react";

const MIN_ALLOWED_MINUTES = 1;
const MAX_ALLOWED_MINUTES = 120;
const MIN_ALLOWED_BEEPS = 1;
const MAX_ALLOWED_BEEPS = 10;
const MAX_BACKGROUND_SIDE = 1400;
const TARGET_BACKGROUND_DATA_URL_LENGTH = 420000;

const clampNumber = (rawValue, fallbackValue, minValue, maxValue) => {
  const parsedValue = Number.parseInt(rawValue, 10);

  if (Number.isNaN(parsedValue)) return fallbackValue;

  return Math.min(maxValue, Math.max(minValue, parsedValue));
};

// Converts share links from giphy.com into a direct GIF URL that can be used in CSS backgrounds.
const resolveBackgroundUrl = (rawUrl) => {
  const trimmedUrl = rawUrl.trim();
  if (!trimmedUrl) return "";

  try {
    const parsedUrl = new URL(trimmedUrl);
    const host = parsedUrl.hostname.toLowerCase();

    // Already a direct Giphy media URL (or any image URL): keep as-is.
    if (host.includes("media.giphy.com") || host.includes("media0.giphy.com") || host.includes("media1.giphy.com") || host.includes("media2.giphy.com") || host.includes("media3.giphy.com") || host.includes("media4.giphy.com")) {
      return trimmedUrl;
    }

    // Handles links like: https://giphy.com/gifs/<slug>-<id>
    if (host === "giphy.com" || host === "www.giphy.com") {
      const pathParts = parsedUrl.pathname.split("/").filter(Boolean);

      if (pathParts[0] === "gifs" && pathParts.length > 1) {
        const slugWithId = pathParts[pathParts.length - 1];
        const id = slugWithId.split("-").pop();
        if (id) {
          return `https://media.giphy.com/media/${id}/giphy.gif`;
        }
      }

      // Handles links like: https://giphy.com/media/<id>
      if (pathParts[0] === "media" && pathParts[1]) {
        return `https://media.giphy.com/media/${pathParts[1]}/giphy.gif`;
      }
    }
  } catch {
    // If URL parsing fails, fall back to the raw value so normal non-URL text is still handled consistently.
  }

  return trimmedUrl;
};

const readFileAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const fileReader = new FileReader();
    fileReader.onload = () => {
      if (typeof fileReader.result !== "string") {
        reject(new Error("Invalid file data"));
        return;
      }
      resolve(fileReader.result);
    };
    fileReader.onerror = () => reject(new Error("File read failed"));
    fileReader.readAsDataURL(file);
  });

const loadImageFromDataUrl = (dataUrl) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Image decode failed"));
    image.src = dataUrl;
  });

// Compresses uploaded still images when needed so localStorage does not exceed browser quota.
const compressBackgroundImage = async (originalDataUrl) => {
  const sourceImage = await loadImageFromDataUrl(originalDataUrl);

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  if (!context) {
    return originalDataUrl;
  }

  const longestSide = Math.max(sourceImage.naturalWidth, sourceImage.naturalHeight);
  const initialScale = longestSide > MAX_BACKGROUND_SIDE ? MAX_BACKGROUND_SIDE / longestSide : 1;

  let width = Math.max(1, Math.round(sourceImage.naturalWidth * initialScale));
  let height = Math.max(1, Math.round(sourceImage.naturalHeight * initialScale));
  let quality = 0.82;
  let compressedDataUrl = originalDataUrl;

  const drawAndEncode = () => {
    canvas.width = width;
    canvas.height = height;
    context.clearRect(0, 0, width, height);
    context.drawImage(sourceImage, 0, 0, width, height);
    compressedDataUrl = canvas.toDataURL("image/webp", quality);
  };

  drawAndEncode();

  // Step down quality first, then dimensions, until the data URL is storage-friendly.
  while (
    compressedDataUrl.length > TARGET_BACKGROUND_DATA_URL_LENGTH &&
    (quality > 0.45 || Math.max(width, height) > 700)
  ) {
    if (quality > 0.45) {
      quality = Math.max(0.45, quality - 0.08);
    } else {
      width = Math.max(1, Math.round(width * 0.9));
      height = Math.max(1, Math.round(height * 0.9));
    }

    drawAndEncode();
  }

  return compressedDataUrl;
};

export default function SettingsPanel({
  settings,
  onUpdateSettings,
  useGlass = false,
  glassContrast = "normal",
  className = ""
}) {
  const [backgroundUrlInput, setBackgroundUrlInput] = useState("");
  const [backgroundError, setBackgroundError] = useState("");

  useEffect(() => {
    if (
      settings.backgroundUrl.startsWith("http://") ||
      settings.backgroundUrl.startsWith("https://")
    ) {
      setBackgroundUrlInput(settings.backgroundUrl);
      return;
    }

    if (!settings.backgroundUrl) {
      setBackgroundUrlInput("");
    }
  }, [settings.backgroundUrl]);

  const handleBackgroundUpload = async (event) => {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;

    try {
      const originalDataUrl = await readFileAsDataUrl(selectedFile);

      // Keep GIFs as-is so animation and original quality are preserved.
      if (selectedFile.type === "image/gif") {
        onUpdateSettings({ backgroundUrl: originalDataUrl });
      } else if (originalDataUrl.length <= TARGET_BACKGROUND_DATA_URL_LENGTH) {
        // Keep original file if it already fits storage budget.
        onUpdateSettings({ backgroundUrl: originalDataUrl });
      } else {
        // Only large still images are compressed as a storage fallback.
        const compressedDataUrl = await compressBackgroundImage(originalDataUrl);
        onUpdateSettings({ backgroundUrl: compressedDataUrl });
      }

      setBackgroundUrlInput("");
      setBackgroundError("");
    } catch {
      setBackgroundError("Could not process this image. Try a smaller file.");
    } finally {
      // Reset file input so the same file can be selected again if needed.
      event.target.value = "";
    }
  };

  const applyBackgroundUrl = () => {
    // Supports normal image URLs and converts giphy.com share links into direct GIF URLs.
    const resolvedUrl = resolveBackgroundUrl(backgroundUrlInput);
    onUpdateSettings({ backgroundUrl: resolvedUrl });
    setBackgroundUrlInput(resolvedUrl);
    setBackgroundError("");
  };

  const clearBackground = () => {
    // Clearing image resets UI to compact white mode.
    onUpdateSettings({ backgroundUrl: "" });
    setBackgroundUrlInput("");
    setBackgroundError("");
  };

  const isStrongGlass = glassContrast === "strong";
  const panelClass = useGlass
    ? isStrongGlass
      ? "w-full rounded-xl border border-white/90 bg-white/76 p-4 shadow-sm backdrop-blur-md md:shadow-md"
      : "w-full rounded-xl border border-white/50 bg-white/25 p-4 shadow-sm backdrop-blur-md md:shadow-md"
    : "w-full rounded-xl border border-gray-200 bg-white p-4 shadow-sm md:shadow-md";
  const titleClass = useGlass
    ? isStrongGlass
      ? "text-sm font-semibold text-gray-900"
      : "text-sm font-semibold text-white"
    : "text-sm font-semibold text-gray-900";
  const blockClass = useGlass
    ? isStrongGlass
      ? "rounded-md border border-white/85 bg-white/72 p-3 backdrop-blur-md"
      : "rounded-md border border-white/55 bg-white/28 p-3 backdrop-blur-md"
    : "rounded-md border border-gray-200 bg-white p-3";
  const blockTitleClass = useGlass
    ? isStrongGlass
      ? "text-xs font-semibold text-gray-900"
      : "text-xs font-semibold text-white"
    : "text-xs font-semibold text-gray-800";
  const helperClass = useGlass
    ? isStrongGlass
      ? "mt-1 text-xs text-gray-700"
      : "mt-1 text-xs text-white/85"
    : "mt-1 text-xs text-gray-500";
  const labelClass = useGlass
    ? isStrongGlass
      ? "mt-2 block text-xs font-semibold uppercase tracking-wide text-gray-700"
      : "mt-2 block text-xs font-semibold uppercase tracking-wide text-white/90"
    : "mt-2 block text-xs font-semibold uppercase tracking-wide text-gray-600";
  const inputClass = useGlass
    ? isStrongGlass
      ? "mt-1 h-10 w-full rounded-md border border-white/70 bg-white/38 px-2 text-sm text-gray-900 placeholder:text-gray-700 focus:outline-none focus:ring-1 focus:ring-white md:text-base"
      : "mt-1 h-10 w-full rounded-md border border-white/60 bg-white/30 px-2 text-sm text-white placeholder:text-white/80 focus:outline-none focus:ring-1 focus:ring-white md:text-base"
    : "mt-1 h-10 w-full rounded-md border border-gray-300 px-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-500 md:text-base";
  const neutralSurfaceClass = useGlass
    ? isStrongGlass
      ? "mt-2 flex items-center justify-between rounded-md border border-white/70 bg-white/38 px-2 py-1.5 text-xs font-semibold text-gray-900"
      : "mt-2 flex items-center justify-between rounded-md border border-white/60 bg-white/30 px-2 py-1.5 text-xs font-semibold text-white"
    : "mt-2 flex items-center justify-between rounded-md border border-gray-200 bg-gray-50 px-2 py-1.5 text-xs font-semibold text-gray-700";
  const primaryButtonClass = useGlass
    ? isStrongGlass
      ? "h-10 rounded-md bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-blue-700"
      : "h-10 rounded-md bg-sky-300 px-3 py-1.5 text-sm font-semibold text-slate-900 transition hover:bg-sky-200"
    : "h-10 rounded-md bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-blue-700";
  const neutralButtonClass = useGlass
    ? isStrongGlass
      ? "h-10 rounded-md border border-white/70 bg-white/38 px-3 py-1.5 text-sm font-semibold text-gray-900 transition hover:bg-white/50"
      : "h-10 rounded-md border border-white/60 bg-white/30 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-white/40"
    : "h-10 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-100";
  const sliderClass = useGlass
    ? isStrongGlass
      ? "mt-1 w-full accent-blue-600"
      : "mt-1 w-full accent-sky-300"
    : "mt-1 w-full accent-blue-600";
  const fileInputClass = useGlass
    ? isStrongGlass
      ? "mt-1 block w-full text-xs text-gray-800 file:mr-2 file:rounded-md file:border file:border-white/70 file:bg-white/38 file:px-2 file:py-1 file:text-xs file:font-semibold file:text-gray-900 hover:file:bg-white/50"
      : "mt-1 block w-full text-xs text-white/90 file:mr-2 file:rounded-md file:border file:border-white/65 file:bg-white/35 file:px-2 file:py-1 file:text-xs file:font-semibold file:text-white hover:file:bg-white/45"
    : "mt-1 block w-full text-xs text-gray-600 file:mr-2 file:rounded-md file:border file:border-gray-300 file:bg-gray-50 file:px-2 file:py-1 file:text-xs file:font-semibold file:text-gray-700 hover:file:bg-gray-100";

  return (
    <section className={`${panelClass} ${className}`}>
      <h2 className={titleClass}>Settings</h2>

      <div className="mt-3 space-y-3">
        <div className={blockClass}>
          <h3 className={blockTitleClass}>Background</h3>
          <p className={helperClass}>
            Upload an image or paste an image URL. Giphy share links are supported.
          </p>

          <label className={labelClass}>
            Upload Image
            <input
              type="file"
              accept="image/*"
              onChange={handleBackgroundUpload}
              className={fileInputClass}
            />
          </label>

          <label className={labelClass}>
            Image URL
            <input
              type="url"
              value={backgroundUrlInput}
              onChange={(event) => setBackgroundUrlInput(event.target.value)}
              placeholder="https://giphy.com/gifs/... or image URL"
              className={inputClass}
            />
          </label>

          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" onClick={applyBackgroundUrl} className={primaryButtonClass}>
              Apply URL
            </button>
            <button type="button" onClick={clearBackground} className={neutralButtonClass}>
              Reset Background
            </button>
          </div>

          {backgroundError ? <p className={helperClass}>{backgroundError}</p> : null}
        </div>

        <div className={blockClass}>
          <h3 className={blockTitleClass}>Timer Durations</h3>

          <div className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-2">
            <label className={labelClass}>
              Focus (min)
              <input
                type="number"
                min={MIN_ALLOWED_MINUTES}
                max={MAX_ALLOWED_MINUTES}
                value={settings.focusMinutes}
                onChange={(event) =>
                  onUpdateSettings({
                    focusMinutes: clampNumber(
                      event.target.value,
                      settings.focusMinutes,
                      MIN_ALLOWED_MINUTES,
                      MAX_ALLOWED_MINUTES
                    )
                  })
                }
                className={inputClass}
              />
            </label>

            <label className={labelClass}>
              Break (min)
              <input
                type="number"
                min={MIN_ALLOWED_MINUTES}
                max={MAX_ALLOWED_MINUTES}
                value={settings.breakMinutes}
                onChange={(event) =>
                  onUpdateSettings({
                    breakMinutes: clampNumber(
                      event.target.value,
                      settings.breakMinutes,
                      MIN_ALLOWED_MINUTES,
                      MAX_ALLOWED_MINUTES
                    )
                  })
                }
                className={inputClass}
              />
            </label>
          </div>

          <label className={neutralSurfaceClass}>
            Auto Switch (Focus to Break)
            <input
              type="checkbox"
              checked={settings.autoSwitch}
              onChange={(event) => onUpdateSettings({ autoSwitch: event.target.checked })}
              className={
                useGlass
                  ? isStrongGlass
                    ? "h-4 w-4 accent-blue-600"
                    : "h-4 w-4 accent-sky-300"
                  : "h-4 w-4 accent-blue-600"
              }
            />
          </label>
        </div>

        <div className={blockClass}>
          <h3 className={blockTitleClass}>Sound</h3>

          <label className={neutralSurfaceClass}>
            Sound Enabled
            <input
              type="checkbox"
              checked={settings.soundEnabled}
              onChange={(event) => onUpdateSettings({ soundEnabled: event.target.checked })}
              className={
                useGlass
                  ? isStrongGlass
                    ? "h-4 w-4 accent-blue-600"
                    : "h-4 w-4 accent-sky-300"
                  : "h-4 w-4 accent-blue-600"
              }
            />
          </label>

          <label className={labelClass}>
            Volume: {settings.soundVolume}%
            <input
              type="range"
              min="0"
              max="100"
              value={settings.soundVolume}
              onChange={(event) =>
                onUpdateSettings({
                  soundVolume: clampNumber(event.target.value, settings.soundVolume, 0, 100)
                })
              }
              className={sliderClass}
            />
          </label>

          <label className={labelClass}>
            Beeps at Session End: {settings.beepCount}
            <input
              type="range"
              min={MIN_ALLOWED_BEEPS}
              max={MAX_ALLOWED_BEEPS}
              value={settings.beepCount}
              onChange={(event) =>
                onUpdateSettings({
                  beepCount: clampNumber(
                    event.target.value,
                    settings.beepCount,
                    MIN_ALLOWED_BEEPS,
                    MAX_ALLOWED_BEEPS
                  )
                })
              }
              className={sliderClass}
            />
          </label>
        </div>
      </div>
    </section>
  );
}
