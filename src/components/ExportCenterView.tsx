import React, { useState } from "react";
import { Archive, ArrowLeft, CheckCircle2, Download, FileCode2 } from "lucide-react";
import {
  downloadPhotosAsZip,
  exportStudioBlob,
  resolveOutputDimensions,
  sanitizeExportFilename,
} from "../lib/studioEngine";
import { ExportFormat, ExportSettings, StudioPhotoItem } from "../types/studio";

interface ExportCenterViewProps {
  photos: StudioPhotoItem[];
  onDownloadSingle: (id: string, settings: ExportSettings) => void;
  onGoOverview: () => void;
  onBackToStudio: () => void;
}

export const ExportCenterView: React.FC<ExportCenterViewProps> = ({
  photos,
  onDownloadSingle,
  onGoOverview,
  onBackToStudio,
}) => {
  const [settings, setSettings] = useState<ExportSettings>({
    format: "image/png",
    quality: 0.92,
    maxDimension: 0,
    filenameSuffix: "-studio",
    scope: "all",
  });
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [exportDoneMessage, setExportDoneMessage] = useState<string | null>(null);

  const readyPhotos = photos.filter((p) => p.status === "ready" && p.baseMask);
  const targetPhotos =
    settings.scope === "selected"
      ? readyPhotos.filter((p) => p.selected)
      : readyPhotos;

  const extForFormat = (fmt: ExportFormat) =>
    fmt === "image/png" ? "png" : fmt === "image/jpeg" ? "jpg" : "webp";

  const sanitizeFilename = sanitizeExportFilename;

  const escapeHtml = (value: string) =>
    value
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const blobToDataUrl = (blob: Blob): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Failed to encode image."));
      reader.readAsDataURL(blob);
    });

  const handleDownloadZip = async () => {
    if (targetPhotos.length === 0 || isExporting) return;
    setIsExporting(true);
    setExportDoneMessage(null);
    setProgress({ current: 0, total: targetPhotos.length });

    try {
      const count = await downloadPhotosAsZip(
        targetPhotos,
        {
          format: settings.format,
          quality: settings.quality,
          maxDimension: settings.maxDimension,
          filenameSuffix: settings.filenameSuffix,
          archiveName: `ez-remove-batch-${targetPhotos.length}.zip`,
        },
        (current, total) => setProgress({ current, total })
      );

      setExportDoneMessage(`Downloaded ${count} studio photos as a .zip archive.`);
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadHtml = async () => {
    if (targetPhotos.length === 0 || isExporting) return;
    setIsExporting(true);
    setExportDoneMessage(null);
    setProgress({ current: 0, total: targetPhotos.length });

    try {
      const ext = extForFormat(settings.format);
      const cards: string[] = [];

      for (let i = 0; i < targetPhotos.length; i++) {
        const item = targetPhotos[i];
        if (!item.baseMask) continue;

        const blob = await exportStudioBlob(
          item.originalUrl,
          item.baseMask,
          item.workWidth,
          item.workHeight,
          item.recipe,
          settings.format,
          settings.quality,
          settings.maxDimension
        );
        const dataUrl = await blobToDataUrl(blob);
        const title = escapeHtml(item.analysis?.subjectLabel || item.name);
        const fileName = escapeHtml(
          `${sanitizeFilename(item.analysis?.subjectLabel || item.name)}${settings.filenameSuffix}.${ext}`
        );
        const dims = resolveOutputDimensions(
          item.width,
          item.height,
          item.recipe.aspectRatio,
          settings.maxDimension
        );
        const backdropName = escapeHtml(item.recipe.backdrop.replace("-", " "));

        cards.push(`
          <article class="card">
            <div class="frame"><img src="${dataUrl}" alt="${title}" /></div>
            <div class="meta">
              <div>
                <h2>${title}</h2>
                <p>${dims.width} &times; ${dims.height} px &middot; ${backdropName}</p>
              </div>
              <a class="dl" href="${dataUrl}" download="${fileName}">Download</a>
            </div>
          </article>`);

        setProgress({ current: i + 1, total: targetPhotos.length });
      }

      const htmlDoc = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>EzRemove Studio Batch (${targetPhotos.length} Assets)</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #f4efe8; color: #1c1917; padding: 36px 24px 60px; }
  .wrap { max-width: 1160px; margin: 0 auto; }
  header { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 12px; padding-bottom: 20px; border-bottom: 1px solid #ddd4c7; margin-bottom: 28px; }
  h1 { margin: 0; font-family: Georgia, serif; font-size: 32px; font-weight: 600; }
  .sub { font-size: 13px; color: #5c564f; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 20px; }
  .card { background: #fcfbf9; border: 1px solid #ddd4c7; border-radius: 12px; overflow: hidden; display: flex; flex-direction: column; }
  .frame { aspect-ratio: 1 / 1; background-color: #fcfbf9; background-image: linear-gradient(45deg, #e9e2d7 25%, transparent 25%), linear-gradient(-45deg, #e9e2d7 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e9e2d7 75%), linear-gradient(-45deg, transparent 75%, #e9e2d7 75%); background-size: 16px 16px; background-position: 0 0, 0 8px, 8px -8px, -8px 0; display: flex; align-items: center; justify-content: center; padding: 16px; border-bottom: 1px solid #ddd4c7; }
  .frame img { max-width: 100%; max-height: 100%; object-fit: contain; }
  .meta { padding: 14px 16px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .meta h2 { margin: 0; font-size: 14px; font-weight: 600; }
  .meta p { margin: 4px 0 0; font-size: 12px; color: #5c564f; text-transform: capitalize; }
  .dl { padding: 7px 12px; font-size: 12px; font-weight: 600; background: #1c1917; color: #faf7f2; text-decoration: none; border-radius: 8px; white-space: nowrap; }
  .dl:hover { background: #332e2a; }
  footer { margin-top: 36px; padding-top: 18px; border-top: 1px solid #ddd4c7; font-size: 12px; color: #5c564f; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px; }
</style>
</head>
<body>
  <div class="wrap">
    <header>
      <h1>EzRemove Studio Export</h1>
      <span class="sub">${targetPhotos.length} processed studio assets</span>
    </header>
    <main class="grid">${cards.join("\n")}</main>
    <footer>
      <span>Generated by EzRemove Batch Photo Studio</span>
      <span>Powered by Shriprocraft</span>
    </footer>
  </div>
</body>
</html>`;

      const htmlBlob = new Blob([htmlDoc], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(htmlBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ez-remove-gallery-${targetPhotos.length}.html`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);

      setExportDoneMessage(
        `Exported ${targetPhotos.length} studio photos in standalone HTML gallery.`
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <main className="flex-1 bg-[var(--bg-canvas)] overflow-y-auto p-8">
      <div className="max-w-[1160px] mx-auto grid grid-cols-12 gap-6 items-start">
        {/* Left: Export Settings */}
        <section className="col-span-5 bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-3 text-xs">
            <button
              type="button"
              onClick={onGoOverview}
              className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Overview</span>
            </button>
            <span className="text-[var(--border-strong)]" aria-hidden="true">
              /
            </span>
            <button
              type="button"
              onClick={onBackToStudio}
              className="text-[var(--accent-highlight)] hover:underline font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              Back to Process
            </button>
          </div>
          <div>
            <h1 className="font-display text-2xl font-semibold text-[var(--text-main)]">
              Export Center
            </h1>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              Configure output format, sizing, and package processed cutouts into a ZIP archive.
            </p>
          </div>

          <div className="space-y-4 pt-2 border-t border-[var(--border-line)]">
            <div>
              <span className="text-xs font-medium text-[var(--text-main)] block mb-1.5">
                Export Scope
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[var(--bg-subtle)] rounded-lg">
                <button
                  type="button"
                  onClick={() => setSettings((s) => ({ ...s, scope: "all" }))}
                  className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    settings.scope === "all"
                      ? "bg-[var(--bg-surface)] text-[var(--text-main)] shadow-xs"
                      : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
                  }`}
                >
                  All Ready ({readyPhotos.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSettings((s) => ({ ...s, scope: "selected" }))}
                  className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    settings.scope === "selected"
                      ? "bg-[var(--bg-surface)] text-[var(--text-main)] shadow-xs"
                      : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
                  }`}
                >
                  Selected ({readyPhotos.filter((p) => p.selected).length})
                </button>
              </div>
            </div>

            <div>
              <span className="text-xs font-medium text-[var(--text-main)] block mb-1.5">
                File Format
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "image/png", label: "PNG (Alpha)" },
                    { id: "image/jpeg", label: "JPEG" },
                    { id: "image/webp", label: "WebP" },
                  ] as const
                ).map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, format: fmt.id }))}
                    className={`py-2 px-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      settings.format === fmt.id
                        ? "bg-[var(--accent-bg)] text-[var(--accent-fg)] border-[var(--accent-bg)]"
                        : "bg-[var(--bg-surface)] text-[var(--text-main)] border-[var(--border-line)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>
              {settings.format === "image/jpeg" && (
                <p className="text-[11px] text-[var(--text-muted)] mt-1.5">
                  Transparent backdrops automatically export onto Pure White (#FFFFFF) for JPEG.
                </p>
              )}
            </div>

            <div>
              <span className="text-xs font-medium text-[var(--text-main)] block mb-1.5">
                Output Resolution
              </span>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { val: 0, label: "Original" },
                  { val: 1024, label: "1024 px" },
                  { val: 2048, label: "2048 px" },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, maxDimension: opt.val }))}
                    className={`py-2 px-2 text-xs font-medium rounded-lg border transition-colors tabular-nums cursor-pointer ${
                      settings.maxDimension === opt.val
                        ? "bg-[var(--accent-bg)] text-[var(--accent-fg)] border-[var(--accent-bg)]"
                        : "bg-[var(--bg-surface)] text-[var(--text-main)] border-[var(--border-line)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {settings.format !== "image/png" && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[var(--text-main)]">Compression Quality</span>
                  <span className="font-mono text-[var(--text-main)] tabular-nums">
                    {Math.round(settings.quality * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.6}
                  max={1}
                  step={0.02}
                  value={settings.quality}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, quality: Number(e.target.value) }))
                  }
                  className="studio-slider w-full"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="suffix-input"
                className="text-xs font-medium text-[var(--text-main)] block mb-1.5"
              >
                Filename Suffix
              </label>
              <input
                id="suffix-input"
                type="text"
                value={settings.filenameSuffix}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, filenameSuffix: e.target.value }))
                }
                placeholder="-studio"
                className="w-full px-3 py-2 text-xs font-mono text-[var(--text-main)] bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-lg focus:outline-none focus:border-[var(--accent-highlight)]"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-[var(--border-line)] space-y-3">
            {isExporting && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-[var(--text-muted)] tabular-nums">
                  <span>Rendering high-res assets...</span>
                  <span>
                    {progress.current} / {progress.total}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-[var(--bg-subtle)] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[var(--accent-bg)] transition-all duration-150"
                    style={{
                      width: `${
                        progress.total > 0
                          ? Math.round((progress.current / progress.total) * 100)
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            )}

            {exportDoneMessage && (
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{exportDoneMessage}</span>
              </div>
            )}

            <div className="space-y-2">
              <button
                type="button"
                onClick={handleDownloadZip}
                disabled={targetPhotos.length === 0 || isExporting}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[var(--accent-fg)] bg-[var(--accent-bg)] hover:bg-[var(--accent-hover)] disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer"
              >
                <Archive className="w-4 h-4" aria-hidden="true" />
                <span>
                  {isExporting
                    ? "Packaging .zip..."
                    : `Download .zip Archive (${targetPhotos.length} files)`}
                </span>
              </button>

              <button
                type="button"
                onClick={handleDownloadHtml}
                disabled={targetPhotos.length === 0 || isExporting}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[var(--text-main)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] border border-[var(--border-strong)] disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer"
              >
                <FileCode2 className="w-4 h-4 text-[var(--accent-highlight)]" aria-hidden="true" />
                <span>Download HTML Gallery (.html)</span>
              </button>
            </div>
          </div>
        </section>

        {/* Right: Output Manifest Table */}
        <section className="col-span-7 bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--border-line)] flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-[var(--text-main)]">
              Output Manifest
            </h2>
            <span className="text-xs text-[var(--text-muted)] tabular-nums">
              {targetPhotos.length} queued for export
            </span>
          </div>

          {targetPhotos.length === 0 ? (
            <div className="p-10 text-center text-xs text-[var(--text-muted)]">
              No ready photos match your current export scope.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-line)] text-[11px] font-medium text-[var(--text-muted)] bg-[var(--bg-canvas)]/70">
                    <th className="py-2.5 px-4">Asset</th>
                    <th className="py-2.5 px-3">Backdrop</th>
                    <th className="py-2.5 px-3 text-right">Output Size</th>
                    <th className="py-2.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-line)] text-xs">
                  {targetPhotos.map((item) => {
                    const outDims = resolveOutputDimensions(
                      item.width,
                      item.height,
                      item.recipe.aspectRatio,
                      settings.maxDimension
                    );
                    const fileLabel = `${sanitizeFilename(
                      item.analysis?.subjectLabel || item.name
                    )}${settings.filenameSuffix}.${extForFormat(settings.format)}`;
                    return (
                      <tr key={item.id} className="hover:bg-[var(--bg-subtle)]/50">
                        <td className="py-2.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded border border-[var(--border-line)] checkerboard-bg-sm overflow-hidden shrink-0 flex items-center justify-center">
                              <img
                                src={item.previewThumbUrl || item.originalUrl}
                                alt={item.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-contain"
                              />
                            </div>
                            <span className="font-mono text-xs text-[var(--text-main)] truncate max-w-[200px]">
                              {fileLabel}
                            </span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-[var(--text-muted)] capitalize">
                          {item.recipe.backdrop.replace("-", " ")}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-[var(--text-main)] tabular-nums">
                          {outDims.width}×{outDims.height}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => onDownloadSingle(item.id, settings)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-highlight)] hover:underline cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Save</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
};
