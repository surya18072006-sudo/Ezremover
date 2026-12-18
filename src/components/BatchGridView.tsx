import React from "react";
import { Archive, ArrowLeft, Check, Download, ExternalLink, Sparkles, Trash2 } from "lucide-react";
import { StudioPhotoItem } from "../types/studio";

interface BatchGridViewProps {
  photos: StudioPhotoItem[];
  activeId: string | null;
  onOpenInStudio: (id: string) => void;
  onToggleSelected: (id: string) => void;
  onToggleSelectAll: () => void;
  onRemovePhoto: (id: string) => void;
  onProcessAll: () => void;
  onAiAnalyzeBatch: () => void;
  onDownloadItem: (id: string) => void;
  onDownloadZip: () => void;
  onOpenExportZip: () => void;
  onGoOverview: () => void;
  onBackToStudio: () => void;
  isBatchProcessing: boolean;
  isAiBatchRunning: boolean;
}

export const BatchGridView: React.FC<BatchGridViewProps> = ({
  photos,
  activeId,
  onOpenInStudio,
  onToggleSelected,
  onToggleSelectAll,
  onRemovePhoto,
  onProcessAll,
  onAiAnalyzeBatch,
  onDownloadItem,
  onDownloadZip,
  onOpenExportZip,
  onGoOverview,
  onBackToStudio,
  isBatchProcessing,
  isAiBatchRunning,
}) => {
  const readyCount = photos.filter((p) => p.status === "ready").length;
  const selectedCount = photos.filter((p) => p.selected).length;
  const allSelected = photos.length > 0 && selectedCount === photos.length;

  return (
    <main className="flex-1 bg-[var(--bg-canvas)] overflow-y-auto p-8">
      <div className="max-w-[1280px] mx-auto space-y-6">
        {/* Batch Summary Header */}
        <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-xl px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-semibold text-[var(--text-main)]">
              Batch Contact Sheet
            </h1>
            <p className="text-xs text-[var(--text-muted)] mt-0.5 tabular-nums">
              {photos.length} total photos · {readyCount} cut out · {selectedCount} selected
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onGoOverview}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-subtle)] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Overview</span>
            </button>
            <button
              type="button"
              onClick={onBackToStudio}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[var(--accent-highlight)] hover:bg-[var(--accent-tint)] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back to Process</span>
            </button>
            <button
              type="button"
              onClick={onToggleSelectAll}
              disabled={photos.length === 0}
              className="px-3.5 py-2 text-xs font-medium text-[var(--text-main)] bg-[var(--bg-surface)] border border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {allSelected ? "Deselect All" : "Select All"}
            </button>
            <button
              type="button"
              onClick={onProcessAll}
              disabled={photos.length === 0 || isBatchProcessing}
              className="px-3.5 py-2 text-xs font-semibold text-[var(--text-main)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-muted)] border border-[var(--border-line)] disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {isBatchProcessing ? "Cutting Batch..." : "Auto-Cut All"}
            </button>
            <button
              type="button"
              onClick={onAiAnalyzeBatch}
              disabled={photos.length === 0 || isAiBatchRunning}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[var(--text-main)] bg-[var(--accent-tint)] hover:bg-[var(--bg-muted)] border border-[var(--border-strong)] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[var(--accent-highlight)]" aria-hidden="true" />
              <span>{isAiBatchRunning ? "Analyzing Batch..." : "AI Smart Cut Batch"}</span>
            </button>
            <button
              type="button"
              onClick={onDownloadZip}
              disabled={readyCount === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[var(--accent-fg)] bg-[var(--accent-bg)] hover:bg-[var(--accent-hover)] disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Archive className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download .zip</span>
            </button>
            <button
              type="button"
              onClick={onOpenExportZip}
              disabled={readyCount === 0}
              className="px-3.5 py-2 text-xs font-medium text-[var(--text-main)] bg-[var(--bg-surface)] border border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Export Center
            </button>
          </div>
        </div>

        {/* Contact Sheet Grid */}
        {photos.length === 0 ? (
          <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-xl p-12 text-center">
            <p className="text-sm font-medium text-[var(--text-main)]">No photos in batch queue.</p>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              Add photos from the left queue sidebar or return to Studio Canvas.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-3 xl:grid-cols-4 gap-5">
            {photos.map((item) => {
              const isActive = item.id === activeId;
              return (
                <div
                  key={item.id}
                  className={`bg-[var(--bg-surface)] border rounded-xl overflow-hidden flex flex-col transition-colors ${
                    isActive ? "border-[var(--accent-highlight)]" : "border-[var(--border-line)]"
                  }`}
                >
                  <div className="relative aspect-square checkerboard-bg border-b border-[var(--border-line)] p-4 flex items-center justify-center">
                    <img
                      src={item.previewThumbUrl || item.originalUrl}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="max-w-full max-h-full object-contain"
                    />
                    <button
                      type="button"
                      aria-label={`Select ${item.name}`}
                      onClick={() => onToggleSelected(item.id)}
                      className={`absolute top-3 left-3 w-5 h-5 rounded border flex items-center justify-center transition-colors cursor-pointer ${
                        item.selected
                          ? "bg-[var(--accent-bg)] border-[var(--accent-bg)] text-[var(--accent-fg)]"
                          : "bg-[var(--bg-surface)]/95 border-[var(--border-strong)] text-transparent hover:border-[var(--text-muted)]"
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-main)] truncate">
                        {item.analysis?.subjectLabel || item.name}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] tabular-nums mt-0.5 truncate">
                        {item.width}×{item.height} · {item.recipe.backdrop} ·{" "}
                        {item.status === "ready"
                          ? "Ready"
                          : item.status === "processing"
                            ? "Cutting"
                            : "Pending"}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-line)]">
                      <button
                        type="button"
                        onClick={() => onOpenInStudio(item.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-highlight)] hover:underline cursor-pointer whitespace-nowrap"
                      >
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Edit Cutout</span>
                      </button>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onDownloadItem(item.id)}
                          title="Download photo"
                          className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-subtle)] rounded-md transition-colors cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemovePhoto(item.id)}
                          title="Remove from queue"
                          className="p-1.5 text-[var(--text-soft)] hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
};
