"use client";

import { MicIcon, MicOffIcon } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// The browser's speech recognition (Chrome, Edge, Safari). Not in Firefox.
type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};
type RecognitionCtor = new () => Recognition;

const ctor = (): RecognitionCtor | null => {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};
const noop = () => () => {};

export const VOICE_LANGS = [
  { id: "en-IN", label: "English" },
  { id: "hi-IN", label: "हिन्दी" },
] as const;

// Mic button: speak a question, the text lands in the input as you talk.
export function VoiceInput({ onText, disabled }: { onText: (text: string, final: boolean) => void; disabled?: boolean }) {
  const supported = useSyncExternalStore(noop, () => ctor() !== null, () => false);
  const [listening, setListening] = useState(false);
  const [lang, setLang] = useState<string>("en-IN");
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<Recognition | null>(null);

  useEffect(() => () => rec.current?.stop(), []);

  if (!supported) return null;

  function toggle() {
    if (listening) {
      rec.current?.stop();
      return;
    }
    const Ctor = ctor();
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = lang;
    r.interimResults = true;
    r.continuous = false;
    r.onresult = (e) => {
      let text = "";
      let final = false;
      for (let i = 0; i < e.results.length; i++) {
        text += e.results[i][0].transcript;
        final = e.results[i].isFinal;
      }
      onText(text, final);
    };
    r.onerror = (e) => setError(e.error === "not-allowed" ? "Allow microphone access to speak." : null);
    r.onend = () => setListening(false);
    rec.current = r;
    setError(null);
    setListening(true);
    r.start();
  }

  return (
    <div className="flex items-center gap-0.5">
      <button
        type="button"
        onClick={() => setLang((l) => (l === "en-IN" ? "hi-IN" : "en-IN"))}
        disabled={listening}
        title="Speech language"
        className="rounded px-1 text-[10px] font-semibold text-muted-foreground hover:bg-muted"
      >
        {lang === "en-IN" ? "EN" : "हि"}
      </button>
      <Button
        type="button"
        size="icon"
        variant="ghost"
        className={cn("size-8", listening && "animate-pulse bg-primary/10 text-primary")}
        aria-label={listening ? "Stop listening" : "Ask by voice"}
        title={error ?? (listening ? "Listening… tap to stop" : "Ask by voice")}
        disabled={disabled}
        onClick={toggle}
      >
        {listening ? <MicOffIcon /> : <MicIcon />}
      </Button>
    </div>
  );
}
