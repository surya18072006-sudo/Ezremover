import React, { useRef, useState } from "react";
import { Check, ImagePlus, Layers, Sparkles, Trash2, Upload } from "lucide-react";
import { StudioPhotoItem } from "../types/studio";

interface BatchQueueSidebarProps {
  photos: StudioPhotoItem[];
  activeId: string | null;
  onSelectActive: (id: string) => void;
  onToggleSelected: (id: string) => void;
  onToggleSelectAll: () => void;
  onUploadFiles: (files: FileList | File[]) => void;
  onRemovePhoto: (id: string) => void;
  onProcessAll: () => void;
  isBatchProcessing: boolean;
}

export const BatchQueueSidebar: React.FC<BatchQueueSidebarProps> = ({
  photos,
  activeId,
  onSelectActive,
  onToggleSelected,
  onToggleSelectAll,
  onUploadFiles,
  onRemovePhoto,
  onProcessAll,
  isBatchProcessing,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [filter, setFilter] = useState<"all" | "ready" | "pending">("all");
  const [isDragging, setIsDragging] = useState(false);

  const filteredPhotos = photos.filter((item) => {
    if (filter === "ready") return item.status === "ready";
    if (filter === "pending") return item.status === "pending" || item.status === "processing";
    return true;
  });

  const selectedCount = photos.filter((p) => p.selected).length;
  const allSelected = photos.length > 0 && selectedCount === photos.length;

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onUploadFiles(e.dataTransfer.files);
    }
  };

  return (
    <aside className="w-[272px] shrink-0 bg-[var(--bg-surface)] border-r border-[var(--border-line)] flex flex-col h-full min-h-0">
      {/* Upload Dropzone */}
      <div className="p-4 border-b border-[var(--border-line)]">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,.zip"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              onUploadFiles(e.target.files);
              e.target.value = "";
            }
          }}
        />
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded-lg border border-dashed p-3.5 text-center transition-colors ${
            isDragging
              ? "border-[var(--accent-highlight)] bg-[var(--accent-tint)]"
              : "border-[var(--border-strong)] bg-[var(--bg-canvas)]/70 hover:border-[var(--text-soft)]"
          }`}
        >
          <div className="flex flex-col items-center gap-2">
            <Upload className="w-4 h-4 text-[var(--text-muted)]" aria-hidden="true" />
            <p className="text-xs text-[var(--text-muted)] leading-snug">
              Drop photos or a .zip batch here
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--text-main)] bg-[var(--bg-surface)] border border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add Photos</span>
            </button>
          </div>
        </div>
      </div>

      {/* Queue Controls */}
      <div className="px-4 py-3 border-b border-[var(--border-line)] flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[var(--text-main)] tabular-nums">
            Queue ({photos.length})
          </span>
          <button
            type="button"
            onClick={onToggleSelectAll}
            disabled={photos.length === 0}
            className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-main)] disabled:opacity-40 cursor-pointer whitespace-nowrap"
          >
            {allSelected ? "Deselect all" : "Select all"}
          </button>
        </div>

        {/* Segmented Filter Tabs */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-[var(--bg-subtle)] rounded-lg">
          {(["all", "ready", "pending"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-2 py-1 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap cursor-pointer ${
                filter === tab
                  ? "bg-[var(--bg-surface)] text-[var(--text-main)] shadow-xs"
                  : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onProcessAll}
          disabled={photos.length === 0 || isBatchProcessing}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[var(--accent-fg)] bg-[var(--accent-bg)] hover:bg-[var(--accent-hover)] disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{isBatchProcessing ? "Processing Batch..." : "Auto-Cut All"}</span>
        </button>
      </div>

      {/* Queue List */}
      <div className="flex-1 overflow-y-auto divide-y divide-[var(--border-line)]">
        {filteredPhotos.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <Layers className="w-6 h-6 text-[var(--text-soft)] mx-auto mb-2" aria-hidden="true" />
            <p className="text-xs text-[var(--text-muted)]">No photos match this filter.</p>
          </div>
        ) : (
          filteredPhotos.map((item) => {
            const isActive = item.id === activeId;
            return (
              <div
                key={item.id}
                onClick={() => onSelectActive(item.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectActive(item.id);
                  }
                }}
                className={`group px-3 py-2.5 flex items-center gap-2.5 cursor-pointer transition-colors ${
                  isActive ? "bg-[var(--accent-tint)]" : "hover:bg-[var(--bg-subtle)]/60"
                }`}
              >
                <button
                  type="button"
                  aria-label={`Select ${item.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleSelected(item.id);
                  }}
                  className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                    item.selected
                      ? "bg-[var(--accent-bg)] border-[var(--accent-bg)] text-[var(--accent-fg)]"
                      : "border-[var(--border-strong)] bg-[var(--bg-surface)] hover:border-[var(--text-muted)]"
                  }`}
                >
                  {item.selected && <Check className="w-3 h-3" aria-hidden="true" />}
                </button>

                <div className="w-11 h-11 rounded-md border border-[var(--border-line)] checkerboard-bg-sm overflow-hidden shrink-0 flex items-center justify-center">
                  <img
                    src={item.previewThumbUrl || item.originalUrl}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium truncate text-[var(--text-main)]">
                    {item.analysis?.subjectLabel || item.name}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] tabular-nums truncate mt-0.5">
                    {item.width > 0 ? `${item.width}×${item.height}` : "Loading"}
                    {" · "}
                    {item.status === "ready"
                      ? "Ready"
                      : item.status === "processing"
                        ? "Cutting"
                        : item.status === "error"
                          ? "Error"
                          : "Pending"}
                  </p>
                </div>

                <button
                  type="button"
                  aria-label={`Remove ${item.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemovePhoto(item.id);
                  }}
                  className="p-1.5 text-[var(--text-soft)] hover:text-red-600 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity rounded cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
};
