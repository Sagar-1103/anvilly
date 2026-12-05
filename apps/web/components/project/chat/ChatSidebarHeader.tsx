"use client";

import Link from "next/link";
import { SidebarHeader } from "@/components/ui/sidebar";

interface ChatSidebarHeaderProps {
  title?: string | null;
  busy?: boolean;
}

export default function ChatSidebarHeader({ title, busy = false }: ChatSidebarHeaderProps) {
  return (
    <SidebarHeader className="h-9 md:h-12 px-3.5 md:px-4 flex flex-row items-center gap-3 border-b border-[#27272b] shrink-0 bg-[#141417] md:bg-[#18181b]">
      <Link href="/" className="hidden md:inline-block shrink-0 group">
        <span className="text-[15px] font-black tracking-tight font-mono text-white group-hover:text-zinc-300 transition-colors">
          anvilly
        </span>
      </Link>
      <span className="hidden md:block h-3.5 w-px bg-zinc-700/60" />
      <div className="flex items-center justify-between gap-2 min-w-0 flex-1">
        <p className="text-[12px] md:text-[13px] font-medium text-zinc-300 md:text-zinc-100 transition-colors truncate">
          {title || "Untitled Project"}
        </p>
        {busy && (
          <span className="md:hidden inline-flex items-center gap-1.5 text-[10px] font-mono text-violet-300 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse" />
            Working
          </span>
        )}
      </div>
    </SidebarHeader>
  );
}
