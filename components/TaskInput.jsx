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
      ? "h-10 w-full rounded-md border border-white/80 bg-white/85 px-3 text-sm text-black caret-black placeholder:text-gray-400 backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-blue-500 md:text-base"
      : "h-10 w-full rounded-md border border-white/60 bg-slate-900/55 px-3 text-sm text-white caret-white placeholder:text-white/70 backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-blue-400 md:text-base"
    : "h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-black caret-black placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 md:text-base";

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
        className={`h-10 rounded-md px-2 py-1 text-xs font-semibold transition md:px-3 md:text-sm ${buttonClass}`}
      >
        Add
      </button>
    </form>
  );
}
