"use client";

import type { SandboxFile } from "@/lib/types";
import { X, Radio, PanelLeft } from "lucide-react";
import { FileIcon } from "./FileIcons";
import EditorBreadcrumbs from "./EditorBreadcrumbs";

interface EditorTabBarProps {
  openTabs: SandboxFile[];
  activeFile: SandboxFile | null;
  onSelectTab: (file: SandboxFile) => void;
  onCloseTab: (path: string) => void;
  autoFollow: boolean;
  onToggleAutoFollow: () => void;
  isExplorerOpen?: boolean;
  onToggleExplorer?: () => void;
}

export default function EditorTabBar({
  openTabs,
  activeFile,
  onSelectTab,
  onCloseTab,
  autoFollow,
  onToggleAutoFollow,
  isExplorerOpen,
  onToggleExplorer,
}: EditorTabBarProps) {
  return (
    <div className="flex flex-col shrink-0 select-none">
      {/* Tab Row */}
      <div className="h-9 bg-[#18181b] border-b border-[#27272b] flex items-center justify-between gap-2 px-2 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar h-full flex-1 min-w-0">
          {onToggleExplorer && (
            <button
              type="button"
              onClick={onToggleExplorer}
              aria-label={isExplorerOpen ? "Hide file explorer" : "Show file explorer"}
              title={isExplorerOpen ? "Hide files" : "Browse files"}
              className={`md:hidden h-7 px-2 rounded-md flex items-center gap-1.5 text-xs font-mono shrink-0 border transition-colors cursor-pointer ${
                isExplorerOpen
                  ? "bg-white/10 text-white border-white/15"
                  : "text-zinc-400 hover:text-white border-transparent hover:bg-white/[0.06]"
              }`}
            >
              <PanelLeft className="w-3.5 h-3.5" />
              <span className="text-[11px]">Files</span>
            </button>
          )}
          {openTabs.map((file) => {
            const isActive = activeFile?.path === file.path;
            return (
              <div
                key={file.path}
                onClick={() => onSelectTab(file)}
                className={`group h-7 px-2.5 sm:px-3 rounded-md flex items-center gap-2 text-xs font-mono transition-all cursor-pointer shrink-0 ${
                  isActive
                    ? "bg-[#242428] text-white border border-[#35353c] shadow-xs"
                    : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]"
                }`}
              >
                <FileIcon fileName={file.name} />
                <span className="text-[12px]">{file.name}</span>

                {openTabs.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onCloseTab(file.path);
                    }}
                    className="w-4 h-4 sm:w-3.5 sm:h-3.5 rounded hover:bg-white/15 flex items-center justify-center opacity-75 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity text-zinc-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onToggleAutoFollow}
          className={`h-6 px-2 rounded-md flex items-center gap-1.5 text-[10px] font-mono transition-all cursor-pointer ml-2 shrink-0 ${
            autoFollow
              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
              : "text-zinc-500 hover:text-zinc-300 hover:bg-white/4 border border-transparent"
          }`}
          title={autoFollow ? "Auto-follow AI: ON" : "Auto-follow AI: OFF"}
        >
          <Radio
            className={`w-3 h-3 ${autoFollow ? "animate-pulse" : ""}`}
          />
          {autoFollow ? "Following" : "Follow"}
        </button>
      </div>

      {/* Breadcrumbs Row */}
      {activeFile && <EditorBreadcrumbs activeFile={activeFile} />}
    </div>
  );
}
