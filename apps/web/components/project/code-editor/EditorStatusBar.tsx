"use client";

import type { SandboxFile } from "@/lib/types";

interface EditorStatusBarProps {
  activeFile: SandboxFile;
  lineCount: number;
}

export default function EditorStatusBar({
  activeFile,
  lineCount,
}: EditorStatusBarProps) {
  return (
    <div className="h-6 bg-[#18181b] border-t border-[#27272b] px-2.5 sm:px-3 flex items-center justify-between gap-3 text-[11px] font-mono text-zinc-400 shrink-0 select-none overflow-hidden">
      <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
        <span className="flex items-center gap-1.5 text-zinc-400 min-w-0">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
          <span className="truncate">{activeFile.path}</span>
        </span>
        <span className="shrink-0">{lineCount} lines</span>
      </div>

      <div className="flex items-center gap-3 sm:gap-4 shrink-0">
        <span className="capitalize hidden sm:inline">{activeFile.language}</span>
        <span className="hidden sm:inline">UTF-8</span>
        <span className="flex items-center gap-1.5 text-emerald-400/80">
          <span className="w-1 h-1 rounded-full bg-emerald-400 animate-pulse" />
          Live
        </span>
      </div>
    </div>
  );
}
