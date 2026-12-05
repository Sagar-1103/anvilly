"use client";

import { useRef } from "react";
import { X } from "lucide-react";
import PlatformTabs from "./PlatformTabs";
import SuggestionChips, { SuggestionItem } from "./SuggestionChips";
import GenerateButton from "./GenerateButton";
import ModelSelectorChip from "@/components/shared/ModelSelectorChip";
import { useCredentials } from "@/contexts/credential-context";
import { useSession } from "next-auth/react";

interface PromptCardProps {
  promptValue: string;
  setPromptValue: (val: string) => void;
  activeTab: "mobile" | "web";
  setActiveTab: (tab: "mobile" | "web") => void;
  isLoading: boolean;
  quickSuggestions: (string | SuggestionItem)[];
  onSendPrompt: (e?: React.FormEvent | React.KeyboardEvent) => void;
}

export default function PromptCard({
  promptValue,
  setPromptValue,
  activeTab,
  setActiveTab,
  isLoading,
  quickSuggestions,
  onSendPrompt,
}: PromptCardProps) {
  const { status } = useSession();
  const { hasModel } = useCredentials();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  return (
    <div className="relative z-10 mt-8 sm:mt-14 w-full max-w-2xl animate-fade-in-up stagger-3">
      <div className="relative group rounded-3xl p-0.5 bg-linear-to-b from-violet-500/50 via-zinc-800/30 to-zinc-800/60 shadow-2xl shadow-black/80 transition-all duration-300 hover:from-violet-500/60 focus-within:from-violet-500/65 focus-within:to-zinc-800/60">
        <div className="bg-[#08070c]/90 rounded-[22px] p-3 sm:p-4 backdrop-blur-xl border border-zinc-800/70 flex flex-col justify-between min-h-48 sm:min-h-52.5">
          {/* Top Bar: Platform Selector & Clear Action */}
          <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b border-zinc-800/40">
            <PlatformTabs activeTab={activeTab} setActiveTab={setActiveTab} />
            {promptValue && !isLoading && (
              <button
                type="button"
                onClick={() => {
                  setPromptValue("");
                  textareaRef.current?.focus();
                }}
                aria-label="Clear prompt"
                title="Clear prompt"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-zinc-400 hover:text-zinc-100 bg-zinc-900/70 hover:bg-zinc-800 border border-zinc-800/70 hover:border-zinc-700 transition-all duration-150 cursor-pointer shrink-0 animate-fade-in"
              >
                <X className="w-3 h-3" />
                <span>Clear</span>
              </button>
            )}
          </div>

          {/* Main Textarea */}
          <textarea
            ref={textareaRef}
            id="hero-prompt-input"
            value={promptValue}
            onChange={(e) => setPromptValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                onSendPrompt(e);
              }
            }}
            disabled={isLoading}
            placeholder={
              activeTab === "mobile"
                ? "Build a mobile habit tracker app with streak calendar and daily goals..."
                : "Build a modern developer portfolio with an interactive project showcase..."
            }
            rows={3}
            className="w-full bg-transparent text-zinc-100 placeholder:text-zinc-600 text-sm sm:text-base px-2 py-1 resize-none focus:outline-none leading-relaxed disabled:opacity-60"
          />

          {/* Quick Chips Suggestion Row */}
          {!promptValue && (
            <SuggestionChips
              suggestions={quickSuggestions}
              isLoading={isLoading}
              onSelectSuggestion={setPromptValue}
            />
          )}

          {/* Bottom Action Bar */}
          <div className="flex items-center justify-between gap-2 pt-3 mt-2 border-t border-zinc-800/40 min-w-0">
            <div className="flex items-center min-w-0 flex-1">
              <ModelSelectorChip size="sm" />
            </div>

            <GenerateButton
              isLoading={isLoading}
              disabled={
                isLoading ||
                !promptValue.trim() ||
                (status === "authenticated" && !hasModel)
              }
              onClick={onSendPrompt}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

