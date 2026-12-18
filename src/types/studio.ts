export type BackdropId =
  | "transparent"
  | "pure-white"
  | "studio-gray"
  | "warm-stone"
  | "sage-mist"
  | "terracotta-clay"
  | "editorial-dark"
  | "gold-silk"
  | "custom"
  | "custom-image";

export type AspectRatioId = "original" | "1:1" | "4:5" | "16:9" | "9:16" | "3:4";

export type ShadowStyle = "none" | "contact" | "drop" | "float";

export type ToolMode = "view" | "wand" | "erase" | "restore";

export type WorkspaceTab = "home" | "studio" | "batch" | "export";

export type ExportFormat = "image/png" | "image/jpeg" | "image/webp";

export interface NormalizedPoint {
  x: number; // 0..1000
  y: number; // 0..1000
}

export interface StudioAnalysis {
  subjectLabel: string;
  category: string;
  subjectBox: {
    ymin: number;
    xmin: number;
    ymax: number;
    xmax: number;
  };
  foregroundSeeds: NormalizedPoint[];
  backgroundSeeds: NormalizedPoint[];
  recommendedPreset: BackdropId;
  suggestedSensitivity: number;
  lightingNotes: string;
}

export interface CutoutRecipe {
  sensitivity: number; // 10..80
  edgeStrength: number; // 0..100
  edgeShift: number; // -4..4 px
  feather: number; // 0..8 px
  defringe: number; // 0..100 %
  backdrop: BackdropId;
  customColor: string;
  customImageUrl?: string;
  aspectRatio: AspectRatioId;
  autoCenter: boolean;
  padding: number; // 4..32 %
  shadowStyle: ShadowStyle;
  shadowOpacity: number; // 0..80 %
  exposure: number; // -30..30
  contrast: number; // -30..30
  saturation: number; // -50..50
  warmth: number; // -30..30
}

export type PhotoStatus = "pending" | "processing" | "ready" | "error";

export interface StudioPhotoItem {
  id: string;
  name: string;
  originalUrl: string;
  width: number;
  height: number;
  workWidth: number;
  workHeight: number;
  status: PhotoStatus;
  selected: boolean;
  recipe: CutoutRecipe;
  analysis?: StudioAnalysis;
  aiAnalyzing?: boolean;
  aiError?: string;
  /** Working resolution RGBA source buffer */
  sourceData?: ImageData;
  /** Working resolution raw alpha matte (0..255 per pixel) */
  baseMask?: Uint8ClampedArray;
  /** Undo history of baseMask snapshots */
  maskHistory: Uint8ClampedArray[];
  maskFuture: Uint8ClampedArray[];
  /** Cached thumbnail data URL with current studio recipe applied */
  previewThumbUrl?: string;
  processedAt?: number;
}

export interface ExportSettings {
  format: ExportFormat;
  quality: number; // 0.6..1.0
  maxDimension: number; // 0 = original, 1024, 2048
  filenameSuffix: string;
  scope: "all" | "selected";
}

export interface BackdropPresetMeta {
  id: BackdropId;
  label: string;
  swatchStyle: string;
  imageUrl?: string;
  isDark?: boolean;
}

export interface AgentAction {
  name: string;
  args: Record<string, unknown>;
}

export interface AgentMessage {
  id: string;
  role: "user" | "agent";
  text: string;
  appliedLabels?: string[];
  error?: boolean;
}

