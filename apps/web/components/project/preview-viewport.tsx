"use client";

import { RefObject } from "react";
import type { SandboxFilesState } from "@/hooks/use-sandbox-files";
import type { Project } from "@/lib/types";
import CodeEditorView from "./code-editor/CodeEditorView";
import ExpoPreviewCard from "./preview/ExpoPreviewCard";
import PreviewBuildingState from "./preview/PreviewBuildingState";
import { Wifi } from "lucide-react";

export default function PreviewViewport({
  device,
  activeTab,
  project,
  projectUrl,
  iframeRef,
  sandboxFiles,
  isPreviewReady = true,
  liveThought,
}: {
  device: "desktop" | "tablet" | "mobile";
  activeTab: "preview" | "code";
  project?: Project;
  projectUrl: string;
  iframeRef: RefObject<HTMLIFrameElement | null>;
  sandboxFiles: SandboxFilesState;
  isPreviewReady?: boolean;
  liveThought?: string;
}) {
  const isExpo = project?.template === "node_react_native_expo";
  const isMobileView = isExpo || device === "mobile";

  const safeProjectUrl =
    projectUrl && projectUrl.startsWith("http://") && typeof window !== "undefined" && (window.location.protocol === "https:" || projectUrl.includes(".e2b.app"))
      ? projectUrl.replace(/^http:\/\//i, "https://")
      : projectUrl;

  return (
    <div className="flex-1 overflow-auto bg-[#151518] relative flex items-center justify-center p-2 sm:p-4">
      {activeTab === "preview" ? (
        isMobileView ? (
          /* Full-card on small mobile viewports, sleek phone mockup frame on md+ */
          <div className="relative w-full h-full rounded-xl md:w-[380px] md:max-w-full md:h-[740px] md:max-h-[94%] md:rounded-[48px] md:p-2.5 bg-[#242429] border border-[#2d2d34] md:border-[#35353d] shadow-[0_25px_60px_-15px_rgba(0,0,0,0.9),0_0_0_1px_rgba(255,255,255,0.08)] flex flex-col shrink-0 transition-all duration-300 select-none overflow-hidden md:overflow-visible">
            {/* Side button accents (desktop/tablet mockup only) */}
            <div className="hidden md:block absolute -left-[3px] top-24 w-[3px] h-7 bg-zinc-700/80 rounded-l-xs" />
            <div className="hidden md:block absolute -left-[3px] top-36 w-[3px] h-7 bg-zinc-700/80 rounded-l-xs" />
            <div className="hidden md:block absolute -right-[3px] top-28 w-[3px] h-10 bg-zinc-700/80 rounded-r-xs" />

            {/* Inner Phone Screen */}
            <div className="relative w-full h-full rounded-xl md:rounded-[38px] overflow-hidden bg-black flex flex-col border-0 md:border md:border-zinc-800/80">
              {isExpo ? (
                <ExpoPreviewCard
                  projectId={project?.id}
                  expoUrl={project?.expoUrl}
                  tunnelUrl={project?.tunnelUrl}
                  projectTitle={project?.title}
                />
              ) : (
                /* Mobile Web View */
                <div className="w-full h-full flex flex-col bg-white">
                  {/* Status Bar for Mobile Web Preview (md+ mockup only) */}
                  <div className="hidden md:flex w-full bg-[#18181b] text-white px-5 pt-2 pb-1.5 items-center justify-between shrink-0 select-none">
                    <span className="text-[11px] font-semibold tracking-tight text-zinc-300 w-10">
                      9:41
                    </span>
                    <div className="w-20 h-4 bg-black rounded-full border border-zinc-800 flex items-center justify-end px-2 shadow-inner">
                      <div className="w-1.5 h-1.5 rounded-full bg-zinc-900" />
                    </div>
                    <div className="flex items-center gap-1.5 text-zinc-300 w-10 justify-end">
                      <Wifi className="w-3 h-3 text-zinc-300" />
                      <div className="w-4 h-2 border border-zinc-400 rounded-[2px] p-[1px] flex items-center">
                        <div className="h-full w-2 bg-zinc-200 rounded-[1px]" />
                      </div>
                    </div>
                  </div>

                  {!isPreviewReady ? (
                    <div className="w-full flex-1 relative overflow-hidden">
                      <PreviewBuildingState />
                    </div>
                  ) : (
                    safeProjectUrl && (
                      <iframe
                        ref={iframeRef}
                        src={safeProjectUrl}
                        className="w-full flex-1 border-0 bg-white animate-in fade-in duration-300"
                        title="Preview"
                      />
                    )
                  )}

                  {/* Home Indicator (md+ mockup only) */}
                  <div className="hidden md:flex w-full bg-[#18181b] py-1.5 shrink-0 justify-center">
                    <div className="w-28 h-1 bg-zinc-600/70 rounded-full" />
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : device === "tablet" ? (
          <div className="w-[768px] max-w-full h-[90%] max-h-full rounded-2xl p-2 bg-[#242429] border border-[#35353d] shadow-2xl transition-all duration-300">
            <div className="w-full h-full rounded-xl overflow-hidden bg-white relative">
              {!isPreviewReady ? (
                <PreviewBuildingState />
              ) : (
                safeProjectUrl && (
                  <iframe
                    ref={iframeRef}
                    src={safeProjectUrl}
                    className="w-full h-full border-0 bg-white animate-in fade-in duration-300"
                    title="Preview"
                  />
                )
              )}
            </div>
          </div>
        ) : (
          <div className="w-full h-full rounded-xl border border-[#2d2d34] overflow-hidden bg-white shadow-2xl transition-all duration-300 relative">
            {!isPreviewReady ? (
              <PreviewBuildingState />
            ) : (
              safeProjectUrl && (
                <iframe
                  ref={iframeRef}
                  src={safeProjectUrl}
                  className="w-full h-full border-0 bg-white animate-in fade-in duration-300"
                  title="Preview"
                />
              )
            )}
          </div>
        )
      ) : (
        <CodeEditorView sandboxFiles={sandboxFiles} />
      )}
    </div>
  );
}
