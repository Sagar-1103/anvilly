"use client";

import { useState } from "react";
import { Sidebar } from "@/components/ui/sidebar";
import { ChatMessage, Project } from "@/lib/types";
import { useCredentials } from "@/contexts/credential-context";
import ChatSidebarHeader from "./chat/ChatSidebarHeader";
import ChatMessageList from "./chat/ChatMessageList";
import ChatPromptInput from "./chat/ChatPromptInput";

interface ChatSidebarProps {
  project: Project;
  messages: ChatMessage[];
  busy: boolean;
  liveThought?: string;
  sendPrompt: (userPrompt: string, alreadyAddedInState?: boolean, credentialId?: string, model?: string) => Promise<void>;
  onAnswerSubmit?: (questionId: string, answer: string) => Promise<void>;
  mobileVisible?: boolean;
}

export default function ChatSidebar({
  project,
  messages,
  busy,
  liveThought,
  sendPrompt,
  onAnswerSubmit,
  mobileVisible = true,
}: ChatSidebarProps) {
  const [prompt, setPrompt] = useState("");
  const { activeCredential, activeModel } = useCredentials();

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const txt = prompt.trim();
    if (!txt || busy) return;
    setPrompt("");
    await sendPrompt(txt, false, activeCredential?.id, activeModel);
  };

  return (
    <Sidebar
      collapsible="offcanvas"
      mobileMode="inline"
      mobileVisible={mobileVisible}
      className="md:border-r border-[#27272b] bg-[#18181b] overflow-hidden"
    >
      {/* 1. Sidebar Header */}
      <ChatSidebarHeader title={project.title} busy={busy} />

      {/* 2. Message Feed */}
      <ChatMessageList
        messages={messages}
        busy={busy}
        liveThought={liveThought}
        onAnswerSubmit={onAnswerSubmit}
      />

      {/* 3. Prompt Input Footer */}
      <ChatPromptInput
        prompt={prompt}
        setPrompt={setPrompt}
        onSubmit={handleSend}
        busy={busy}
      />
    </Sidebar>
  );
}