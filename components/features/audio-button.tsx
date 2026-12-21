"use client";

import { useState } from "react";
import { Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { speak } from "@/lib/audio/audio-service";

export function AudioButton({ text, label = "Play audio", className }: { text: string; label?: string; className?: string }) {
  const [missing, setMissing] = useState(false);
  return (
    <span className="inline-flex flex-col items-start">
      <Button
        variant="ghost"
        aria-label={label}
        title={label}
        className={`px-3 ${className ?? ""}`}
        onClick={async () => setMissing(!(await speak(text)))}
      >
        <Volume2 size={18} />
      </Button>
      {missing && (
        <span role="status" className="text-xs text-warn">
          No Japanese voice found on this device. Install one in your system text-to-speech settings, or set up VOICEVOX in Settings.
        </span>
      )}
    </span>
  );
}
