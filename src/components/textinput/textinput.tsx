"use client";

import { useState, useRef } from "react";
import { useTextContext } from "@/src/context/text.context";

const Textinput = () => {
  const { setText, text } = useTextContext();
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setText(value);
  };

  return (
    <>
      <form
        onSubmit={handleSubmit}
        className="fixed top-4 left-4 z-50 flex flex-col gap-2"
      >
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => {
            const next = e.target.value.slice(0, 1000);
            setValue(next);

            // auto-grow
            if (textareaRef.current) {
              textareaRef.current.style.height = "auto";
              textareaRef.current.style.height =
                textareaRef.current.scrollHeight + "px";
            }
          }}
          placeholder="Enter text…"
          rows={1}
          className="bg-transparent border border-white text-white px-3 py-2 text-sm outline-none placeholder-white/50 resize-none overflow-hidden w-64"
        />

        <button
          type="submit"
          className="border border-white text-white text-xs px-3 py-1 uppercase tracking-wide hover:bg-white hover:text-black transition-colors"
        >
          Submit
        </button>
      </form>

      {/* {text && <h2 className=" absolute left-4 top-32">{text}</h2>} */}
    </>
  );
};

export default Textinput;
