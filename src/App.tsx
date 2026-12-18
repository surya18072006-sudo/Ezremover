import { useCallback, useEffect, useRef, useState } from "react";
import JSZip from "jszip";
import { BatchGridView } from "./components/BatchGridView";
import { BatchQueueSidebar } from "./components/BatchQueueSidebar";
import { ChristmasBanner } from "./components/ChristmasBanner";
import { ExportCenterView } from "./components/ExportCenterView";
import { HeroLandingView } from "./components/HeroLandingView";
import { ShortcutsModal } from "./components/ShortcutsModal";
import { StudioCanvas } from "./components/StudioCanvas";
import { StudioInspector } from "./components/StudioInspector";
import { ToolNavigationTarget, TopBar } from "./components/TopBar";
import {
  applyMagicWand,
  computeAutoMask,
  DEFAULT_RECIPE,
  downloadPhotosAsZip,
  ensureBackdropImageLoaded,
  exportStudioBlob,
  getCachedBackdropImage,
  GOLD_SILK_BACKDROP_URL,
  loadWorkingImageData,
  paintBrushStroke,
  renderThumbDataUrl,
} from "./lib/studioEngine";
import {
  AgentAction,
  AgentMessage,
  AspectRatioId,
  BackdropId,
  CutoutRecipe,
  ExportSettings,
  ShadowStyle,
  StudioAnalysis,
  StudioPhotoItem,
  ToolMode,
  WorkspaceTab,
} from "./types/studio";

const SAMPLE_STUDIO_ITEMS = [
  {
    id: "sample-sneaker",
    name: "sage-running-sneaker.jpg",
    url: "/src/assets/images/sample_sneaker_studio_1797574790564.jpg",
    recipe: { ...DEFAULT_RECIPE, sensitivity: 30, backdrop: "transparent" as const },
  },
  {
    id: "sample-vase",
    name: "ceramic-vessel.jpg",
    url: "/src/assets/images/sample_ceramic_vase_1797574789900.jpg",
    recipe: { ...DEFAULT_RECIPE, sensitivity: 28, backdrop: "warm-stone" as const },
  },
  {
    id: "sample-headphones",
    name: "wireless-headphones.jpg",
    url: "/src/assets/images/sample_headphones_1797574792009.jpg",
    recipe: { ...DEFAULT_RECIPE, sensitivity: 30, backdrop: "studio-gray" as const },
  },
  {
    id: "sample-serum",
    name: "amber-serum-bottle.jpg",
    url: "/src/assets/images/sample_skincare_bottle_1797574791993.jpg",
    recipe: { ...DEFAULT_RECIPE, sensitivity: 34, backdrop: "sage-mist" as const },
  },
];

function createId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

async function imageDataToBase64(img: ImageData): Promise<string> {
  const maxDim = 768;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const srcCanvas = document.createElement("canvas");
  srcCanvas.width = img.width;
  srcCanvas.height = img.height;
  srcCanvas.getContext("2d")!.putImageData(img, 0, 0);

  const dstCanvas = document.createElement("canvas");
  dstCanvas.width = w;
  dstCanvas.height = h;
  dstCanvas.getContext("2d")!.drawImage(srcCanvas, 0, 0, w, h);
  return dstCanvas.toDataURL("image/jpeg", 0.85);
}

export default function App() {
  const [photos, setPhotos] = useState<StudioPhotoItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("home");
  const [lastProcessTab, setLastProcessTab] = useState<WorkspaceTab | null>(null);
  const [toolMode, setToolMode] = useState<ToolMode>("view");
  const [brushSize, setBrushSize] = useState<number>(28);
  const [wandTolerance, setWandTolerance] = useState<number>(28);
  const [isBatchProcessing, setIsBatchProcessing] = useState<boolean>(false);
  const [isAiBatchRunning, setIsAiBatchRunning] = useState<boolean>(false);
  const [batchSyncedNotice, setBatchSyncedNotice] = useState<boolean>(false);
  const [shortcutsOpen, setShortcutsOpen] = useState<boolean>(false);
  const [rightPanelMode, setRightPanelMode] = useState<"inspector" | "agent">("inspector");
  const [agentMessages, setAgentMessages] = useState<AgentMessage[]>([]);
  const [agentRunning, setAgentRunning] = useState<boolean>(false);
  const [promoDismissed, setPromoDismissed] = useState<boolean>(false);
  const [viewport, setViewport] = useState(() => ({
    width: typeof document !== "undefined" ? document.documentElement.clientWidth : 1280,
    height: typeof document !== "undefined" ? document.documentElement.clientHeight : 800,
  }));

  useEffect(() => {
    const updateViewport = () => {
      setViewport({
        width: document.documentElement.clientWidth || window.innerWidth,
        height: document.documentElement.clientHeight || window.innerHeight,
      });
    };
    updateViewport();
    window.addEventListener("resize", updateViewport);
    return () => window.removeEventListener("resize", updateViewport);
  }, []);

  const switchTab = useCallback(
    (nextTab: WorkspaceTab) => {
      if (nextTab === "home" && activeTab !== "home") {
        setLastProcessTab(activeTab);
      } else if (nextTab !== "home") {
        setLastProcessTab(nextTab);
      }
      setActiveTab(nextTab);
    },
    [activeTab]
  );

  const strokeSnapshotRef = useRef<Uint8ClampedArray | null>(null);
  const initializedRef = useRef<boolean>(false);

  const activePhoto = photos.find((p) => p.id === activeId) ?? null;

  /** Process a single photo's working buffer and auto-cut mask */
  const hydrateAndProcessPhoto = useCallback(
    async (id: string, url: string, recipe: CutoutRecipe) => {
      try {
        const { imageData, naturalWidth, naturalHeight, workWidth, workHeight } =
          await loadWorkingImageData(url, 1024);

        const mask = computeAutoMask(imageData, recipe);
        const thumb = renderThumbDataUrl(imageData, mask, recipe, 260);

        setPhotos((prev) =>
          prev.map((item) =>
            item.id === id
              ? {
                  ...item,
                  width: naturalWidth,
                  height: naturalHeight,
                  workWidth,
                  workHeight,
                  sourceData: imageData,
                  baseMask: mask,
                  previewThumbUrl: thumb,
                  status: "ready",
                  processedAt: Date.now(),
                }
              : item
          )
        );
      } catch {
        setPhotos((prev) =>
          prev.map((item) =>
            item.id === id ? { ...item, status: "error" } : item
          )
        );
      }
    },
    []
  );

  const loadSampleStudioSet = useCallback(() => {
    const seeded: StudioPhotoItem[] = SAMPLE_STUDIO_ITEMS.map((s) => ({
      id: s.id,
      name: s.name,
      originalUrl: s.url,
      width: 1024,
      height: 1024,
      workWidth: 1024,
      workHeight: 1024,
      status: "processing",
      selected: true,
      recipe: { ...s.recipe },
      maskHistory: [],
      maskFuture: [],
    }));

    setPhotos(seeded);
    setActiveId(seeded[0].id);

    for (const s of seeded) {
      hydrateAndProcessPhoto(s.id, s.originalUrl, s.recipe);
    }
  }, [hydrateAndProcessPhoto]);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    ensureBackdropImageLoaded(GOLD_SILK_BACKDROP_URL).catch(() => {});
    loadSampleStudioSet();
  }, [loadSampleStudioSet]);

  const refreshBackdropThumbsIfNeeded = useCallback(
    (backdrop: BackdropId, customImageUrl?: string) => {
      if (backdrop !== "gold-silk" && backdrop !== "custom-image") return;
      const targetUrl = backdrop === "gold-silk" ? GOLD_SILK_BACKDROP_URL : customImageUrl;
      if (!targetUrl || getCachedBackdropImage(targetUrl)) return;
      ensureBackdropImageLoaded(targetUrl)
        .then(() => {
          setPhotos((prev) =>
            prev.map((item) => {
              if (!item.sourceData || !item.baseMask) return item;
              const matches =
                item.recipe.backdrop === backdrop &&
                (backdrop === "gold-silk" || item.recipe.customImageUrl === customImageUrl);
              if (!matches) return item;
              return {
                ...item,
                previewThumbUrl: renderThumbDataUrl(item.sourceData, item.baseMask, item.recipe, 260),
              };
            })
          );
        })
        .catch(() => {});
    },
    []
  );

  const handleUploadFiles = useCallback(
    async (files: FileList | File[]) => {
      const rawFiles = Array.from(files);
      const accepted: File[] = [];

      for (const f of rawFiles) {
        if (/^image\/(png|jpeg|jpg|webp)$/i.test(f.type) || /\.(png|jpe?g|webp)$/i.test(f.name)) {
          accepted.push(f);
        } else if (
          f.name.toLowerCase().endsWith(".zip") ||
          f.type === "application/zip" ||
          f.type === "application/x-zip-compressed"
        ) {
          try {
            const zip = await JSZip.loadAsync(f);
            const entries = Object.values(zip.files)
              .filter((entry) => {
                const cleanName = entry.name.split("/").pop() || entry.name;
                return (
                  !entry.dir &&
                  !entry.name.includes("__MACOSX/") &&
                  !cleanName.startsWith("._") &&
                  /\.(png|jpe?g|webp)$/i.test(cleanName)
                );
              })
              .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
            for (const entry of entries) {
              const blob = await entry.async("blob");
              const ext = entry.name.split(".").pop()?.toLowerCase() || "png";
              const mime =
                ext === "jpg" || ext === "jpeg"
                  ? "image/jpeg"
                  : ext === "webp"
                    ? "image/webp"
                    : "image/png";
              const cleanName = entry.name.split("/").pop() || entry.name;
              accepted.push(new File([blob], cleanName, { type: mime }));
            }
          } catch {
            // Skip unreadable zip entries gracefully
          }
        }
      }

      if (accepted.length === 0) return;

      const baseRecipe = activePhoto ? { ...activePhoto.recipe } : { ...DEFAULT_RECIPE };
      const newItems: StudioPhotoItem[] = accepted.map((file) => ({
        id: createId(),
        name: file.name,
        originalUrl: URL.createObjectURL(file),
        width: 0,
        height: 0,
        workWidth: 0,
        workHeight: 0,
        status: "processing",
        selected: true,
        recipe: { ...baseRecipe },
        maskHistory: [],
        maskFuture: [],
      }));

      setPhotos((prev) => [...newItems, ...prev]);
      setActiveId(newItems[0].id);
      if (activeTab === "home") {
        switchTab("studio");
      }

      for (const item of newItems) {
        hydrateAndProcessPhoto(item.id, item.originalUrl, item.recipe);
      }
    },
    [activePhoto, activeTab, hydrateAndProcessPhoto, switchTab]
  );

  const handleRemovePhoto = useCallback(
    (id: string) => {
      setPhotos((prev) => {
        const target = prev.find((p) => p.id === id);
        if (target && target.originalUrl.startsWith("blob:")) {
          URL.revokeObjectURL(target.originalUrl);
        }
        const next = prev.filter((p) => p.id !== id);
        if (activeId === id) {
          setActiveId(next[0]?.id ?? null);
        }
        return next;
      });
    },
    [activeId]
  );

  const handleToggleSelected = useCallback((id: string) => {
    setPhotos((prev) =>
      prev.map((p) => (p.id === id ? { ...p, selected: !p.selected } : p))
    );
  }, []);

  const handleToggleSelectAll = useCallback(() => {
    setPhotos((prev) => {
      const allSelected = prev.length > 0 && prev.every((p) => p.selected);
      return prev.map((p) => ({ ...p, selected: !allSelected }));
    });
  }, []);

  const handleUpdateRecipe = useCallback(
    (patch: Partial<CutoutRecipe>, rerunMask = false) => {
      if (!activeId) return;
      if (patch.backdrop) {
        refreshBackdropThumbsIfNeeded(patch.backdrop, patch.customImageUrl);
      }
      setPhotos((prev) =>
        prev.map((item) => {
          if (item.id !== activeId) return item;
          const nextRecipe = { ...item.recipe, ...patch };
          if (!item.sourceData || !item.baseMask) {
            return { ...item, recipe: nextRecipe };
          }

          const nextMask = rerunMask
            ? computeAutoMask(item.sourceData, nextRecipe, item.analysis)
            : item.baseMask;
          const nextThumb = renderThumbDataUrl(item.sourceData, nextMask, nextRecipe, 260);
          return {
            ...item,
            recipe: nextRecipe,
            baseMask: nextMask,
            previewThumbUrl: nextThumb,
            status: "ready",
          };
        })
      );
    },
    [activeId, refreshBackdropThumbsIfNeeded]
  );

  const handleResetMask = useCallback(() => {
    if (!activeId) return;
    setPhotos((prev) =>
      prev.map((item) => {
        if (item.id !== activeId || !item.sourceData) return item;
        const freshMask = computeAutoMask(item.sourceData, item.recipe, item.analysis);
        const thumb = renderThumbDataUrl(item.sourceData, freshMask, item.recipe, 260);
        return {
          ...item,
          maskHistory: item.baseMask
            ? [...item.maskHistory.slice(-19), item.baseMask]
            : item.maskHistory,
          maskFuture: [],
          baseMask: freshMask,
          previewThumbUrl: thumb,
          status: "ready",
        };
      })
    );
  }, [activeId]);

  const handleResetColor = useCallback(() => {
    handleUpdateRecipe({ exposure: 0, contrast: 0, saturation: 0, warmth: 0 }, false);
  }, [handleUpdateRecipe]);

  const handlePaintMask = useCallback(
    (x: number, y: number, mode: "erase" | "restore", isStart: boolean) => {
      if (!activeId) return;
      setPhotos((prev) =>
        prev.map((item) => {
          if (item.id !== activeId || !item.sourceData || !item.baseMask) return item;
          if (isStart) {
            strokeSnapshotRef.current = new Uint8ClampedArray(item.baseMask);
          }
          const updatedMask = new Uint8ClampedArray(item.baseMask);
          // Scale screen brush radius roughly into working pixel space
          const scaleFactor = item.workWidth / 520;
          const radius = Math.max(3, (brushSize * scaleFactor) / 2);
          paintBrushStroke(updatedMask, item.workWidth, item.workHeight, x, y, radius, mode);
          return {
            ...item,
            baseMask: updatedMask,
          };
        })
      );
    },
    [activeId, brushSize]
  );

  const handleEndStroke = useCallback(() => {
    if (!activeId) return;
    const prevSnapshot = strokeSnapshotRef.current;
    strokeSnapshotRef.current = null;
    setPhotos((prev) =>
      prev.map((item) => {
        if (item.id !== activeId || !item.sourceData || !item.baseMask) return item;
        const thumb = renderThumbDataUrl(item.sourceData, item.baseMask, item.recipe, 260);
        return {
          ...item,
          maskHistory: prevSnapshot
            ? [...item.maskHistory.slice(-19), prevSnapshot]
            : item.maskHistory,
          maskFuture: [],
          previewThumbUrl: thumb,
        };
      })
    );
  }, [activeId]);

  const handleMagicWandClick = useCallback(
    (x: number, y: number) => {
      if (!activeId) return;
      setPhotos((prev) =>
        prev.map((item) => {
          if (item.id !== activeId || !item.sourceData || !item.baseMask) return item;
          const nextMask = applyMagicWand(
            item.sourceData,
            item.baseMask,
            x,
            y,
            wandTolerance,
            "erase"
          );
          const thumb = renderThumbDataUrl(item.sourceData, nextMask, item.recipe, 260);
          return {
            ...item,
            maskHistory: [...item.maskHistory.slice(-19), item.baseMask],
            maskFuture: [],
            baseMask: nextMask,
            previewThumbUrl: thumb,
          };
        })
      );
    },
    [activeId, wandTolerance]
  );

  const handleUndo = useCallback(() => {
    if (!activeId) return;
    setPhotos((prev) =>
      prev.map((item) => {
        if (item.id !== activeId || item.maskHistory.length === 0 || !item.sourceData) {
          return item;
        }
        const restored = item.maskHistory[item.maskHistory.length - 1];
        const nextHistory = item.maskHistory.slice(0, -1);
        const nextFuture = item.baseMask
          ? [item.baseMask, ...item.maskFuture.slice(0, 19)]
          : item.maskFuture;
        const thumb = renderThumbDataUrl(item.sourceData, restored, item.recipe, 260);
        return {
          ...item,
          baseMask: restored,
          maskHistory: nextHistory,
          maskFuture: nextFuture,
          previewThumbUrl: thumb,
        };
      })
    );
  }, [activeId]);

  const handleRedo = useCallback(() => {
    if (!activeId) return;
    setPhotos((prev) =>
      prev.map((item) => {
        if (item.id !== activeId || item.maskFuture.length === 0 || !item.sourceData) {
          return item;
        }
        const nextMask = item.maskFuture[0];
        const nextFuture = item.maskFuture.slice(1);
        const nextHistory = item.baseMask
          ? [...item.maskHistory.slice(-19), item.baseMask]
          : item.maskHistory;
        const thumb = renderThumbDataUrl(item.sourceData, nextMask, item.recipe, 260);
        return {
          ...item,
          baseMask: nextMask,
          maskHistory: nextHistory,
          maskFuture: nextFuture,
          previewThumbUrl: thumb,
        };
      })
    );
  }, [activeId]);

  const runAiSmartCutForId = useCallback(async (targetId: string, currentPhotos: StudioPhotoItem[]) => {
    const item = currentPhotos.find((p) => p.id === targetId);
    if (!item || !item.sourceData) return;

    setPhotos((prev) =>
      prev.map((p) =>
        p.id === targetId ? { ...p, aiAnalyzing: true, aiError: undefined } : p
      )
    );

    try {
      const base64 = await imageDataToBase64(item.sourceData);
      const res = await fetch("/api/studio/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType: "image/jpeg",
          filename: item.name,
        }),
      });

      const payload = (await res.json()) as {
        analysis?: StudioAnalysis;
        error?: string;
      };

      if (!res.ok || !payload.analysis) {
        throw new Error(payload.error || "AI studio analysis failed.");
      }

      const analysis = payload.analysis;
      setPhotos((prev) =>
        prev.map((p) => {
          if (p.id !== targetId || !p.sourceData) return p;
          const nextRecipe: CutoutRecipe = {
            ...p.recipe,
            sensitivity: Math.max(
              15,
              Math.min(65, Math.round(analysis.suggestedSensitivity || p.recipe.sensitivity))
            ),
          };
          const guidedMask = computeAutoMask(p.sourceData, nextRecipe, analysis);
          const thumb = renderThumbDataUrl(p.sourceData, guidedMask, nextRecipe, 260);
          return {
            ...p,
            aiAnalyzing: false,
            analysis,
            recipe: nextRecipe,
            maskHistory: p.baseMask ? [...p.maskHistory.slice(-19), p.baseMask] : p.maskHistory,
            maskFuture: [],
            baseMask: guidedMask,
            previewThumbUrl: thumb,
            status: "ready",
          };
        })
      );
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "AI Smart Cut unavailable — using local cutout.";
      setPhotos((prev) =>
        prev.map((p) =>
          p.id === targetId ? { ...p, aiAnalyzing: false, aiError: message } : p
        )
      );
    }
  }, []);

  const handleRunAiSmartCut = useCallback(() => {
    if (!activeId) return;
    runAiSmartCutForId(activeId, photos);
  }, [activeId, photos, runAiSmartCutForId]);

  const handleProcessAll = useCallback(async () => {
    if (photos.length === 0 || isBatchProcessing) return;
    setIsBatchProcessing(true);
    try {
      for (const item of photos) {
        if (!item.sourceData) {
          await hydrateAndProcessPhoto(item.id, item.originalUrl, item.recipe);
        } else {
          const freshMask = computeAutoMask(item.sourceData, item.recipe, item.analysis);
          const thumb = renderThumbDataUrl(item.sourceData, freshMask, item.recipe, 260);
          setPhotos((prev) =>
            prev.map((p) =>
              p.id === item.id
                ? {
                    ...p,
                    baseMask: freshMask,
                    previewThumbUrl: thumb,
                    status: "ready",
                    processedAt: Date.now(),
                  }
                : p
            )
          );
        }
      }
    } finally {
      setIsBatchProcessing(false);
    }
  }, [photos, isBatchProcessing, hydrateAndProcessPhoto]);

  const handleAiAnalyzeBatch = useCallback(async () => {
    if (photos.length === 0 || isAiBatchRunning) return;
    setIsAiBatchRunning(true);
    try {
      for (const item of photos) {
        await runAiSmartCutForId(item.id, photos);
      }
    } finally {
      setIsAiBatchRunning(false);
    }
  }, [photos, isAiBatchRunning, runAiSmartCutForId]);

  const handleApplyToAll = useCallback(() => {
    if (!activePhoto) return;
    const master = activePhoto.recipe;
    refreshBackdropThumbsIfNeeded(master.backdrop, master.customImageUrl);
    setPhotos((prev) =>
      prev.map((item) => {
        if (item.id === activePhoto.id) return item;
        const nextRecipe: CutoutRecipe = { ...master };
        if (!item.sourceData || !item.baseMask) {
          return { ...item, recipe: nextRecipe };
        }
        const nextThumb = renderThumbDataUrl(item.sourceData, item.baseMask, nextRecipe, 260);
        return {
          ...item,
          recipe: nextRecipe,
          previewThumbUrl: nextThumb,
          status: "ready",
        };
      })
    );
    setBatchSyncedNotice(true);
    setTimeout(() => setBatchSyncedNotice(false), 2200);
  }, [activePhoto, refreshBackdropThumbsIfNeeded]);

  const handleDownloadPhoto = useCallback(
    async (id: string, exportConfig?: ExportSettings) => {
      const item = photos.find((p) => p.id === id);
      if (!item || !item.baseMask) return;
      const fmt = exportConfig?.format ?? "image/png";
      const quality = exportConfig?.quality ?? 0.92;
      const maxDim = exportConfig?.maxDimension ?? 0;
      const suffix = exportConfig?.filenameSuffix ?? "-studio";
      const ext = fmt === "image/png" ? "png" : fmt === "image/jpeg" ? "jpg" : "webp";

      const blob = await exportStudioBlob(
        item.originalUrl,
        item.baseMask,
        item.workWidth,
        item.workHeight,
        item.recipe,
        fmt,
        quality,
        maxDim
      );
      const base = (item.analysis?.subjectLabel || item.name)
        .replace(/\.[^/.]+$/, "")
        .toLowerCase()
        .replace(/[^a-z0-9-_]+/g, "-");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${base}${suffix}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    },
    [photos]
  );

  const handleDownloadZipBatch = useCallback(
    async (items: StudioPhotoItem[], archiveName?: string) => {
      await downloadPhotosAsZip(items, { archiveName });
    },
    []
  );

  /** Execute structured tool actions returned by the AI Studio Agent */
  const applyAgentActions = useCallback(
    (actions: AgentAction[]): string[] => {
      const appliedLabels: string[] = [];
      let nextActiveId = activeId;

      const patchTargets = (
        items: StudioPhotoItem[],
        scope: unknown,
        updater: (item: StudioPhotoItem) => { patch: Partial<CutoutRecipe>; rerunMask?: boolean }
      ): StudioPhotoItem[] => {
        const targetScope = scope === "all" || scope === "selected" ? scope : "active";
        return items.map((item) => {
          const isMatch =
            targetScope === "all"
              ? true
              : targetScope === "selected"
                ? item.selected
                : item.id === nextActiveId;
          if (!isMatch) return item;
          const { patch, rerunMask } = updater(item);
          const nextRecipe: CutoutRecipe = { ...item.recipe, ...patch };
          if (!item.sourceData || !item.baseMask) {
            return { ...item, recipe: nextRecipe };
          }
          const nextMask = rerunMask
            ? computeAutoMask(item.sourceData, nextRecipe, item.analysis)
            : item.baseMask;
          const nextThumb = renderThumbDataUrl(item.sourceData, nextMask, nextRecipe, 260);
          return {
            ...item,
            recipe: nextRecipe,
            baseMask: nextMask,
            previewThumbUrl: nextThumb,
            status: "ready",
          };
        });
      };

      setPhotos((prev) => {
        let current = prev;

        for (const action of actions) {
          const args = action.args || {};
          const scopeLabel =
            args.scope === "all"
              ? "all photos"
              : args.scope === "selected"
                ? "selected photos"
                : "active photo";

          if (action.name === "select_queue_photo") {
            const q = String(args.query || "").toLowerCase().trim();
            const found = current.find(
              (p) =>
                p.id.toLowerCase() === q ||
                p.name.toLowerCase().includes(q) ||
                (p.analysis?.subjectLabel || "").toLowerCase().includes(q)
            );
            if (found) {
              nextActiveId = found.id;
              setActiveId(found.id);
              appliedLabels.push(`Switched active photo to ${found.name}`);
            }
          } else if (action.name === "update_cutout_edges") {
            const patch: Partial<CutoutRecipe> = {};
            if (typeof args.sensitivity === "number")
              patch.sensitivity = Math.max(10, Math.min(80, args.sensitivity));
            if (typeof args.edgeStrength === "number")
              patch.edgeStrength = Math.max(0, Math.min(100, args.edgeStrength));
            if (typeof args.edgeShift === "number")
              patch.edgeShift = Math.max(-4, Math.min(4, args.edgeShift));
            if (typeof args.feather === "number")
              patch.feather = Math.max(0, Math.min(8, args.feather));
            if (typeof args.defringe === "number")
              patch.defringe = Math.max(0, Math.min(100, args.defringe));
            const shouldRerun =
              Boolean(args.rerunMask) ||
              patch.sensitivity !== undefined ||
              patch.edgeStrength !== undefined;
            current = patchTargets(current, args.scope, () => ({
              patch,
              rerunMask: shouldRerun,
            }));
            appliedLabels.push(`Refined cutout edges on ${scopeLabel}`);
          } else if (action.name === "set_studio_backdrop") {
            const backdrop = String(args.backdrop || "transparent") as BackdropId;
            const patch: Partial<CutoutRecipe> = { backdrop };
            if (typeof args.customColor === "string") {
              patch.customColor = args.customColor;
            }
            refreshBackdropThumbsIfNeeded(backdrop);
            current = patchTargets(current, args.scope, () => ({ patch }));
            appliedLabels.push(`Backdrop set to ${backdrop} on ${scopeLabel}`);
          } else if (action.name === "set_framing_and_shadow") {
            const patch: Partial<CutoutRecipe> = {};
            if (typeof args.aspectRatio === "string")
              patch.aspectRatio = args.aspectRatio as AspectRatioId;
            if (typeof args.autoCenter === "boolean") patch.autoCenter = args.autoCenter;
            if (typeof args.padding === "number")
              patch.padding = Math.max(4, Math.min(32, args.padding));
            if (typeof args.shadowStyle === "string")
              patch.shadowStyle = args.shadowStyle as ShadowStyle;
            if (typeof args.shadowOpacity === "number")
              patch.shadowOpacity = Math.max(5, Math.min(80, args.shadowOpacity));
            current = patchTargets(current, args.scope, () => ({ patch }));
            appliedLabels.push(`Updated framing & shadow on ${scopeLabel}`);
          } else if (action.name === "adjust_subject_tone") {
            const patch: Partial<CutoutRecipe> = {};
            if (typeof args.exposure === "number")
              patch.exposure = Math.max(-30, Math.min(30, args.exposure));
            if (typeof args.contrast === "number")
              patch.contrast = Math.max(-30, Math.min(30, args.contrast));
            if (typeof args.saturation === "number")
              patch.saturation = Math.max(-50, Math.min(50, args.saturation));
            if (typeof args.warmth === "number")
              patch.warmth = Math.max(-30, Math.min(30, args.warmth));
            current = patchTargets(current, args.scope, () => ({ patch }));
            appliedLabels.push(`Adjusted subject tone on ${scopeLabel}`);
          } else if (action.name === "apply_studio_preset") {
            const preset = String(args.preset || "");
            let patch: Partial<CutoutRecipe> = {};
            if (preset === "ecommerce-white") {
              patch = {
                backdrop: "pure-white",
                aspectRatio: "1:1",
                autoCenter: true,
                padding: 12,
                shadowStyle: "contact",
                shadowOpacity: 26,
              };
            } else if (preset === "social-4x5") {
              patch = {
                backdrop: "studio-gray",
                aspectRatio: "4:5",
                autoCenter: true,
                padding: 14,
                shadowStyle: "drop",
                shadowOpacity: 28,
              };
            } else if (preset === "editorial-dark") {
              patch = {
                backdrop: "editorial-dark",
                aspectRatio: "4:5",
                autoCenter: true,
                padding: 14,
                shadowStyle: "float",
                shadowOpacity: 48,
                contrast: 6,
              };
            } else if (preset === "warm-catalog") {
              patch = {
                backdrop: "warm-stone",
                aspectRatio: "1:1",
                autoCenter: true,
                padding: 14,
                shadowStyle: "contact",
                shadowOpacity: 24,
                warmth: 4,
              };
            } else if (preset === "transparent-cutout") {
              patch = {
                backdrop: "transparent",
                shadowStyle: "none",
              };
            }
            current = patchTargets(current, args.scope, () => ({ patch }));
            appliedLabels.push(`Applied ${preset} preset to ${scopeLabel}`);
          } else if (action.name === "run_batch_autocut") {
            current = patchTargets(current, args.scope, () => ({
              patch: {},
              rerunMask: true,
            }));
            appliedLabels.push(`Re-cut background on ${scopeLabel}`);
          }
        }

        return current;
      });

      return appliedLabels;
    },
    [activeId, refreshBackdropThumbsIfNeeded]
  );

  const handleSendAgentPrompt = useCallback(
    async (prompt: string) => {
      if (agentRunning) return;
      const userMsg: AgentMessage = { id: createId(), role: "user", text: prompt };
      setAgentMessages((prev) => [...prev, userMsg]);
      setAgentRunning(true);

      try {
        const activeImageBase64 = activePhoto?.sourceData
          ? await imageDataToBase64(activePhoto.sourceData)
          : undefined;

        const res = await fetch("/api/studio/agent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: prompt,
            activePhotoMeta: activePhoto
              ? {
                  id: activePhoto.id,
                  name: activePhoto.name,
                  width: activePhoto.width,
                  height: activePhoto.height,
                  recipe: activePhoto.recipe,
                  subjectLabel: activePhoto.analysis?.subjectLabel,
                }
              : null,
            activeImageBase64,
            queueSummary: photos.map((p) => ({
              id: p.id,
              name: p.name,
              label: p.analysis?.subjectLabel,
              status: p.status,
              selected: p.selected,
              backdrop: p.recipe.backdrop,
              aspectRatio: p.recipe.aspectRatio,
            })),
            history: agentMessages.slice(-6).map((m) => ({
              role: m.role,
              text: m.text,
            })),
          }),
        });

        const payload = (await res.json()) as {
          reply?: string;
          actions?: AgentAction[];
          error?: string;
        };

        if (!res.ok) {
          throw new Error(payload.error || "Studio agent error.");
        }

        const appliedLabels =
          Array.isArray(payload.actions) && payload.actions.length > 0
            ? applyAgentActions(payload.actions)
            : [];

        setAgentMessages((prev) => [
          ...prev,
          {
            id: createId(),
            role: "agent",
            text: payload.reply || "Studio updated.",
            appliedLabels,
          },
        ]);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Agent request failed.";
        setAgentMessages((prev) => [
          ...prev,
          {
            id: createId(),
            role: "agent",
            text: message,
            error: true,
          },
        ]);
      } finally {
        setAgentRunning(false);
      }
    },
    [agentRunning, activePhoto, photos, agentMessages, applyAgentActions]
  );

  // Global Studio Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }

      if (e.key.toLowerCase() === "v") setToolMode("view");
      else if (e.key.toLowerCase() === "w") setToolMode("wand");
      else if (e.key.toLowerCase() === "e") setToolMode("erase");
      else if (e.key.toLowerCase() === "r") setToolMode("restore");
      else if (e.key === "[") setBrushSize((s) => Math.max(6, s - 4));
      else if (e.key === "]") setBrushSize((s) => Math.min(80, s + 4));
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleUndo, handleRedo]);

  const handleNavigateTool = useCallback(
    (target: ToolNavigationTarget & { photoId?: string; backdrop?: BackdropId }) => {
      switchTab(target.tab);
      if (target.toolMode) setToolMode(target.toolMode);
      if (target.panelMode) setRightPanelMode(target.panelMode);
      const targetId = target.photoId || activeId;
      if (target.photoId) setActiveId(target.photoId);
      if (target.backdrop && targetId) {
        refreshBackdropThumbsIfNeeded(target.backdrop);
        setPhotos((prev) =>
          prev.map((item) => {
            if (item.id !== targetId) return item;
            const nextRecipe: CutoutRecipe = { ...item.recipe, backdrop: target.backdrop! };
            if (!item.sourceData || !item.baseMask) {
              return { ...item, recipe: nextRecipe };
            }
            const nextThumb = renderThumbDataUrl(item.sourceData, item.baseMask, nextRecipe, 260);
            return {
              ...item,
              recipe: nextRecipe,
              previewThumbUrl: nextThumb,
              status: "ready",
            };
          })
        );
      }
    },
    [activeId, refreshBackdropThumbsIfNeeded, switchTab]
  );

  const readyCount = photos.filter((p) => p.status === "ready").length;
  const DESKTOP_WIDTH = 1280;
  const scale = viewport.width > 0 && viewport.width < DESKTOP_WIDTH ? viewport.width / DESKTOP_WIDTH : 1;
  const isScaled = scale < 1;

  return (
    <div className="h-dvh w-full overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-main)]">
      <div
        style={
          isScaled
            ? {
                width: DESKTOP_WIDTH,
                height: Math.ceil(viewport.height / scale),
                transform: `scale(${scale})`,
                transformOrigin: "top left",
              }
            : undefined
        }
        className={
          isScaled
            ? "flex flex-col overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-main)]"
            : "h-full w-full flex flex-col overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-main)]"
        }
      >
        {activeTab === "home" && !promoDismissed && (
          <ChristmasBanner
            onAction={() => handleNavigateTool({ tab: "studio", backdrop: "gold-silk" })}
            onDismiss={() => setPromoDismissed(true)}
          />
        )}

        <TopBar
          activeTab={activeTab}
          onSelectTab={switchTab}
          onNavigateTool={handleNavigateTool}
          onOpenShortcuts={() => setShortcutsOpen(true)}
          readyCount={readyCount}
          onExportClick={() => switchTab("export")}
        />

        <div className="flex-1 flex min-h-0 overflow-hidden">
          {activeTab === "home" && (
            <HeroLandingView
              photos={photos}
              lastProcessTab={lastProcessTab}
              onBackToProcess={() => switchTab(lastProcessTab ?? "studio")}
              onUploadFiles={handleUploadFiles}
              onNavigateTool={handleNavigateTool}
              onOpenShortcuts={() => setShortcutsOpen(true)}
            />
          )}

          {activeTab !== "home" && (
            <BatchQueueSidebar
              photos={photos}
              activeId={activeId}
              onSelectActive={(id) => {
                setActiveId(id);
                if (activeTab !== "studio") switchTab("studio");
              }}
              onToggleSelected={handleToggleSelected}
              onToggleSelectAll={handleToggleSelectAll}
              onUploadFiles={handleUploadFiles}
              onRemovePhoto={handleRemovePhoto}
              onProcessAll={handleProcessAll}
              isBatchProcessing={isBatchProcessing}
            />
          )}

          {activeTab === "studio" && (
            <>
              <StudioCanvas
                photo={activePhoto}
                toolMode={toolMode}
                onChangeTool={setToolMode}
                brushSize={brushSize}
                onChangeBrushSize={setBrushSize}
                wandTolerance={wandTolerance}
                onChangeWandTolerance={setWandTolerance}
                onPaintMask={handlePaintMask}
                onEndStroke={handleEndStroke}
                onMagicWandClick={handleMagicWandClick}
                onUndo={handleUndo}
                onRedo={handleRedo}
                onRunAiSmartCut={handleRunAiSmartCut}
                onUploadFiles={handleUploadFiles}
                onLoadSamples={loadSampleStudioSet}
                onGoOverview={() => switchTab("home")}
              />
              <StudioInspector
                photo={activePhoto}
                totalPhotos={photos.length}
                panelMode={rightPanelMode}
                onChangePanelMode={setRightPanelMode}
                agentMessages={agentMessages}
                agentRunning={agentRunning}
                onSendAgentPrompt={handleSendAgentPrompt}
                onUpdateRecipe={handleUpdateRecipe}
                onResetMask={handleResetMask}
                onResetColor={handleResetColor}
                onApplyToAll={handleApplyToAll}
                onDownloadCurrent={() => activePhoto && handleDownloadPhoto(activePhoto.id)}
                onDownloadZip={() =>
                  activePhoto &&
                  handleDownloadZipBatch(
                    [activePhoto],
                    `${activePhoto.name.replace(/\.[^/.]+$/, "")}-studio.zip`
                  )
                }
                batchSyncedNotice={batchSyncedNotice}
              />
            </>
          )}

        {activeTab === "batch" && (
          <BatchGridView
            photos={photos}
            activeId={activeId}
            onOpenInStudio={(id) => {
              setActiveId(id);
              switchTab("studio");
            }}
            onToggleSelected={handleToggleSelected}
            onToggleSelectAll={handleToggleSelectAll}
            onRemovePhoto={handleRemovePhoto}
            onProcessAll={handleProcessAll}
            onAiAnalyzeBatch={handleAiAnalyzeBatch}
            onDownloadItem={(id) => handleDownloadPhoto(id)}
            onDownloadZip={() => {
              const selectedReady = photos.filter((p) => p.selected && p.status === "ready");
              const targets =
                selectedReady.length > 0
                  ? selectedReady
                  : photos.filter((p) => p.status === "ready");
              handleDownloadZipBatch(targets);
            }}
            onOpenExportZip={() => switchTab("export")}
            onGoOverview={() => switchTab("home")}
            onBackToStudio={() => switchTab("studio")}
            isBatchProcessing={isBatchProcessing}
            isAiBatchRunning={isAiBatchRunning}
          />
        )}

        {activeTab === "export" && (
          <ExportCenterView
            photos={photos}
            onDownloadSingle={(id, settings) => handleDownloadPhoto(id, settings)}
            onGoOverview={() => switchTab("home")}
            onBackToStudio={() => switchTab("studio")}
          />
        )}
      </div>

        <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      </div>
    </div>
  );
}
