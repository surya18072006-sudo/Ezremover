import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Eraser,
  Eye,
  Image as ImageIcon,
  Maximize2,
  MousePointer,
  Paintbrush,
  Redo2,
  SlidersHorizontal,
  Sparkles,
  SplitSquareHorizontal,
  Undo2,
  Upload,
  Wand2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  ensureBackdropImageLoaded,
  getCachedBackdropImage,
  GOLD_SILK_BACKDROP_URL,
  renderStudioComposition,
} from "../lib/studioEngine";
import { StudioPhotoItem, ToolMode } from "../types/studio";

interface StudioCanvasProps {
  photo: StudioPhotoItem | null;
  toolMode: ToolMode;
  onChangeTool: (mode: ToolMode) => void;
  brushSize: number;
  onChangeBrushSize: (size: number) => void;
  wandTolerance: number;
  onChangeWandTolerance: (val: number) => void;
  onPaintMask: (
    x: number,
    y: number,
    mode: "erase" | "restore",
    isStart: boolean
  ) => void;
  onEndStroke: () => void;
  onMagicWandClick: (x: number, y: number) => void;
  onUndo: () => void;
  onRedo: () => void;
  onRunAiSmartCut: () => void;
  onUploadFiles: (files: FileList | File[]) => void;
  onLoadSamples: () => void;
  onGoOverview: () => void;
}

export const StudioCanvas: React.FC<StudioCanvasProps> = ({
  photo,
  toolMode,
  onChangeTool,
  brushSize,
  onChangeBrushSize,
  wandTolerance,
  onChangeWandTolerance,
  onPaintMask,
  onEndStroke,
  onMagicWandClick,
  onUndo,
  onRedo,
  onRunAiSmartCut,
  onUploadFiles,
  onLoadSamples,
  onGoOverview,
}) => {
  const compositeCanvasRef = useRef<HTMLCanvasElement>(null);
  const originalCanvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [zoom, setZoom] = useState<number>(1);
  const [showBefore, setShowBefore] = useState<boolean>(false);
  const [splitCompare, setSplitCompare] = useState<boolean>(false);
  const [splitPercent, setSplitPercent] = useState<number>(50);
  const [isPainting, setIsPainting] = useState<boolean>(false);
  const [isDraggingSplit, setIsDraggingSplit] = useState<boolean>(false);
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number } | null>(null);
  const [backdropTick, setBackdropTick] = useState<number>(0);

  const transformRef = useRef<{
    drawX: number;
    drawY: number;
    drawW: number;
    drawH: number;
    cropX: number;
    cropY: number;
    cropW: number;
    cropH: number;
  } | null>(null);

  // Render live studio composite whenever source, mask, recipe, or image backdrop changes
  useEffect(() => {
    if (!photo || !photo.sourceData || !photo.baseMask || !compositeCanvasRef.current) {
      return;
    }

    let cancelled = false;
    if (photo.recipe.backdrop === "gold-silk" || photo.recipe.backdrop === "custom-image") {
      const bgUrl =
        photo.recipe.backdrop === "gold-silk"
          ? GOLD_SILK_BACKDROP_URL
          : photo.recipe.customImageUrl;
      if (bgUrl && !getCachedBackdropImage(bgUrl)) {
        ensureBackdropImageLoaded(bgUrl)
          .then(() => {
            if (!cancelled) setBackdropTick((t) => t + 1);
          })
          .catch(() => {});
      }
    }

    const tx = renderStudioComposition(
      compositeCanvasRef.current,
      photo.sourceData,
      photo.baseMask,
      photo.recipe,
      0
    );
    transformRef.current = tx;

    // Also render aligned original photo into originalCanvasRef for Split Compare
    if (originalCanvasRef.current) {
      const orig = originalCanvasRef.current;
      const outW = compositeCanvasRef.current.width;
      const outH = compositeCanvasRef.current.height;
      if (orig.width !== outW) orig.width = outW;
      if (orig.height !== outH) orig.height = outH;
      const oCtx = orig.getContext("2d");
      if (oCtx) {
        oCtx.clearRect(0, 0, outW, outH);
        const srcCanvas = document.createElement("canvas");
        srcCanvas.width = photo.sourceData.width;
        srcCanvas.height = photo.sourceData.height;
        srcCanvas.getContext("2d")!.putImageData(photo.sourceData, 0, 0);
        oCtx.fillStyle = "#f1f5f9";
        oCtx.fillRect(0, 0, outW, outH);
        oCtx.drawImage(
          srcCanvas,
          tx.cropX,
          tx.cropY,
          tx.cropW,
          tx.cropH,
          tx.drawX,
          tx.drawY,
          tx.drawW,
          tx.drawH
        );
      }
    }

    return () => {
      cancelled = true;
    };
  }, [photo, backdropTick]);

  /** Map pointer client coordinates on the canvas back to working source pixel coordinates */
  const mapClientToSource = (clientX: number, clientY: number): { x: number; y: number } | null => {
    const canvas = compositeCanvasRef.current;
    const tx = transformRef.current;
    if (!canvas || !tx) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;

    const canvasX = ((clientX - rect.left) / rect.width) * canvas.width;
    const canvasY = ((clientY - rect.top) / rect.height) * canvas.height;

    const srcX = ((canvasX - tx.drawX) / Math.max(1, tx.drawW)) * tx.cropW + tx.cropX;
    const srcY = ((canvasY - tx.drawY) / Math.max(1, tx.drawH)) * tx.cropH + tx.cropY;
    return { x: srcX, y: srcY };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!photo || toolMode === "view" || splitCompare || showBefore) return;
    const pt = mapClientToSource(e.clientX, e.clientY);
    if (!pt) return;

    if (toolMode === "wand") {
      onMagicWandClick(pt.x, pt.y);
      return;
    }

    if (toolMode === "erase" || toolMode === "restore") {
      e.currentTarget.setPointerCapture(e.pointerId);
      setIsPainting(true);
      onPaintMask(pt.x, pt.y, toolMode, true);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = compositeCanvasRef.current;
    if (canvas) {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const scaleX = canvas.offsetWidth / rect.width;
        const scaleY = canvas.offsetHeight / rect.height;
        setHoverPos({
          x: (e.clientX - rect.left) * scaleX,
          y: (e.clientY - rect.top) * scaleY,
        });
      }
    }
    if (!isPainting || (toolMode !== "erase" && toolMode !== "restore")) return;
    const pt = mapClientToSource(e.clientX, e.clientY);
    if (pt) {
      onPaintMask(pt.x, pt.y, toolMode, false);
    }
  };

  const handlePointerUp = () => {
    if (isPainting) {
      setIsPainting(false);
      onEndStroke();
    }
  };

  const handleSplitPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingSplit || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const pct = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
    setSplitPercent(Math.max(4, Math.min(96, pct)));
  };

  if (!photo) {
    return (
      <main className="flex-1 bg-[var(--bg-canvas)] flex items-center justify-center p-8">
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
        <div className="max-w-md w-full bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-xl p-8 text-center">
          <div className="w-11 h-11 rounded-lg bg-[var(--bg-subtle)] flex items-center justify-center mx-auto mb-4">
            <Upload className="w-5 h-5 text-[var(--text-muted)]" aria-hidden="true" />
          </div>
          <h2 className="font-display text-2xl font-semibold text-[var(--text-main)]">
            Batch Studio Ready
          </h2>
          <p className="text-sm text-[var(--text-muted)] mt-1.5 leading-relaxed">
            Upload product photos, portraits, or catalog shots to remove backgrounds, refine edges, and export uniform studio assets.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] bg-[var(--accent-bg)] hover:bg-[var(--accent-hover)] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Browse Photos
            </button>
            <button
              type="button"
              onClick={onLoadSamples}
              className="px-4 py-2 text-xs font-semibold text-[var(--text-main)] bg-[var(--bg-surface)] border border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Load Sample Set
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 bg-[var(--bg-canvas)] flex flex-col min-w-0 h-full overflow-hidden">
      {/* Canvas Tool Bar */}
      <div className="h-12 shrink-0 bg-[var(--bg-surface)] border-b border-[var(--border-line)] px-4 flex items-center justify-between gap-4 overflow-x-auto">
        {/* Left: Back to Overview + Precision Tools */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onGoOverview}
            title="Back to Overview (Before Process)"
            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-subtle)] rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Overview</span>
          </button>

          <div className="flex items-center gap-1 p-1 bg-[var(--bg-subtle)] rounded-lg">
            <button
              type="button"
              onClick={() => onChangeTool("view")}
              title="View / Inspect (V)"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                toolMode === "view"
                  ? "bg-[var(--bg-surface)] text-[var(--text-main)] shadow-xs"
                  : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
              }`}
            >
              <MousePointer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>View</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowBefore(false);
                setSplitCompare(false);
                onChangeTool("wand");
              }}
              title="Magic Wand Erase (W)"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                toolMode === "wand"
                  ? "bg-[var(--bg-surface)] text-[var(--text-main)] shadow-xs"
                  : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
              }`}
            >
              <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Wand</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowBefore(false);
                setSplitCompare(false);
                onChangeTool("erase");
              }}
              title="Erase Brush (E)"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                toolMode === "erase"
                  ? "bg-[var(--bg-surface)] text-[var(--text-main)] shadow-xs"
                  : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
              }`}
            >
              <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Erase</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowBefore(false);
                setSplitCompare(false);
                onChangeTool("restore");
              }}
              title="Restore Brush (R)"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                toolMode === "restore"
                  ? "bg-[var(--bg-surface)] text-[var(--text-main)] shadow-xs"
                  : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
              }`}
            >
              <Paintbrush className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Restore</span>
            </button>
          </div>

          {(toolMode === "erase" || toolMode === "restore") && (
            <div className="flex items-center gap-2 pl-2 border-l border-[var(--border-line)]">
              <span className="text-[11px] font-medium text-[var(--text-muted)] whitespace-nowrap">
                Brush
              </span>
              <input
                type="range"
                min={6}
                max={80}
                value={brushSize}
                onChange={(e) => onChangeBrushSize(Number(e.target.value))}
                aria-label="Brush size"
                className="studio-slider w-20"
              />
              <span className="text-[11px] font-mono text-[var(--text-main)] w-8 tabular-nums">
                {brushSize}px
              </span>
            </div>
          )}

          {toolMode === "wand" && (
            <div className="flex items-center gap-2 pl-2 border-l border-[var(--border-line)]">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--text-soft)]" aria-hidden="true" />
              <span className="text-[11px] font-medium text-[var(--text-muted)] whitespace-nowrap">
                Wand Tol
              </span>
              <input
                type="range"
                min={8}
                max={75}
                value={wandTolerance}
                onChange={(e) => onChangeWandTolerance(Number(e.target.value))}
                aria-label="Magic wand tolerance"
                className="studio-slider w-20"
              />
              <span className="text-[11px] font-mono text-[var(--text-main)] w-6 tabular-nums">
                {wandTolerance}
              </span>
            </div>
          )}
        </div>

        {/* Center / Right: Undo, Split Compare, Zoom, AI Smart Cut */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 pr-2 border-r border-[var(--border-line)]">
            <button
              type="button"
              onClick={onUndo}
              disabled={photo.maskHistory.length === 0}
              title="Undo"
              className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-subtle)] disabled:opacity-30 disabled:hover:bg-transparent rounded-md transition-colors cursor-pointer"
            >
              <Undo2 className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={photo.maskFuture.length === 0}
              title="Redo"
              className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-subtle)] disabled:opacity-30 disabled:hover:bg-transparent rounded-md transition-colors cursor-pointer"
            >
              <Redo2 className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setShowBefore((v) => !v);
              setSplitCompare(false);
            }}
            title="View original photo before processing"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
              showBefore
                ? "bg-[var(--accent-bg)] text-[var(--accent-fg)] border-[var(--accent-bg)]"
                : "bg-[var(--bg-surface)] text-[var(--text-main)] border-[var(--border-line)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Before</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowBefore(false);
              setSplitCompare((v) => !v);
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
              splitCompare
                ? "bg-[var(--accent-bg)] text-[var(--accent-fg)] border-[var(--accent-bg)]"
                : "bg-[var(--bg-surface)] text-[var(--text-main)] border-[var(--border-line)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            <SplitSquareHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Compare</span>
          </button>

          <div className="flex items-center gap-1 px-1.5 py-1 bg-[var(--bg-subtle)] rounded-md">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.4, Number((z - 0.15).toFixed(2))))}
              title="Zoom Out"
              className="p-1 text-[var(--text-muted)] hover:text-[var(--text-main)] rounded cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              title="Reset Zoom"
              className="px-1.5 text-[11px] font-mono text-[var(--text-main)] tabular-nums cursor-pointer"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.15).toFixed(2))))}
              title="Zoom In"
              className="p-1 text-[var(--text-muted)] hover:text-[var(--text-main)] rounded cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              title="Fit to Viewport"
              className="p-1 text-[var(--text-muted)] hover:text-[var(--text-main)] rounded cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={onRunAiSmartCut}
            disabled={photo.aiAnalyzing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[var(--text-main)] bg-[var(--accent-tint)] hover:bg-[var(--bg-muted)] border border-[var(--border-strong)] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[var(--accent-highlight)]" aria-hidden="true" />
            <span>{photo.aiAnalyzing ? "Analyzing..." : "AI Smart Cut"}</span>
          </button>
        </div>
      </div>

      {/* Main Viewport Stage */}
      <div className="flex-1 relative overflow-auto flex items-center justify-center p-8">
        <div
          ref={stageRef}
          onPointerMove={handleSplitPointerMove}
          onPointerUp={() => setIsDraggingSplit(false)}
          onPointerLeave={() => {
            setIsDraggingSplit(false);
            setHoverPos(null);
          }}
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: "center center",
          }}
          className="relative max-w-[660px] max-h-[620px] rounded-lg border border-[var(--border-strong)] shadow-sm overflow-hidden checkerboard-bg transition-transform duration-150 ease-out"
        >
          {/* Processed Studio Composition Canvas */}
          <canvas
            ref={compositeCanvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`block max-w-full max-h-[620px] w-auto h-auto select-none touch-none ${
              toolMode === "wand"
                ? "cursor-crosshair"
                : toolMode === "erase" || toolMode === "restore"
                  ? "cursor-none"
                  : "cursor-default"
            }`}
          />

          {/* Original Image Layer for Before Process & Before/After Split Curtain */}
          <canvas
            ref={originalCanvasRef}
            style={{
              clipPath: showBefore
                ? "inset(0 0% 0 0)"
                : splitCompare
                  ? `inset(0 ${100 - splitPercent}% 0 0)`
                  : "inset(0 100% 0 0)",
            }}
            className={`absolute inset-0 w-full h-full pointer-events-none ${
              showBefore || splitCompare ? "opacity-100" : "opacity-0"
            }`}
          />

          {showBefore && (
            <span className="pointer-events-none absolute top-3 left-3 px-2 py-0.5 bg-[#1c1917]/85 text-[#faf7f2] text-[10px] font-medium rounded whitespace-nowrap z-20">
              Before Process · Original
            </span>
          )}

          {/* Interactive Split Handle */}
          {!showBefore && splitCompare && (
            <div
              onPointerDown={(e) => {
                e.stopPropagation();
                setIsDraggingSplit(true);
              }}
              style={{ left: `${splitPercent}%` }}
              className="absolute inset-y-0 w-0.5 bg-white shadow-[0_0_0_1px_rgba(28,25,23,0.35)] cursor-ew-resize z-20"
            >
              <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow flex items-center justify-center text-[var(--text-main)]">
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              </div>
              <span className="absolute top-3 right-2 px-1.5 py-0.5 bg-[#1c1917]/80 text-[#faf7f2] text-[10px] font-medium rounded whitespace-nowrap">
                Original
              </span>
              <span className="absolute top-3 left-2 px-1.5 py-0.5 bg-[#1c1917]/80 text-[#faf7f2] text-[10px] font-medium rounded whitespace-nowrap">
                Studio
              </span>
            </div>
          )}

          {/* Custom Brush Cursor Ring */}
          {!splitCompare &&
            hoverPos &&
            (toolMode === "erase" || toolMode === "restore") && (
              <div
                style={{
                  left: hoverPos.x,
                  top: hoverPos.y,
                  width: brushSize,
                  height: brushSize,
                }}
                className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ${
                  toolMode === "erase"
                    ? "border-red-500 bg-red-500/10"
                    : "border-emerald-500 bg-emerald-500/10"
                }`}
              />
            )}
        </div>
      </div>

      {/* Clean Studio Footnote Strip */}
      <div className="h-9 shrink-0 bg-[var(--bg-surface)] border-t border-[var(--border-line)] px-5 flex items-center justify-between text-xs text-[var(--text-muted)] gap-4">
        <div className="flex items-center gap-2 min-w-0 truncate">
          <span className="font-medium text-[var(--text-main)] truncate">
            {photo.analysis?.subjectLabel || photo.name}
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums shrink-0">
            {photo.width}×{photo.height} px
          </span>
          <span aria-hidden="true">·</span>
          <span className="shrink-0">
            Aspect {photo.recipe.aspectRatio}
          </span>
        </div>
        <div className="truncate text-right text-[var(--text-muted)]">
          {photo.aiError ? (
            <span className="text-amber-700">{photo.aiError}</span>
          ) : photo.analysis?.lightingNotes ? (
            <span>{photo.analysis.lightingNotes}</span>
          ) : (
            <span>Tip: Use Wand to clear enclosed background gaps or AI Smart Cut for guided edges</span>
          )}
        </div>
      </div>
    </main>
  );
};
