import { useState } from "react";

export default function TaskInput({
  onAddTask,
  useGlass = false,
  glassContrast = "normal",
  buttonClass = "bg-blue-600 hover:bg-blue-700 text-white"
}) {
  const [text, setText] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    onAddTask(text);
    setText("");
  };

  const isStrongGlass = glassContrast === "strong";
  const inputClass = useGlass
    ? isStrongGlass
      ? "h-8 w-full rounded-md border border-white/70 bg-white/38 px-2 text-sm text-gray-900 placeholder:text-gray-700 backdrop-blur-md focus:outline-none focus:ring-1 focus:ring-white"
      : "h-8 w-full rounded-md border border-white/55 bg-white/28 px-2 text-sm text-white placeholder:text-white/80 backdrop-blur-md focus:outline-none focus:ring-1 focus:ring-white"
    : "h-8 w-full rounded-md border border-gray-300 px-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-500";

  return (
    <form onSubmit={handleSubmit} className="mb-2 flex items-center gap-2">
      <input
        type="text"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="Add a task..."
        className={inputClass}
      />
      <button
        type="submit"
        className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${buttonClass}`}
      >
        Add
      </button>
    </form>
  );
}
