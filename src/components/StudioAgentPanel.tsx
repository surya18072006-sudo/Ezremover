import React, { useEffect, useRef, useState } from "react";
import { ArrowUp, Bot, Check, Sparkles } from "lucide-react";
import { AgentMessage, StudioPhotoItem } from "../types/studio";

interface StudioAgentPanelProps {
  activePhoto: StudioPhotoItem | null;
  totalPhotos: number;
  messages: AgentMessage[];
  isRunning: boolean;
  onSendPrompt: (prompt: string) => void;
}

const QUICK_PROMPTS = [
  "Apply Gold Silk studio backdrop with warm tone on all photos",
  "Prep all photos for Amazon pure white 1:1 with contact shadow",
  "Clean edges and trim halo on this cutout",
  "Set all to 4:5 warm stone catalog with 14% margin",
];

export const StudioAgentPanel: React.FC<StudioAgentPanelProps> = ({
  activePhoto,
  totalPhotos,
  messages,
  isRunning,
  onSendPrompt,
}) => {
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isRunning]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isRunning) return;
    setInput("");
    onSendPrompt(trimmed);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[var(--bg-surface)]">
      {/* Context Summary Header */}
      <div className="px-4 py-3 border-b border-[var(--border-line)] bg-[var(--bg-canvas)]/70">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-main)]">
          <Bot className="w-3.5 h-3.5 text-[var(--accent-highlight)] shrink-0" aria-hidden="true" />
          <span>Studio Retouch Agent</span>
        </div>
        <p className="text-[11px] text-[var(--text-muted)] mt-1 truncate tabular-nums">
          {activePhoto
            ? `${activePhoto.analysis?.subjectLabel || activePhoto.name} · ${totalPhotos} in batch`
            : `${totalPhotos} photos in batch`}
        </p>
      </div>

      {/* Conversation History */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="space-y-3">
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              Ask the agent to refine edges, swap backdrops, standardize aspect ratios, or style your entire batch in one command.
            </p>
            <div className="space-y-1.5">
              <span className="text-[11px] font-medium text-[var(--text-soft)] block">
                Quick Commands
              </span>
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={isRunning || totalPhotos === 0}
                  onClick={() => onSendPrompt(prompt)}
                  className="w-full text-left px-3 py-2 text-xs text-[var(--text-main)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] border border-[var(--border-line)] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`space-y-1.5 ${
                msg.role === "user" ? "pl-6" : "pr-2"
              }`}
            >
              <div
                className={`rounded-lg px-3 py-2 text-xs leading-relaxed ${
                  msg.role === "user"
                    ? "bg-[var(--accent-bg)] text-[var(--accent-fg)]"
                    : msg.error
                      ? "bg-amber-50 text-amber-900 border border-amber-200"
                      : "bg-[var(--bg-canvas)] text-[var(--text-main)] border border-[var(--border-line)]"
                }`}
              >
                {msg.text}
              </div>

              {msg.appliedLabels && msg.appliedLabels.length > 0 && (
                <div className="space-y-1 pl-1">
                  {msg.appliedLabels.map((label, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]"
                    >
                      <Check className="w-3 h-3 text-emerald-700 shrink-0" aria-hidden="true" />
                      <span className="truncate">{label}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        )}

        {isRunning && (
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] px-1">
            <Sparkles className="w-3.5 h-3.5 text-[var(--accent-highlight)] animate-spin" aria-hidden="true" />
            <span>Applying studio edits...</span>
          </div>
        )}
      </div>

      {/* Prompt Input */}
      <form
        onSubmit={handleSubmit}
        className="p-3 border-t border-[var(--border-line)] bg-[var(--bg-canvas)]/70 shrink-0"
      >
        <div className="flex items-end gap-2 bg-[var(--bg-surface)] border border-[var(--border-strong)] focus-within:border-[var(--accent-highlight)] rounded-lg p-1.5">
          <textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            placeholder="e.g. Gold silk backdrop, 1:1, contact shadow on all..."
            disabled={isRunning || totalPhotos === 0}
            className="flex-1 resize-none bg-transparent px-1.5 py-1 text-xs text-[var(--text-main)] placeholder:text-[var(--text-soft)] focus:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!input.trim() || isRunning || totalPhotos === 0}
            aria-label="Send command to Studio Agent"
            className="p-2 text-[var(--accent-fg)] bg-[var(--accent-bg)] hover:bg-[var(--accent-hover)] disabled:opacity-35 disabled:cursor-not-allowed rounded-md transition-colors shrink-0 cursor-pointer"
          >
            <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </form>
    </div>
  );
};
