"use client";

import { useState, useRef, useEffect } from "react";
import { useSession } from "next-auth/react";
import { BACKEND_URL } from "@/lib/config";
import { SidebarTrigger } from "../ui/sidebar";
import { Project } from "@/lib/types";
import ViewModeSwitcher from "./header/ViewModeSwitcher";
import DeviceToolbar from "./header/DeviceToolbar";
import UserAvatarMenu from "@/components/shared/UserAvatarMenu";
import ExpoDeployModal from "./ExpoDeployModal";
import { Share2, Pencil, Smartphone, Loader2, ChevronDown, Download, Copy, Rocket } from "lucide-react";
import { toast } from "sonner";

const SHARE_CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes cache

interface RightHeaderProps {
  device: "desktop" | "tablet" | "mobile";
  setDevice: (d: "desktop" | "tablet" | "mobile") => void;
  activeTab: "preview" | "code";
  setActiveTab: (t: "preview" | "code") => void;
  reloadProjectLink: () => void;
  project: Project;
  onEdit?: () => void;
  isPreviewReady?: boolean;
}

export default function RightHeader({
  device,
  setDevice,
  activeTab,
  setActiveTab,
  reloadProjectLink,
  project,
  onEdit,
  isPreviewReady = true,
}: RightHeaderProps) {
  const { data: session } = useSession();
  const [isDeployOpen, setIsDeployOpen] = useState(false);
  const [isShareMenuOpen, setIsShareMenuOpen] = useState(false);
  const [apkDownloadUrl, setApkDownloadUrl] = useState<string | null>(null);
  const [sharingWeb, setSharingWeb] = useState(false);
  const shareMenuRef = useRef<HTMLDivElement>(null);

  const cachedApkRef = useRef<{
    projectId: string;
    url: string | null;
    timestamp: number;
  } | null>(null);

  const isExpo = project.template === "node_react_native_expo";

  // Check whether a finished APK build exists whenever Share opens (or project changes)
  useEffect(() => {
    const projectId = project.id;
    const jwtToken = session?.jwtToken;
    if (!isExpo || !projectId || !jwtToken) {
      setApkDownloadUrl(null);
      return;
    }

    const now = Date.now();
    if (
      cachedApkRef.current &&
      cachedApkRef.current.projectId === projectId &&
      cachedApkRef.current.url &&
      now - cachedApkRef.current.timestamp < SHARE_CACHE_TTL_MS
    ) {
      setApkDownloadUrl(cachedApkRef.current.url);
      return;
    }

    let cancelled = false;
    fetch(`${BACKEND_URL}/api/projects/${projectId}/builds`, {
      headers: { Authorization: `Bearer ${jwtToken}` },
      credentials: "include",
    })
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        const finishedBuild =
          data?.success && Array.isArray(data.builds)
            ? data.builds.find(
                (b: any) =>
                  b.status === "FINISHED" &&
                  Boolean(b.artifactUrl) &&
                  (!b.buildType || b.buildType === "APK")
              )
            : undefined;
        const url = finishedBuild?.artifactUrl || null;
        cachedApkRef.current = {
          projectId,
          url,
          timestamp: Date.now(),
        };
        setApkDownloadUrl(url);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [isExpo, project.id, session?.jwtToken, isShareMenuOpen, isDeployOpen]);

  // Close share dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (shareMenuRef.current && !shareMenuRef.current.contains(e.target as Node)) {
        setIsShareMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Web project share (direct copy)
  const handleWebShare = async () => {
    if (sharingWeb) return;
    setSharingWeb(true);
    try {
      if (typeof window === "undefined") return;

      if (project.url) {
        const safeUrl =
          project.url.startsWith("http://") &&
          (window.location.protocol === "https:" || project.url.includes(".e2b.app"))
            ? project.url.replace(/^http:\/\//i, "https://")
            : project.url;
        await navigator.clipboard.writeText(safeUrl);
        toast.success("Live preview link copied to clipboard!");
        return;
      }

      await navigator.clipboard.writeText(window.location.href);
      toast.success("Project link copied to clipboard!");
    } catch {
      toast.error("Failed to copy link");
    } finally {
      setSharingWeb(false);
    }
  };

  // Mobile Option 1: Expo Go Link
  const handleCopyExpoLink = async () => {
    try {
      const expoLink = project.expoUrl || project.tunnelUrl;
      if (expoLink) {
        await navigator.clipboard.writeText(expoLink);
        toast.success("Expo Go link copied to clipboard!");
      } else {
        await navigator.clipboard.writeText(window.location.href);
        toast.success("Project link copied to clipboard!");
      }
      setIsShareMenuOpen(false);
    } catch {
      toast.error("Failed to copy link");
    }
  };

  // Mobile Option 2: Download APK Link (only available when a finished APK build exists)
  const handleCopyDownloadLink = async () => {
    if (!apkDownloadUrl) return;
    try {
      await navigator.clipboard.writeText(apkDownloadUrl);
      toast.success("APK download link copied to clipboard!");
      setIsShareMenuOpen(false);
    } catch {
      toast.error("Failed to copy link");
    }
  };

  const handleShareClick = () => {
    if (isExpo) {
      setIsShareMenuOpen((prev) => !prev);
    } else {
      handleWebShare();
    }
  };

  return (
    <header className="h-10 md:h-12 shrink-0 bg-[#141417] md:bg-[#18181b] border-b border-[#27272b] px-3 md:px-4 flex items-center justify-between gap-2 z-30 relative">
      {/* Desktop Left: sidebar toggle + preview/code switcher */}
      <div className="hidden md:flex items-center gap-2.5 shrink-0 min-w-0">
        <SidebarTrigger className="text-zinc-400 cursor-pointer hover:text-white -ml-1 hover:bg-white/[0.06] transition-colors shrink-0" />
        <ViewModeSwitcher activeTab={activeTab} setActiveTab={setActiveTab} />
      </div>

      {/* Mobile Left (Code tab): concise project title */}
      {activeTab === "code" && (
        <p className="md:hidden text-xs font-medium text-zinc-300 truncate min-w-0 flex-1">
          {project.title || "Untitled Project"}
        </p>
      )}

      {/* Center: Device cycle & navigation toolbar (inline left on mobile Preview, centered on md+) */}
      <div
        className={`md:absolute md:left-1/2 md:-translate-x-1/2 shrink-0 ${
          activeTab === "code" ? "hidden md:block" : ""
        }`}
      >
        <DeviceToolbar
          device={device}
          setDevice={setDevice}
          reloadProjectLink={reloadProjectLink}
          projectUrl={project.url}
          template={project.template}
          isPreviewReady={isPreviewReady}
        />
      </div>

      {/* Right: Actions Group + User Avatar & Menu */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 ml-auto shrink-0">
        <div className="relative" ref={shareMenuRef}>
          <div className="flex items-center rounded-full bg-[#242429] border border-white/10 shadow-xs overflow-hidden">
            {isExpo && project.id && (
              <button
                type="button"
                onClick={() => setIsDeployOpen(true)}
                className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 md:py-1.5 text-indigo-300 hover:text-white hover:bg-indigo-500/20 text-[11px] sm:text-xs font-medium transition-colors cursor-pointer select-none"
                title="Deploy to Expo Dashboard (APK / AAB)"
              >
                <Rocket className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                <span>Deploy</span>
              </button>
            )}

            {isExpo && project.id && onEdit && (
              <div className="w-px h-3.5 bg-white/10 shrink-0" />
            )}

            {onEdit && (
              <button
                type="button"
                onClick={onEdit}
                className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 md:py-1.5 text-violet-300 hover:text-white hover:bg-violet-500/20 text-[11px] sm:text-xs font-medium transition-colors cursor-pointer select-none"
                title="Edit Project Details"
              >
                <Pencil className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                <span>Edit</span>
              </button>
            )}

            {onEdit && <div className="w-px h-3.5 bg-white/10 shrink-0" />}

            <button
              type="button"
              onClick={handleShareClick}
              disabled={sharingWeb}
              className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 md:py-1.5 text-zinc-300 hover:text-white text-[11px] sm:text-xs font-medium transition-colors cursor-pointer select-none disabled:opacity-50 ${
                isShareMenuOpen ? "bg-white/[0.12] text-white" : "hover:bg-white/[0.08]"
              }`}
              title={isExpo ? "Share Project Options" : "Share Project"}
            >
              {sharingWeb ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-zinc-400 shrink-0" />
              ) : (
                <Share2 className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              )}
              <span>Share</span>
              {isExpo && (
                <ChevronDown
                  className={`w-3 h-3 text-zinc-400 transition-transform duration-200 shrink-0 ${
                    isShareMenuOpen ? "rotate-180" : ""
                  }`}
                />
              )}
            </button>
          </div>

          {/* Mobile Share Dropdown Menu */}
          {isExpo && isShareMenuOpen && (
            <div className="absolute right-0 top-full mt-2 w-64 max-w-[calc(100vw-1.5rem)] rounded-xl bg-[#1c1c20] border border-white/10 shadow-2xl shadow-black/80 p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-2.5 py-1.5 text-[11px] font-medium text-zinc-400 border-b border-white/5 mb-1 flex items-center justify-between">
                <span>Share Mobile App</span>
                <span className="text-[10px] text-zinc-500">
                  {apkDownloadUrl ? "2 options" : "1 option"}
                </span>
              </div>

              {/* Option 1: Expo Go Link */}
              <button
                type="button"
                onClick={handleCopyExpoLink}
                className="w-full text-left p-2 rounded-lg text-zinc-300 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer flex items-center justify-between group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-md bg-purple-500/10 text-purple-400 border border-purple-500/20 group-hover:border-purple-500/40 transition-colors shrink-0">
                    <Smartphone className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="text-xs font-medium text-white">Expo Go Link</div>
                    <div className="text-[10px] text-zinc-400">Test live in Expo Go app</div>
                  </div>
                </div>
                <Copy className="w-3.5 h-3.5 text-zinc-500 group-hover:text-zinc-300 transition-colors shrink-0" />
              </button>

              {/* Option 2: Download APK Link (only shown when a finished APK build exists) */}
              {apkDownloadUrl && (
                <button
                  type="button"
                  onClick={handleCopyDownloadLink}
                  className="w-full text-left p-2 rounded-lg text-zinc-300 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer flex items-center justify-between group mt-0.5"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 group-hover:border-emerald-500/40 transition-colors shrink-0">
                      <Download className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="text-xs font-medium text-white">Download APK Link</div>
                      <div className="text-[10px] text-zinc-400">Installable Android package</div>
                    </div>
                  </div>
                  <Copy className="w-3.5 h-3.5 text-zinc-500 group-hover:text-zinc-300 transition-colors shrink-0" />
                </button>
              )}
            </div>
          )}
        </div>

        <div className="hidden md:block">
          <UserAvatarMenu size="md" align="right" />
        </div>
      </div>

      {isExpo && project.id && (
        <ExpoDeployModal
          isOpen={isDeployOpen}
          onClose={() => setIsDeployOpen(false)}
          projectId={project.id}
          projectTitle={project.title || undefined}
        />
      )}
    </header>
  );
}
