import { Mic, Square } from "lucide-react";

interface MicButtonProps {
  isListening: boolean;
  onClick: () => void;
  disabled?: boolean;
}

/** Primary mic control — flat, no glow / pulse layers */
export function MicButton({ isListening, onClick, disabled }: MicButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="no-drag flex h-[50px] w-[50px] items-center justify-center rounded-full transition-colors duration-200"
      style={{
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.4 : 1,
        background: isListening ? "var(--nexa-mic-active-bg)" : "var(--nexa-mic-idle-bg)",
        border: "1px solid var(--nexa-mic-border)",
      }}
      aria-label={isListening ? "Stop listening" : "Start listening"}
    >
      {isListening ? (
        <Square className="text-white" style={{ width: 18, height: 18, fill: "white" }} />
      ) : (
        <Mic className="text-white" style={{ width: 22, height: 22 }} strokeWidth={2.2} />
      )}
    </button>
  );
}
