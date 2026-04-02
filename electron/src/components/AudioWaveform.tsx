import { useEffect, useRef, type RefObject } from "react";

type Props = {
  /** Mic session active */
  active: boolean;
  analyserRef: RefObject<AnalyserNode | null>;
  /** User muted — draw a calm flat line */
  silenced?: boolean;
};

/**
 * Single smooth waveform from live mic (AnalyserNode time domain).
 * Warm amber / gold palette — intentionally not cyan/magenta neon.
 */
export function AudioWaveform({ active, analyserRef, silenced }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (!active) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx2d = canvas.getContext("2d");
    if (!ctx2d) return;

    /* Must match AnalyserNode.fftSize in useWebSpeechSTT (1024) */
    const data = new Uint8Array(1024);

    const draw = () => {
      const analyser = analyserRef.current;
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, rect.width);
      const h = Math.max(1, rect.height);
      const dpr = window.devicePixelRatio || 1;

      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      ctx2d.clearRect(0, 0, w, h);

      const mid = h * 0.5;
      const amp = h * 0.38;

      if (!analyser || silenced) {
        ctx2d.beginPath();
        ctx2d.strokeStyle = "rgba(251, 191, 36, 0.35)";
        ctx2d.lineWidth = 1.5;
        ctx2d.moveTo(0, mid);
        ctx2d.lineTo(w, mid);
        ctx2d.stroke();
        rafRef.current = requestAnimationFrame(draw);
        return;
      }

      analyser.getByteTimeDomainData(data);

      const gradient = ctx2d.createLinearGradient(0, 0, w, 0);
      gradient.addColorStop(0, "#b45309");
      gradient.addColorStop(0.35, "#f59e0b");
      gradient.addColorStop(0.7, "#fbbf24");
      gradient.addColorStop(1, "#fde68a");

      ctx2d.lineJoin = "round";
      ctx2d.lineCap = "round";
      ctx2d.lineWidth = 2;
      ctx2d.strokeStyle = gradient;

      const n = Math.min(240, Math.max(32, Math.floor(w)));
      const inLen = data.length;
      ctx2d.beginPath();
      for (let p = 0; p < n; p++) {
        const idx = Math.min(inLen - 1, Math.floor((p / Math.max(1, n - 1)) * (inLen - 1)));
        const v = ((data[idx] ?? 128) - 128) / 128;
        const px = (p / Math.max(1, n - 1)) * w;
        const py = mid + v * amp;
        if (p === 0) ctx2d.moveTo(px, py);
        else ctx2d.lineTo(px, py);
      }
      ctx2d.stroke();

      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafRef.current);
  }, [active, analyserRef, silenced]);

  if (!active) return null;

  return (
    <div
      className="w-full overflow-hidden rounded-md"
      style={{
        height: 44,
        background: "rgba(0,0,0,0.2)",
        border: "1px solid rgba(251, 191, 36, 0.12)",
      }}
      aria-hidden
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
