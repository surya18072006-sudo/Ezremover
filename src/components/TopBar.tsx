import React, { useEffect, useRef, useState } from "react";
import {
  Bot,
  ChevronDown,
  Download,
  Eraser,
  FolderArchive,
  Keyboard,
  Layers,
  Paintbrush,
  Sliders,
  Sparkles,
  Wand2,
} from "lucide-react";
import { ToolMode, WorkspaceTab } from "../types/studio";

export interface ToolNavigationTarget {
  tab: WorkspaceTab;
  toolMode?: ToolMode;
  panelMode?: "inspector" | "agent";
}

interface TopBarProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onNavigateTool: (target: ToolNavigationTarget) => void;
  onOpenShortcuts: () => void;
  readyCount: number;
  onExportClick: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  onNavigateTool,
  onOpenShortcuts,
  readyCount,
  onExportClick,
}) => {
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setToolsMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setToolsMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, []);

  const selectTool = (target: ToolNavigationTarget) => {
    setToolsMenuOpen(false);
    onNavigateTool(target);
  };

  return (
    <header className="relative h-14 shrink-0 bg-[var(--bg-surface)] border-b border-[var(--border-line)] px-6 flex items-center justify-between gap-8 z-30">
      {/* Zone 1: EzRemove Logo & Wordmark */}
      <button
        type="button"
        onClick={() => {
          setToolsMenuOpen(false);
          onSelectTab("home");
        }}
        className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-highlight)] focus-visible:outline-offset-2 rounded"
      >
        <span className="relative w-[33px] h-[34px] overflow-hidden shrink-0">
          <img
            src="/assets/aistudio/image_7d02ad75.png"
            alt="EzRemove logo"
            className="absolute max-w-none w-[226px] h-[89px] -left-[55px] -top-[18px] mix-blend-multiply brightness-[1.06] contrast-[1.05] pointer-events-none select-none"
          />
        </span>
        <span className="font-display text-xl font-semibold tracking-tight text-[var(--text-main)]">
          EzRemove
        </span>
      </button>

      {/* Zone 2: Three primary navigation options (with openable Tools menu) */}
      <nav
        ref={menuContainerRef}
        aria-label="Primary Navigation"
        className="flex items-center gap-7 relative"
      >
        {/* Option 1: Overview (Hero Section) */}
        <button
          type="button"
          onClick={() => {
            setToolsMenuOpen(false);
            onSelectTab("home");
          }}
          className={`py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors border-b-2 cursor-pointer ${
            activeTab === "home"
              ? "text-[var(--text-main)] border-[var(--accent-highlight)]"
              : "text-[var(--text-muted)] border-transparent hover:text-[var(--text-main)]"
          }`}
        >
          Overview
        </button>

        {/* Option 2: Tools (Menu Open Option) */}
        <div className="relative">
          <button
            type="button"
            aria-expanded={toolsMenuOpen}
            aria-haspopup="menu"
            onClick={() => setToolsMenuOpen((o) => !o)}
            className={`inline-flex items-center gap-1.5 py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors border-b-2 cursor-pointer ${
              toolsMenuOpen
                ? "text-[var(--accent-highlight)] border-[var(--accent-highlight)]"
                : "text-[var(--text-muted)] border-transparent hover:text-[var(--text-main)]"
            }`}
          >
            <span>Tools</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-150 ${
                toolsMenuOpen ? "rotate-180" : ""
              }`}
              aria-hidden="true"
            />
          </button>

          {toolsMenuOpen && (
            <div
              role="menu"
              className="absolute left-1/2 -translate-x-1/2 top-full mt-2 w-[580px] bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-xl shadow-lg p-4 grid grid-cols-3 gap-4 z-40"
            >
              {/* Column 1: Cutout Tools */}
              <div className="space-y-1.5">
                <p className="px-2 text-[11px] font-semibold text-[var(--text-soft)]">
                  01. Cutout Tools
                </p>
                <MenuToolItem
                  icon={<Sparkles className="w-3.5 h-3.5 text-[var(--accent-highlight)]" />}
                  label="Studio Canvas"
                  desc="Edge-aware cutouts"
                  onClick={() =>
                    selectTool({ tab: "studio", toolMode: "view", panelMode: "inspector" })
                  }
                />
                <MenuToolItem
                  icon={<Wand2 className="w-3.5 h-3.5 text-[var(--text-main)]" />}
                  label="Magic Wand"
                  desc="Clear inner pockets"
                  onClick={() =>
                    selectTool({ tab: "studio", toolMode: "wand", panelMode: "inspector" })
                  }
                />
                <MenuToolItem
                  icon={<Eraser className="w-3.5 h-3.5 text-[var(--text-main)]" />}
                  label="Erase Brush"
                  desc="Trim unwanted areas"
                  onClick={() =>
                    selectTool({ tab: "studio", toolMode: "erase", panelMode: "inspector" })
                  }
                />
                <MenuToolItem
                  icon={<Paintbrush className="w-3.5 h-3.5 text-[var(--text-main)]" />}
                  label="Restore Brush"
                  desc="Paint back details"
                  onClick={() =>
                    selectTool({ tab: "studio", toolMode: "restore", panelMode: "inspector" })
                  }
                />
              </div>

              {/* Column 2: Studio & Agent */}
              <div className="space-y-1.5">
                <p className="px-2 text-[11px] font-semibold text-[var(--text-soft)]">
                  02. Studio &amp; AI
                </p>
                <MenuToolItem
                  icon={<Bot className="w-3.5 h-3.5 text-[var(--accent-highlight)]" />}
                  label="AI Retouch Agent"
                  desc="Prompt batch edits"
                  onClick={() =>
                    selectTool({ tab: "studio", toolMode: "view", panelMode: "agent" })
                  }
                />
                <MenuToolItem
                  icon={<Sliders className="w-3.5 h-3.5 text-[var(--text-main)]" />}
                  label="Backdrops & Tone"
                  desc="Shadows & framing"
                  onClick={() =>
                    selectTool({ tab: "studio", toolMode: "view", panelMode: "inspector" })
                  }
                />
                <MenuToolItem
                  icon={<Keyboard className="w-3.5 h-3.5 text-[var(--text-main)]" />}
                  label="Shortcuts"
                  desc="Studio hotkeys"
                  onClick={() => {
                    setToolsMenuOpen(false);
                    onOpenShortcuts();
                  }}
                />
              </div>

              {/* Column 3: Batch & Export */}
              <div className="space-y-1.5">
                <p className="px-2 text-[11px] font-semibold text-[var(--text-soft)]">
                  03. Batch Flow
                </p>
                <MenuToolItem
                  icon={<Layers className="w-3.5 h-3.5 text-[var(--text-main)]" />}
                  label="Batch Queue"
                  desc="Contact sheet grid"
                  onClick={() => selectTool({ tab: "batch" })}
                />
                <MenuToolItem
                  icon={<FolderArchive className="w-3.5 h-3.5 text-[var(--accent-highlight)]" />}
                  label="ZIP Export Center"
                  desc="PNG, JPEG & WebP"
                  onClick={() => selectTool({ tab: "export" })}
                />
              </div>
            </div>
          )}
        </div>

        {/* Option 3: Batch Studio */}
        <button
          type="button"
          onClick={() => {
            setToolsMenuOpen(false);
            onSelectTab("studio");
          }}
          className={`py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors border-b-2 cursor-pointer ${
            activeTab === "studio" || activeTab === "batch" || activeTab === "export"
              ? "text-[var(--text-main)] border-[var(--accent-highlight)]"
              : "text-[var(--text-muted)] border-transparent hover:text-[var(--text-main)]"
          }`}
        >
          Batch Studio
        </button>
      </nav>

      {/* Zone 3: Single primary action */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            setToolsMenuOpen(false);
            onExportClick();
          }}
          disabled={readyCount === 0}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] bg-[var(--accent-bg)] hover:bg-[var(--accent-hover)] disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-highlight)] focus-visible:outline-offset-2"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Export Batch ({readyCount})</span>
        </button>
      </div>
    </header>
  );
};

interface MenuToolItemProps {
  icon: React.ReactNode;
  label: string;
  desc: string;
  onClick: () => void;
}

const MenuToolItem: React.FC<MenuToolItemProps> = ({ icon, label, desc, onClick }) => (
  <button
    type="button"
    role="menuitem"
    onClick={onClick}
    className="w-full text-left px-2 py-2 rounded-lg hover:bg-[var(--bg-subtle)] flex items-start gap-2.5 transition-colors cursor-pointer"
  >
    <span className="mt-0.5 shrink-0">{icon}</span>
    <span className="min-w-0">
      <span className="block text-xs font-semibold text-[var(--text-main)] leading-tight">
        {label}
      </span>
      <span className="block text-[11px] text-[var(--text-muted)] mt-0.5 leading-tight">
        {desc}
      </span>
    </span>
  </button>
);
