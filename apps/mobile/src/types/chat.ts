export type MessageRole = 'USER' | 'AI';
export type MessageType = 'TEXT' | 'TOOL_CALL';

export type ToolCallStatus = 'running' | 'complete' | 'failed';

export interface ToolCallEvent {
  callId?: string;
  name: string;
  arguments?: Record<string, any>;
  status: ToolCallStatus;
  result?: any;
}

export interface QnAQuestion {
  questionId: string;
  question: string;
  options: string[];
  recommended?: number;
  answered?: boolean;
  selectedAnswer?: string;
  expired?: boolean;
}

export interface ChatMessage {
  id: string;
  role: MessageRole;
  type: MessageType;
  content: string;
  name?: string;
  arguments?: Record<string, any>;
  callId?: string;
  result?: any;
  status?: ToolCallStatus;
  reasoning_content?: string;
  createdAt?: string;
  questionData?: QnAQuestion;
  answered?: boolean;
  selectedAnswer?: string;
  expired?: boolean;
}

export type SSEEventName =
  | 'text'
  | 'tool_call'
  | 'tool_call_end'
  | 'question'
  | 'restart_project'
  | 'error'
  | 'done';

export interface SSEErrorPayload {
  errorType?: string;
  provider?: string;
  title?: string;
  toastMessage?: string;
  rawMessage?: string;
  markdownMessage?: string;
  suggestedAction?: string;
}
