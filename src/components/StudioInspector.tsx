import React from "react";
import { Archive, Bot, CopyCheck, Download, ImagePlus, RotateCcw, Sliders } from "lucide-react";
import { BACKDROP_PRESETS } from "../lib/studioEngine";
import {
  AgentMessage,
  AspectRatioId,
  BackdropId,
  CutoutRecipe,
  ShadowStyle,
  StudioPhotoItem,
} from "../types/studio";
import { StudioAgentPanel } from "./StudioAgentPanel";

interface StudioInspectorProps {
  photo: StudioPhotoItem | null;
  totalPhotos: number;
  panelMode: "inspector" | "agent";
  onChangePanelMode: (mode: "inspector" | "agent") => void;
  agentMessages: AgentMessage[];
  agentRunning: boolean;
  onSendAgentPrompt: (prompt: string) => void;
  onUpdateRecipe: (patch: Partial<CutoutRecipe>, rerunMask?: boolean) => void;
  onResetMask: () => void;
  onResetColor: () => void;
  onApplyToAll: () => void;
  onDownloadCurrent: () => void;
  onDownloadZip: () => void;
  batchSyncedNotice: boolean;
}

const ASPECT_OPTIONS: { id: AspectRatioId; label: string }[] = [
  { id: "original", label: "Orig" },
  { id: "1:1", label: "1:1" },
  { id: "4:5", label: "4:5" },
  { id: "3:4", label: "3:4" },
  { id: "16:9", label: "16:9" },
  { id: "9:16", label: "9:16" },
];

const SHADOW_OPTIONS: { id: ShadowStyle; label: string }[] = [
  { id: "none", label: "None" },
  { id: "contact", label: "Contact" },
  { id: "drop", label: "Drop" },
  { id: "float", label: "Float" },
];

export const StudioInspector: React.FC<StudioInspectorProps> = ({
  photo,
  totalPhotos,
  panelMode,
  onChangePanelMode,
  agentMessages,
  agentRunning,
  onSendAgentPrompt,
  onUpdateRecipe,
  onResetMask,
  onResetColor,
  onApplyToAll,
  onDownloadCurrent,
  onDownloadZip,
  batchSyncedNotice,
}) => {
  const modeHeader = (
    <div className="px-3 py-2 border-b border-[var(--border-line)] shrink-0 bg-[var(--bg-surface)]">
      <div className="grid grid-cols-2 gap-1 p-1 bg-[var(--bg-subtle)] rounded-lg">
        <button
          type="button"
          onClick={() => onChangePanelMode("inspector")}
          className={`inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
            panelMode === "inspector"
              ? "bg-[var(--bg-surface)] text-[var(--text-main)] shadow-xs"
              : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
          }`}
        >
          <Sliders className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Inspector</span>
        </button>
        <button
          type="button"
          onClick={() => onChangePanelMode("agent")}
          className={`inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
            panelMode === "agent"
              ? "bg-[var(--bg-surface)] text-[var(--text-main)] shadow-xs"
              : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
          }`}
        >
          <Bot className="w-3.5 h-3.5" aria-hidden="true" />
          <span>AI Agent</span>
        </button>
      </div>
    </div>
  );

  if (panelMode === "agent") {
    return (
      <aside className="w-[300px] shrink-0 bg-[var(--bg-surface)] border-l border-[var(--border-line)] flex flex-col h-full min-h-0">
        {modeHeader}
        <StudioAgentPanel
          activePhoto={photo}
          totalPhotos={totalPhotos}
          messages={agentMessages}
          isRunning={agentRunning}
          onSendPrompt={onSendAgentPrompt}
        />
      </aside>
    );
  }

  if (!photo) {
    return (
      <aside className="w-[300px] shrink-0 bg-[var(--bg-surface)] border-l border-[var(--border-line)] flex flex-col h-full min-h-0">
        {modeHeader}
        <div className="flex-1 p-6 flex items-center justify-center">
          <p className="text-xs text-[var(--text-soft)] text-center">
            Select a photo from the queue to inspect cutout and studio backdrop settings.
          </p>
        </div>
      </aside>
    );
  }

  const { recipe } = photo;

  return (
    <aside className="w-[300px] shrink-0 bg-[var(--bg-surface)] border-l border-[var(--border-line)] flex flex-col h-full min-h-0">
      {modeHeader}
      <div className="flex-1 overflow-y-auto divide-y divide-[var(--border-line)]">
        {/* Section 1: Cutout & Edges */}
        <section className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-[var(--text-main)]">
              01. Cutout &amp; Edges
            </h3>
            <button
              type="button"
              onClick={onResetMask}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Re-Cut</span>
            </button>
          </div>

          <SliderRow
            label="Tolerance"
            value={recipe.sensitivity}
            min={10}
            max={80}
            onChange={(v) => onUpdateRecipe({ sensitivity: v }, true)}
          />
          <SliderRow
            label="Edge Barrier"
            value={recipe.edgeStrength}
            min={0}
            max={100}
            onChange={(v) => onUpdateRecipe({ edgeStrength: v }, true)}
          />
          <SliderRow
            label="Edge Trim"
            value={recipe.edgeShift}
            min={-4}
            max={4}
            unit="px"
            onChange={(v) => onUpdateRecipe({ edgeShift: v }, false)}
          />
          <SliderRow
            label="Feather"
            value={recipe.feather}
            min={0}
            max={8}
            step={0.5}
            unit="px"
            onChange={(v) => onUpdateRecipe({ feather: v }, false)}
          />
          <SliderRow
            label="De-fringe"
            value={recipe.defringe}
            min={0}
            max={100}
            unit="%"
            onChange={(v) => onUpdateRecipe({ defringe: v }, false)}
          />
        </section>

        {/* Section 2: Studio Backdrop */}
        <section className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-[var(--text-main)]">
              02. Studio Backdrop
            </h3>
            {photo.analysis?.recommendedPreset && (
              <button
                type="button"
                onClick={() =>
                  onUpdateRecipe({ backdrop: photo.analysis!.recommendedPreset })
                }
                className="text-[11px] font-medium text-[var(--accent-highlight)] hover:underline cursor-pointer"
              >
                Use AI Pick
              </button>
            )}
          </div>

          <div className="grid grid-cols-4 gap-2">
            {BACKDROP_PRESETS.map((preset) => {
              const active = recipe.backdrop === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  title={preset.label}
                  onClick={() => onUpdateRecipe({ backdrop: preset.id as BackdropId })}
                  className={`group flex flex-col items-center gap-1 p-1 rounded-md border transition-colors cursor-pointer ${
                    active
                      ? "border-[var(--accent-highlight)] bg-[var(--accent-tint)]"
                      : "border-[var(--border-line)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <span
                    style={
                      preset.swatchStyle === "checkerboard"
                        ? undefined
                        : { background: preset.swatchStyle }
                    }
                    className={`w-full h-7 rounded border border-[var(--border-line)] ${
                      preset.swatchStyle === "checkerboard" ? "checkerboard-bg-sm" : ""
                    }`}
                  />
                  <span className="text-[10px] font-medium text-[var(--text-main)] truncate w-full text-center">
                    {preset.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Custom Color & Custom Image Backdrop Row */}
          <div className="grid grid-cols-2 gap-2">
            <label
              className={`flex items-center gap-2 p-1.5 rounded-md border transition-colors cursor-pointer ${
                recipe.backdrop === "custom"
                  ? "border-[var(--accent-highlight)] bg-[var(--accent-tint)]"
                  : "border-[var(--border-line)] hover:border-[var(--border-strong)]"
              }`}
            >
              <span
                style={{ backgroundColor: recipe.customColor }}
                className="w-6 h-6 shrink-0 rounded border border-[var(--border-line)] relative overflow-hidden"
              >
                <input
                  type="color"
                  value={recipe.customColor}
                  onChange={(e) =>
                    onUpdateRecipe({
                      backdrop: "custom",
                      customColor: e.target.value,
                    })
                  }
                  className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                  aria-label="Custom backdrop color"
                />
              </span>
              <span className="text-[11px] font-medium text-[var(--text-main)] truncate">
                Custom Color
              </span>
            </label>

            <label
              className={`flex items-center gap-2 p-1.5 rounded-md border transition-colors cursor-pointer relative overflow-hidden ${
                recipe.backdrop === "custom-image"
                  ? "border-[var(--accent-highlight)] bg-[var(--accent-tint)]"
                  : "border-[var(--border-line)] hover:border-[var(--border-strong)]"
              }`}
            >
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                aria-label="Upload custom background image"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const url = URL.createObjectURL(file);
                    onUpdateRecipe({
                      backdrop: "custom-image",
                      customImageUrl: url,
                    });
                    e.target.value = "";
                  }
                }}
              />
              {recipe.customImageUrl ? (
                <img
                  src={recipe.customImageUrl}
                  alt=""
                  className="w-6 h-6 shrink-0 rounded object-cover border border-[var(--border-line)]"
                />
              ) : (
                <span className="w-6 h-6 shrink-0 rounded bg-[var(--bg-subtle)] border border-[var(--border-line)] flex items-center justify-center text-[var(--text-muted)]">
                  <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              )}
              <span className="text-[11px] font-medium text-[var(--text-main)] truncate">
                Upload BG
              </span>
            </label>
          </div>
        </section>

        {/* Section 3: Framing & Shadow */}
        <section className="p-4 space-y-3">
          <h3 className="text-xs font-semibold text-[var(--text-main)]">
            03. Framing &amp; Shadow
          </h3>

          <div>
            <span className="text-[11px] font-medium text-[var(--text-muted)] block mb-1.5">
              Aspect Ratio
            </span>
            <div className="grid grid-cols-6 gap-1">
              {ASPECT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateRecipe({ aspectRatio: opt.id })}
                  className={`py-1.5 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                    recipe.aspectRatio === opt.id
                      ? "bg-[var(--accent-bg)] text-[var(--accent-fg)] border-[var(--accent-bg)]"
                      : "bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-line)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-xs text-[var(--text-main)]">Auto-Center Subject</span>
            <button
              type="button"
              role="switch"
              aria-checked={recipe.autoCenter}
              onClick={() => onUpdateRecipe({ autoCenter: !recipe.autoCenter })}
              className={`w-9 h-5 rounded-full transition-colors p-0.5 cursor-pointer ${
                recipe.autoCenter ? "bg-[var(--accent-bg)]" : "bg-[var(--border-strong)]"
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-white shadow transition-transform ${
                  recipe.autoCenter ? "translate-x-4" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          {recipe.autoCenter && (
            <SliderRow
              label="Margin"
              value={recipe.padding}
              min={4}
              max={32}
              unit="%"
              onChange={(v) => onUpdateRecipe({ padding: v })}
            />
          )}

          <div>
            <span className="text-[11px] font-medium text-[var(--text-muted)] block mb-1.5">
              Studio Shadow
            </span>
            <div className="grid grid-cols-4 gap-1 p-1 bg-[var(--bg-subtle)] rounded-lg">
              {SHADOW_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateRecipe({ shadowStyle: opt.id })}
                  className={`py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                    recipe.shadowStyle === opt.id
                      ? "bg-[var(--bg-surface)] text-[var(--text-main)] shadow-xs"
                      : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {recipe.shadowStyle !== "none" && (
            <SliderRow
              label="Shadow Intensity"
              value={recipe.shadowOpacity}
              min={5}
              max={80}
              unit="%"
              onChange={(v) => onUpdateRecipe({ shadowOpacity: v })}
            />
          )}
        </section>

        {/* Section 4: Lighting & Color */}
        <section className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-[var(--text-main)]">
              04. Subject Tone
            </h3>
            <button
              type="button"
              onClick={onResetColor}
              className="text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
            >
              Reset
            </button>
          </div>
          <SliderRow
            label="Exposure"
            value={recipe.exposure}
            min={-30}
            max={30}
            onChange={(v) => onUpdateRecipe({ exposure: v })}
          />
          <SliderRow
            label="Contrast"
            value={recipe.contrast}
            min={-30}
            max={30}
            onChange={(v) => onUpdateRecipe({ contrast: v })}
          />
          <SliderRow
            label="Saturation"
            value={recipe.saturation}
            min={-50}
            max={50}
            onChange={(v) => onUpdateRecipe({ saturation: v })}
          />
          <SliderRow
            label="Warmth"
            value={recipe.warmth}
            min={-30}
            max={30}
            onChange={(v) => onUpdateRecipe({ warmth: v })}
          />
        </section>
      </div>

      {/* Inspector Action Footer */}
      <div className="p-4 border-t border-[var(--border-line)] bg-[var(--bg-canvas)]/70 space-y-2 shrink-0">
        <button
          type="button"
          onClick={onApplyToAll}
          disabled={totalPhotos < 2}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[var(--text-main)] bg-[var(--bg-surface)] border border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          <CopyCheck className="w-3.5 h-3.5" aria-hidden="true" />
          <span>
            {batchSyncedNotice
              ? "Synced to All Photos"
              : `Apply Recipe to All (${totalPhotos})`}
          </span>
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onDownloadCurrent}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[var(--accent-fg)] bg-[var(--accent-bg)] hover:bg-[var(--accent-hover)] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download PNG</span>
          </button>

          <button
            type="button"
            onClick={onDownloadZip}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[var(--text-main)] bg-[var(--accent-tint)] hover:bg-[var(--bg-muted)] border border-[var(--border-strong)] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Archive className="w-3.5 h-3.5 text-[var(--accent-highlight)]" aria-hidden="true" />
            <span>Download .zip</span>
          </button>
        </div>
      </div>
    </aside>
  );
};

interface SliderRowProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
}

const SliderRow: React.FC<SliderRowProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  unit = "",
  onChange,
}) => {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-[var(--text-muted)]">{label}</span>
        <span className="font-mono text-[11px] text-[var(--text-main)] tabular-nums">
          {value > 0 && min < 0 ? `+${value}` : value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="studio-slider w-full"
      />
    </div>
  );
};
