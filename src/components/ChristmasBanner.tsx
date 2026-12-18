import React, { useEffect, useState } from "react";
import { ArrowRight, Gift, X } from "lucide-react";

interface ChristmasBannerProps {
  onAction: () => void;
  onDismiss: () => void;
}

const TARGET_CHRISTMAS_MS = new Date("2026-12-25T23:59:59Z").getTime();

function computeTimeLeft(nowMs: number) {
  const diff = Math.max(0, TARGET_CHRISTMAS_MS - nowMs);
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    days: pad(days),
    hours: pad(hours),
    minutes: pad(minutes),
    seconds: pad(seconds),
  };
}

export const ChristmasBanner: React.FC<ChristmasBannerProps> = ({
  onAction,
  onDismiss,
}) => {
  const [timeLeft, setTimeLeft] = useState(() => computeTimeLeft(Date.now()));

  useEffect(() => {
    const id = window.setInterval(() => {
      setTimeLeft(computeTimeLeft(Date.now()));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="shrink-0 min-h-[38px] bg-[#162d22] text-[#faf7f2] border-b border-[#254536] px-4 py-1.5 flex items-center justify-between gap-3 z-40">
      <div className="w-6 shrink-0" aria-hidden="true" />

      <div className="flex items-center justify-center flex-wrap gap-x-4 gap-y-1 min-w-0 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <Gift className="w-3.5 h-3.5 text-[#e6c78b] shrink-0" aria-hidden="true" />
          <span className="font-semibold text-[#faf7f2] truncate">
            Christmas Studio Edition
          </span>
          <span className="text-[#d8cfc2] truncate">
            · Seasonal Gold Silk Backdrops &amp; Unlimited Batch Cutouts
          </span>
        </div>

        <div
          className="flex items-center gap-1 font-mono text-[11px] tabular-nums text-[#e6c78b]"
          aria-label="Countdown to Christmas"
        >
          <span>{timeLeft.days}d</span>
          <span aria-hidden="true">:</span>
          <span>{timeLeft.hours}h</span>
          <span aria-hidden="true">:</span>
          <span>{timeLeft.minutes}m</span>
          <span aria-hidden="true">:</span>
          <span>{timeLeft.seconds}s</span>
        </div>

        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-semibold bg-[#e6c78b] hover:bg-[#f0d8a8] text-[#1c1917] rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Try Holiday Studio</span>
          <ArrowRight className="w-3 h-3" aria-hidden="true" />
        </button>
      </div>

      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss Christmas banner"
        className="p-1 text-[#cbd5ce] hover:text-white rounded transition-colors shrink-0 cursor-pointer"
      >
        <X className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
};
