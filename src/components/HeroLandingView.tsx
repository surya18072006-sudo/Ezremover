import React, { useRef, useState } from "react";
import {
  ArrowRight,
  Bot,
  Eraser,
  Eye,
  FolderArchive,
  Layers,
  Mail,
  MapPin,
  Upload,
  Wand2,
  X,
} from "lucide-react";
import { BackdropId, StudioPhotoItem, ToolMode, WorkspaceTab } from "../types/studio";

interface HeroLandingViewProps {
  photos: StudioPhotoItem[];
  lastProcessTab?: WorkspaceTab | null;
  onBackToProcess?: () => void;
  onUploadFiles: (files: FileList | File[]) => void;
  onNavigateTool: (options: {
    tab: WorkspaceTab;
    toolMode?: ToolMode;
    panelMode?: "inspector" | "agent";
    photoId?: string;
    backdrop?: BackdropId;
  }) => void;
  onOpenShortcuts: () => void;
}

const POLICY_DETAILS: Record<string, { title: string; body: string }> = {
  "how-to-guides": {
    title: "Batch Cutout & Studio Guides",
    body: "Upload a batch of PNG, JPEG, WebP, or .zip photo sets on the Overview or Studio sidebar. Adjust Tolerance and Edge Barrier to tune foreground separation, click enclosed pockets with Magic Wand (W), or instruct the AI Retouch Agent to standardize backdrops, shadows, and aspect ratios before downloading a ZIP archive.",
  },
  "content-policy": {
    title: "Content Policy",
    body: "EzRemove processes uploaded product, portrait, and catalog imagery strictly for authorized commercial, creative, and personal editing workflows. Users must hold rights or permission for all uploaded media.",
  },
  "online-safety": {
    title: "Online Safety",
    body: "Cutout masking, brush edits, and batch ZIP packaging execute locally in your browser. When invoking AI Smart Cut or the AI Retouch Agent, only downscaled preview frames are analyzed statelessly without retaining uploaded user assets.",
  },
  "privacy-policy": {
    title: "Privacy and Cookies Policy",
    body: "EzRemove stores active studio queues in your current browser session only and does not sell or share uploaded images. Essential session state is cleared when your workspace closes.",
  },
  terms: {
    title: "Terms and Conditions",
    body: "All studio compositions and exported cutouts generated from your own source imagery remain 100% yours for commercial e-commerce, catalog, and editorial distribution.",
  },
  "refund-policy": {
    title: "Refund Policy",
    body: "Core batch cutout, backdrop compositing, and ZIP export tools in this workspace are available directly in-browser with transparent export previews prior to download.",
  },
  "contact-us": {
    title: "Contact Details",
    body: "Reach our studio support team at support@ezremove.ai or connect with our engineering partner Shriprocraft. Registered office: Room 1450, 14/F, Eton Tower, 8 Hysan Avenue, Causeway Bay, Hong Kong.",
  },
};

const STUDIO_EDITIONS: {
  id: BackdropId;
  code: string;
  title: string;
  subtitle: string;
  surfaceStyle: string;
  sampleIndex: number;
}[] = [
  {
    id: "gold-silk",
    code: "EDITION 01",
    title: "Gold Silk Studio",
    subtitle: "Warm Silk / Botanical Light",
    surfaceStyle: "url('/assets/aistudio/image_ccc643fd.png') center / cover no-repeat",
    sampleIndex: 3,
  },
  {
    id: "warm-stone",
    code: "EDITION 02",
    title: "Travertine Stone",
    subtitle: "Warm Linen / Mineral Matte",
    surfaceStyle: "radial-gradient(circle at 50% 35%, #f6f3ec 0%, #dfd7c8 100%)",
    sampleIndex: 1,
  },
  {
    id: "editorial-dark",
    code: "EDITION 03",
    title: "Obsidian Gallery",
    subtitle: "Charcoal Velvet / Soft Spotlight",
    surfaceStyle: "radial-gradient(circle at 50% 32%, #282f3b 0%, #0f131a 100%)",
    sampleIndex: 2,
  },
];

export const HeroLandingView: React.FC<HeroLandingViewProps> = ({
  photos,
  lastProcessTab,
  onBackToProcess,
  onUploadFiles,
  onNavigateTool,
  onOpenShortcuts,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const [previewIdx, setPreviewIdx] = useState(0);
  const [splitPercent, setSplitPercent] = useState(50);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [activeDocKey, setActiveDocKey] = useState<string | null>(null);

  const readySamples = photos.slice(0, 4);
  const activeSample = readySamples[previewIdx] ?? readySamples[0] ?? null;

  const handleSplitMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingSplit || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const pct = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
    setSplitPercent(Math.max(6, Math.min(94, pct)));
  };

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onUploadFiles(e.dataTransfer.files);
    }
  };

  const activeDoc = activeDocKey ? POLICY_DETAILS[activeDocKey] : null;

  return (
    <div className="flex-1 overflow-y-auto bg-[var(--bg-canvas)] text-[var(--text-main)]">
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

      {/* Hero Section */}
      <section className="relative bg-[var(--bg-surface)] border-b border-[var(--border-line)] overflow-hidden">
        <img
          src="/assets/aistudio/image_ccc643fd.png"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-45 pointer-events-none select-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#f4efe8]/95 via-[#f4efe8]/85 to-[#f4efe8]/45 pointer-events-none"
        />
        <div className="relative z-10 max-w-[1280px] mx-auto px-10 py-16">
          <div className="grid grid-cols-12 gap-12 items-stretch">
            {/* Left Value Proposition & Upload CTA */}
            <div className="col-span-6 flex flex-col justify-between gap-8">
              <div className="space-y-5">
                <p className="text-xs font-medium text-[var(--text-muted)]">
                  Christmas Studio Edition · Batch Image Processing
                </p>
                <h1 className="font-display text-[clamp(2.5rem,4.3vw,3.75rem)] font-semibold tracking-[-0.02em] leading-[1.03] text-[var(--text-main)] text-balance max-w-xl">
                  Holiday Collections, Cut &amp; Framed in One Pass.
                </h1>
                <p className="text-[15px] leading-relaxed text-[var(--text-muted)] max-w-lg">
                  Cut crisp transparent PNGs with perceptual Lab color masking, refine enclosed gaps with Magic Wand and brushes, direct batch edits with the AI Retouch Agent, and export uniform ZIP or HTML sets.
                </p>
              </div>

              {/* Direct Dropzone + Primary CTA */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingFile(true);
                }}
                onDragLeave={() => setIsDraggingFile(false)}
                onDrop={handleFileDrop}
                className={`rounded-xl border border-dashed p-5 transition-colors ${
                  isDraggingFile
                    ? "border-[var(--accent-highlight)] bg-[var(--accent-tint)]"
                    : "border-[var(--border-strong)] bg-[var(--bg-surface)]/85"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-[var(--text-main)]">
                      Batch Image Processing — Drop JPG, PNG, WebP, or .zip
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      Process holiday product batches locally with instant studio preview
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[var(--accent-fg)] bg-[var(--accent-bg)] hover:bg-[var(--accent-hover)] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Upload Photos</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        lastProcessTab && onBackToProcess
                          ? onBackToProcess()
                          : onNavigateTool({ tab: "studio" })
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-[var(--text-main)] hover:text-[var(--accent-highlight)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>{lastProcessTab ? "Back to Process" : "Open Studio"}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Interactive Before / After Studio Showcase */}
            <div className="col-span-6 flex flex-col justify-between bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-xl overflow-hidden">
              <div className="px-4 py-3 bg-[var(--bg-surface)] border-b border-[var(--border-line)] flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-[var(--text-main)] truncate">
                  {activeSample
                    ? activeSample.analysis?.subjectLabel || activeSample.name
                    : "Studio Preview"}
                </span>
                <div className="flex items-center gap-1 p-0.5 bg-[var(--bg-subtle)] rounded-md overflow-x-auto">
                  {readySamples.map((sample, idx) => (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => setPreviewIdx(idx)}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                        idx === previewIdx
                          ? "bg-[var(--bg-surface)] text-[var(--text-main)] shadow-xs"
                          : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
                      }`}
                    >
                      Sample {idx + 1}
                    </button>
                  ))}
                </div>
              </div>

              <div
                ref={stageRef}
                onPointerMove={handleSplitMove}
                onPointerUp={() => setIsDraggingSplit(false)}
                onPointerLeave={() => setIsDraggingSplit(false)}
                className="relative flex-1 min-h-[360px] checkerboard-bg select-none overflow-hidden flex items-center justify-center p-6"
              >
                {activeSample ? (
                  <>
                    <img
                      src={activeSample.previewThumbUrl || activeSample.originalUrl}
                      alt={`${activeSample.name} studio cutout`}
                      referrerPolicy="no-referrer"
                      className="max-h-[300px] w-auto object-contain pointer-events-none"
                    />
                    <div
                      style={{
                        clipPath: `inset(0 ${100 - splitPercent}% 0 0)`,
                      }}
                      className="absolute inset-0 bg-[var(--bg-subtle)] flex items-center justify-center p-6 pointer-events-none"
                    >
                      <img
                        src={activeSample.originalUrl}
                        alt={`${activeSample.name} original`}
                        referrerPolicy="no-referrer"
                        className="max-h-[300px] w-auto object-contain"
                      />
                    </div>
                    <div
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setIsDraggingSplit(true);
                      }}
                      style={{ left: `${splitPercent}%` }}
                      className="absolute inset-y-0 w-0.5 bg-white shadow-[0_0_0_1px_rgba(28,25,23,0.3)] cursor-ew-resize touch-none z-10"
                    >
                      <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow flex items-center justify-center text-[var(--text-main)]">
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      </div>
                      <span className="absolute bottom-3 right-2 px-1.5 py-0.5 bg-[#1c1917]/80 text-[#faf7f2] text-[10px] font-medium rounded whitespace-nowrap">
                        Original
                      </span>
                      <span className="absolute bottom-3 left-2 px-1.5 py-0.5 bg-[#1c1917]/80 text-[#faf7f2] text-[10px] font-medium rounded whitespace-nowrap">
                        Cutout
                      </span>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-[var(--text-muted)]">
                    Upload photos to preview live cutouts.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* 4-Column Capability Strip below Hero Split */}
          <div className="mt-10 pt-8 border-t border-[var(--border-line)] grid grid-cols-4 gap-6">
            <div>
              <p className="text-xs font-semibold text-[var(--text-main)]">CIE Lab Edge Matting</p>
              <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                Perceptual color separation with Sobel edge barriers and spill decontamination.
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-[var(--text-main)]">AI Retouch Agent</p>
              <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                Execute multi-photo backdrop, shadow, and edge commands via natural language.
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-[var(--text-main)]">
                Studio &amp; Silk Backdrops
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                Transparent alpha, Pure White, Gold Silk, Warm Stone, Obsidian, or custom image/hex.
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-[var(--text-main)]">Batch ZIP Packaging</p>
              <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                Uniform aspect-ratio framing and bulk ZIP download in PNG, JPEG, or WebP.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* The Editions — Studio Backdrop Showcase */}
      <section className="max-w-[1280px] mx-auto px-10 pt-12 pb-6 space-y-6">
        <div>
          <h2 className="font-display text-3xl font-semibold tracking-tight text-[var(--text-main)]">
            Studio Editions
          </h2>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Click any curated surface edition to composite your active photo inside Batch Studio.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-6">
          {STUDIO_EDITIONS.map((edition) => {
            const sample = photos[edition.sampleIndex] ?? photos[0];
            return (
              <button
                key={edition.id}
                type="button"
                onClick={() =>
                  onNavigateTool({
                    tab: "studio",
                    photoId: sample?.id,
                    backdrop: edition.id,
                  })
                }
                className="group text-left bg-[var(--bg-surface)] border border-[var(--border-line)] hover:border-[var(--border-strong)] rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 cursor-pointer"
              >
                <div
                  style={{ background: edition.surfaceStyle }}
                  className="aspect-[4/3] w-full flex items-center justify-center p-6 border-b border-[var(--border-line)] relative overflow-hidden"
                >
                  {sample ? (
                    <img
                      src={sample.previewThumbUrl || sample.originalUrl}
                      alt={edition.title}
                      referrerPolicy="no-referrer"
                      className="max-h-full max-w-full object-contain drop-shadow-md transition-transform duration-200 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <span className="font-display text-lg text-[var(--text-main)]">
                      {edition.title}
                    </span>
                  )}
                </div>
                <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--text-main)] truncate">
                      {edition.title}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] mt-0.5 truncate">
                      {edition.subtitle}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-[var(--accent-highlight)] shrink-0">
                    Apply →
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Studio Page Tools Section (Asymmetric Editorial Split) */}
      <section className="max-w-[1280px] mx-auto px-10 py-10 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-[var(--text-main)]">
              Inside the Studio
            </h2>
            <p className="text-sm text-[var(--text-muted)] mt-1">
              Jump directly into any workspace tool or open the Tools menu in the navigation bar.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTool({ tab: "studio" })}
            className="text-xs font-semibold text-[var(--accent-highlight)] hover:underline cursor-pointer whitespace-nowrap"
          >
            Enter Full Workspace →
          </button>
        </div>

        <div className="grid grid-cols-3 gap-5">
          {/* Marquee Tool Card (2 columns wide) */}
          <div className="col-span-2 bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-xl p-6 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <p className="text-xs font-medium text-[var(--text-soft)]">
                01. Cutout &amp; Refinement
              </p>
              <h3 className="font-display text-2xl font-semibold text-[var(--text-main)]">
                Precision Canvas Tools &amp; AI Smart Cut
              </h3>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed max-w-2xl">
                Switch seamlessly between automated AI-guided foreground/background seeding, single-click Magic Wand interior hole clearing, and pixel-level Erase/Restore brushes with 20-step undo history.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-4 border-t border-[var(--border-line)]">
              <button
                type="button"
                onClick={() => onNavigateTool({ tab: "studio", toolMode: "wand" })}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[var(--text-main)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-muted)] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Open Magic Wand</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateTool({ tab: "studio", toolMode: "erase" })}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[var(--text-main)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-muted)] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Open Erase Brush</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onNavigateTool({ tab: "studio", toolMode: "view", panelMode: "inspector" })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[var(--accent-fg)] bg-[var(--accent-bg)] hover:bg-[var(--accent-hover)] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Open Edge Inspector</span>
              </button>
            </div>
          </div>

          {/* Right Tool Card: AI Agent */}
          <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-xl p-6 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <p className="text-xs font-medium text-[var(--text-soft)]">
                02. Natural Language Studio
              </p>
              <h3 className="font-display text-2xl font-semibold text-[var(--text-main)]">
                AI Retouch Agent
              </h3>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                Describe the target look—such as pure white 1:1 e-commerce framing with contact shadows—and let the agent update your active photo or whole queue.
              </p>
            </div>
            <div className="pt-4 border-t border-[var(--border-line)]">
              <button
                type="button"
                onClick={() => onNavigateTool({ tab: "studio", panelMode: "agent" })}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[var(--text-main)] bg-[var(--accent-tint)] hover:bg-[var(--bg-muted)] border border-[var(--border-strong)] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Bot className="w-3.5 h-3.5 text-[var(--accent-highlight)]" aria-hidden="true" />
                <span>Launch AI Agent</span>
              </button>
            </div>
          </div>

          {/* Bottom Row: Batch Contact Sheet + Export Center */}
          <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-xl p-6 flex flex-col justify-between gap-5">
            <div className="space-y-2">
              <p className="text-xs font-medium text-[var(--text-soft)]">03. Multi-Asset Review</p>
              <h3 className="font-display text-2xl font-semibold text-[var(--text-main)]">
                Batch Contact Sheet
              </h3>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                Inspect all queued cutouts side-by-side, run batch AI Smart Cut, and synchronize studio recipes across every photo.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTool({ tab: "batch" })}
              className="self-start inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[var(--text-main)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-muted)] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Open Batch Queue</span>
            </button>
          </div>

          <div className="col-span-2 bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-xl p-6 flex flex-row items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <p className="text-xs font-medium text-[var(--text-soft)]">
                04. Delivery &amp; Packaging
              </p>
              <h3 className="font-display text-2xl font-semibold text-[var(--text-main)]">
                Export Center &amp; ZIP Packager
              </h3>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                Review output dimensions in the manifest table, pick PNG transparency, JPEG, or WebP compression, and package processed assets into one ZIP archive.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTool({ tab: "export" })}
              className="self-center inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[var(--accent-fg)] bg-[var(--accent-bg)] hover:bg-[var(--accent-hover)] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <FolderArchive className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Open Export Center</span>
            </button>
          </div>
        </div>

        {/* Find Your Backdrop Quick-Start Strip (Inspired by Atelier Reference Strip) */}
        <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-xl px-6 py-5 flex flex-wrap items-center justify-between gap-4">
          <h3 className="font-display text-2xl font-semibold text-[var(--text-main)]">
            Find Your Backdrop
          </h3>
          <div className="flex flex-wrap items-center gap-2.5">
            {(
              [
                { id: "transparent", label: "Transparent" },
                { id: "pure-white", label: "Pure White" },
                { id: "warm-stone", label: "Warm Stone" },
                { id: "gold-silk", label: "Gold Silk" },
                { id: "editorial-dark", label: "Obsidian" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigateTool({ tab: "studio", backdrop: item.id })}
                className="px-4 py-2 text-xs font-medium text-[var(--text-main)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] border border-[var(--border-strong)] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Full EzRemove Footer & Verified Copyright */}
      <footer className="border-t border-[var(--border-line)] bg-[var(--bg-surface)]">
        <div className="max-w-[1280px] mx-auto px-10 py-10 space-y-10">
          <div className="grid grid-cols-4 gap-8">
            {/* Column 1: Editing Tools */}
            <div className="space-y-3">
              <h3 className="font-display text-base font-semibold text-[var(--text-main)]">
                Studio Tools
              </h3>
              <ul className="space-y-2 text-xs text-[var(--text-muted)]">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateTool({ tab: "studio", panelMode: "agent" })}
                    className="hover:text-[var(--text-main)] transition-colors cursor-pointer"
                  >
                    AI Photo Editing
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateTool({ tab: "studio", panelMode: "inspector" })}
                    className="hover:text-[var(--text-main)] transition-colors cursor-pointer"
                  >
                    Backgrounds Tools
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateTool({ tab: "studio", toolMode: "wand" })}
                    className="hover:text-[var(--text-main)] transition-colors cursor-pointer"
                  >
                    Magic Wand &amp; Brushes
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateTool({ tab: "batch" })}
                    className="hover:text-[var(--text-main)] transition-colors cursor-pointer"
                  >
                    Batch Contact Sheet
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 2: Resources */}
            <div className="space-y-3">
              <h3 className="font-display text-base font-semibold text-[var(--text-main)]">
                Resources
              </h3>
              <ul className="space-y-2 text-xs text-[var(--text-muted)]">
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveDocKey("how-to-guides")}
                    className="hover:text-[var(--text-main)] transition-colors cursor-pointer"
                  >
                    How-to Guides
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenShortcuts}
                    className="hover:text-[var(--text-main)] transition-colors cursor-pointer"
                  >
                    Keyboard Shortcuts
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateTool({ tab: "export" })}
                    className="hover:text-[var(--text-main)] transition-colors cursor-pointer"
                  >
                    ZIP Export Center
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 3: Company */}
            <div className="space-y-3">
              <h3 className="font-display text-base font-semibold text-[var(--text-main)]">
                Company
              </h3>
              <ul className="space-y-2 text-xs text-[var(--text-muted)]">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateTool({ tab: "home" })}
                    className="hover:text-[var(--text-main)] transition-colors cursor-pointer"
                  >
                    Overview
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateTool({ tab: "studio" })}
                    className="hover:text-[var(--text-main)] transition-colors cursor-pointer"
                  >
                    Batch Studio
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveDocKey("contact-us")}
                    className="hover:text-[var(--text-main)] transition-colors cursor-pointer"
                  >
                    Contact Us
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 4: Legal */}
            <div className="space-y-3">
              <h3 className="font-display text-base font-semibold text-[var(--text-main)]">
                Legal
              </h3>
              <ul className="space-y-2 text-xs text-[var(--text-muted)]">
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveDocKey("content-policy")}
                    className="hover:text-[var(--text-main)] transition-colors cursor-pointer"
                  >
                    Content Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveDocKey("online-safety")}
                    className="hover:text-[var(--text-main)] transition-colors cursor-pointer"
                  >
                    Online Safety
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveDocKey("privacy-policy")}
                    className="hover:text-[var(--text-main)] transition-colors cursor-pointer"
                  >
                    Privacy and Cookies Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveDocKey("terms")}
                    className="hover:text-[var(--text-main)] transition-colors cursor-pointer"
                  >
                    Terms and Conditions
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveDocKey("refund-policy")}
                    className="hover:text-[var(--text-main)] transition-colors cursor-pointer"
                  >
                    Refund Policy
                  </button>
                </li>
              </ul>
            </div>
          </div>

          {/* Contact Details, Copyright & Social Media Strip */}
          <div className="pt-8 border-t border-[var(--border-line)] flex flex-row items-start justify-between gap-6">
            <div className="space-y-2 text-xs text-[var(--text-muted)]">
              <p className="font-medium text-[var(--text-main)]">
                Copyright &copy; 2026 EzRemove. All rights reserved.
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-[var(--text-muted)]">
                <a
                  href="mailto:support@ezremove.ai"
                  className="inline-flex items-center gap-1.5 hover:text-[var(--text-main)] transition-colors"
                >
                  <Mail className="w-3.5 h-3.5 text-[var(--accent-highlight)] shrink-0" aria-hidden="true" />
                  <span>support@ezremove.ai</span>
                </a>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[var(--accent-highlight)] shrink-0" aria-hidden="true" />
                  <span>Room 1450, 14/F, Eton Tower, 8 Hysan Avenue, Causeway Bay, Hong Kong</span>
                </span>
              </div>
            </div>

            {/* Social Media Links */}
            <div className="flex items-center gap-2 shrink-0" aria-label="Social Media">
              <a
                href="https://www.instagram.com/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="w-8 h-8 rounded-lg border border-[var(--border-line)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center justify-center transition-colors"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                </svg>
              </a>
              <a
                href="https://x.com/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="X (Twitter)"
                className="w-8 h-8 rounded-lg border border-[var(--border-line)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center justify-center transition-colors"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <a
                href="https://www.linkedin.com/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
                className="w-8 h-8 rounded-lg border border-[var(--border-line)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center justify-center transition-colors"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                  <rect x="2" y="9" width="4" height="12" />
                  <circle cx="4" cy="4" r="2" />
                </svg>
              </a>
              <a
                href="https://www.youtube.com/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube"
                className="w-8 h-8 rounded-lg border border-[var(--border-line)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center justify-center transition-colors"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" />
                  <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" />
                </svg>
              </a>
              <a
                href="https://shriprocraft.com/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Shriprocraft Website"
                className="w-8 h-8 rounded-lg border border-[var(--border-line)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center justify-center transition-colors"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="2" y1="12" x2="22" y2="12" />
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                </svg>
              </a>
            </div>
          </div>

          {/* Bottom Powered By Bar */}
          <div className="pt-5 border-t border-[var(--border-line)] flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
            <p>
              Powered by{" "}
              <a
                href="https://shriprocraft.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--accent-highlight)] hover:underline font-semibold"
              >
                Shriprocraft
              </a>
            </p>
            <a
              href="https://ezremove.ai/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--text-muted)] hover:text-[var(--text-main)] hover:underline transition-colors"
            >
              EzRemove Studio
            </a>
          </div>
        </div>
      </footer>

      {/* Policy / Guide Reader Modal */}
      {activeDoc && (
        <div
          className="fixed inset-0 z-50 bg-[#1c1917]/45 flex items-center justify-center p-4"
          onClick={() => setActiveDocKey(null)}
        >
          <div
            className="w-full max-w-md bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-xl shadow-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="policy-modal-title"
          >
            <div className="px-5 py-4 border-b border-[var(--border-line)] flex items-center justify-between">
              <h2
                id="policy-modal-title"
                className="font-display text-lg font-semibold text-[var(--text-main)]"
              >
                {activeDoc.title}
              </h2>
              <button
                type="button"
                onClick={() => setActiveDocKey(null)}
                aria-label="Close dialog"
                className="p-1 text-[var(--text-soft)] hover:text-[var(--text-main)] rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="p-5 text-xs text-[var(--text-muted)] leading-relaxed space-y-3">
              <p>{activeDoc.body}</p>
              <p className="text-[11px] text-[var(--text-soft)] pt-2 border-t border-[var(--border-line)]">
                EzRemove · Room 1450, 14/F, Eton Tower, 8 Hysan Avenue, Causeway Bay, Hong Kong
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
