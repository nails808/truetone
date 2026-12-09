import { useRef, useState } from "react";

interface Props {
  file: File | null;
  disabled: boolean;
  onFile: (file: File) => void;
}

export function Dropzone({ file, disabled, onFile }: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const pick = () => {
    if (!disabled) inputRef.current?.click();
  };

  return (
    <div
      className={`dropzone${dragging ? " is-drag" : ""}${disabled ? " is-disabled" : ""}`}
      role="button"
      tabIndex={0}
      aria-label="Choose an AI-generated song audio file"
      aria-disabled={disabled}
      onClick={pick}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          pick();
        }
      }}
      onDragOver={(event) => {
        event.preventDefault();
        if (!disabled) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        if (disabled) return;
        const next = event.dataTransfer.files?.[0];
        if (next) onFile(next);
      }}
    >
      <span className="corner corner--tl" aria-hidden />
      <span className="corner corner--tr" aria-hidden />
      <span className="corner corner--bl" aria-hidden />
      <span className="corner corner--br" aria-hidden />

      <input
        ref={inputRef}
        type="file"
        accept="audio/*,.wav,.mp3,.flac,.ogg,.aiff,.aif,.m4a"
        hidden
        onChange={(event) => {
          const next = event.target.files?.[0];
          if (next) onFile(next);
          event.target.value = "";
        }}
      />

      <span className="dropzone__title">
        {file ? "Replace song file" : "Drop an AI song file"}
      </span>
      <span className="dropzone__hint">WAV · AIFF · MP3 · FLAC · OGG · M4A</span>
    </div>
  );
}
