import React from "react";
import { X } from "lucide-react";

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUTS = [
  { keys: "V", action: "Switch to View / Inspect mode" },
  { keys: "W", action: "Magic Wand (click enclosed gaps to erase)" },
  { keys: "E", action: "Erase Brush (remove background regions)" },
  { keys: "R", action: "Restore Brush (paint back foreground)" },
  { keys: "[ / ]", action: "Decrease / increase brush diameter" },
  { keys: "Ctrl / Cmd + Z", action: "Undo mask stroke" },
  { keys: "Ctrl / Cmd + Shift + Z", action: "Redo mask stroke" },
];

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1c1917]/45 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-xl shadow-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-title"
      >
        <div className="px-5 py-4 border-b border-[var(--border-line)] flex items-center justify-between">
          <h2 id="shortcuts-title" className="font-display text-lg font-semibold text-[var(--text-main)]">
            Studio Keyboard Shortcuts
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts"
            className="p-1 text-[var(--text-soft)] hover:text-[var(--text-main)] rounded-md cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="divide-y divide-[var(--border-line)] px-5 py-2">
          {SHORTCUTS.map((row) => (
            <div key={row.keys} className="py-2.5 flex items-center justify-between gap-4">
              <span className="text-xs text-[var(--text-muted)]">{row.action}</span>
              <kbd className="px-2 py-1 text-[11px] font-mono text-[var(--text-main)] bg-[var(--bg-subtle)] border border-[var(--border-line)] rounded whitespace-nowrap">
                {row.keys}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
