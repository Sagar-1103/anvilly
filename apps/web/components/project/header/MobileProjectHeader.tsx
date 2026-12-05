"use client";

import Link from "next/link";
import { Code2, Eye, MessageSquare } from "lucide-react";
import UserAvatarMenu from "@/components/shared/UserAvatarMenu";

export type MobileIDEView = "chat" | "preview" | "code";

interface MobileProjectHeaderProps {
  activeView: MobileIDEView;
  onSelectView: (view: MobileIDEView) => void;
  busy?: boolean;
  isPreviewReady?: boolean;
}

export default function MobileProjectHeader({
  activeView,
  onSelectView,
  busy = false,
  isPreviewReady = false,
}: MobileProjectHeaderProps) {
  const tabs: {
    id: MobileIDEView;
    label: string;
    icon: typeof MessageSquare;
  }[] = [
    { id: "chat", label: "Chat", icon: MessageSquare },
    { id: "preview", label: "Preview", icon: Eye },
    { id: "code", label: "Code", icon: Code2 },
  ];

  return (
    <header className="md:hidden h-12 shrink-0 bg-[#18181b] border-b border-[#27272b] px-2.5 flex items-center justify-between gap-2 z-30">
      <Link href="/" className="shrink-0 group">
        <span className="text-[14px] min-[380px]:text-[15px] font-black tracking-tight font-mono text-white group-hover:text-zinc-300 transition-colors">
          anvilly
        </span>
      </Link>

      <div
        role="tablist"
        aria-label="Project view"
        className="flex p-0.5 rounded-lg bg-[#242428] border border-[#35353c] shrink-0"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeView === tab.id;
          const showBusyDot = tab.id === "chat" && busy;
          const showReadyDot =
            tab.id === "preview" && !busy && isPreviewReady && activeView === "chat";

          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectView(tab.id)}
              className={`relative px-2 min-[360px]:px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap transition-all cursor-pointer ${
                isActive
                  ? "bg-[#34343a] text-white shadow-xs"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
              <span>{tab.label}</span>
              {showBusyDot && (
                <span
                  aria-hidden="true"
                  className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse shrink-0"
                />
              )}
              {showReadyDot && (
                <span
                  aria-hidden="true"
                  className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="shrink-0">
        <UserAvatarMenu size="sm" align="right" />
      </div>
    </header>
  );
}
