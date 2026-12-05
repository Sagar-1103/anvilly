import type Sandbox from "@e2b/code-interpreter";
import type { EventStream } from "../event-stream";

import type { ToolDefinition } from "../../providers/types";
import { sendPushNotification } from "../push-notifications";
import { getActiveSession, saveActiveSession } from "../redis";

export const qnaTool: ToolDefinition = {
    type: 'function',
    function: {
        name: "qna_tool",
        description: "Ask the user a highly focused design, theme, layout, or feature clarification question to align the app's style and direction with their preferences. Use this when design, aesthetic choices, or layout decisions are ambiguous.",
        parameters: {
            type: "object",
            properties: {
                question: {
                    type: "string",
                    description: "A single, clear clarification question focusing on design style, theme, feature selection, or visual choices. Keep it concise."
                },
                options: {
                    type: "array",
                    description: "Concise, distinct answer choices representing premium themes, layouts, or feature scopes (e.g. ['Dark Mode + Violet Accent', 'Clean White + Minimalist']). Keep choices under 4 options.",
                    items: { type: "string" }
                },
                recommended: {
                    type: "number",
                    description: "The zero-based index of the option that is recommended as the default premium choice based on modern web design best practices."
                }
            },
            required: ["question"]
        },
    },
};

export interface PendingQuestion {
    resolve: (answer: string) => void;
    timeoutId: ReturnType<typeof setTimeout>;
    pingIntervalId?: ReturnType<typeof setInterval>;
    fallbackResponse: string;
    userId?: string;
    projectId?: string;
}

export const pendingQuestions = new Map<string, PendingQuestion>();

export const cancelPendingQuestionsForProject = (
    userId: string,
    projectId: string
): void => {
    for (const [qId, pending] of pendingQuestions.entries()) {
        if (pending.userId === userId && pending.projectId === projectId) {
            pending.resolve(pending.fallbackResponse);
        }
    }
};

export const qnaToolHandler = async (
    sandbox: Sandbox,
    eventStream: EventStream,
    args: { question: string; options?: string[]; recommended?: number },
    context?: { userId?: string; projectId?: string; abortSignal?: AbortSignal }
): Promise<string | { error: string }> => {
    try {
        if (context?.abortSignal?.aborted) {
            return "Cancelled by user";
        }

        const questionId = crypto.randomUUID();
        const { question, options, recommended } = args;

        let fallbackResponse = "User specified no preference, proceed with best design judgment";
        if (options && typeof recommended === "number" && options[recommended]) {
            fallbackResponse = options[recommended];
        } else if (options && options.length > 0 && options[0]) {
            fallbackResponse = options[0];
        }

        eventStream.send("question", {
            questionId,
            question,
            options,
            recommended,
            answered: false,
        });

        if (context?.userId && context?.projectId) {
            const existingSession = await getActiveSession(context.userId, context.projectId);
            await saveActiveSession(context.userId, context.projectId, {
                ...(existingSession || {}),
                pendingQuestion: {
                    questionId,
                    question,
                    options: Array.isArray(options) ? options : [],
                    recommended,
                },
            });

            void sendPushNotification({
                userId: context.userId,
                category: "agentDone",
                title: "Input Needed",
                body: question.length > 110 ? `${question.slice(0, 107)}...` : question,
                data: { type: "agent_question", projectId: context.projectId },
                channelId: "agent",
            });
        }

        return new Promise<string>((resolve) => {
            const pingIntervalId = setInterval(() => {
                eventStream.sendPing();
            }, 5000);

            const timeoutId = setTimeout(() => {
                cleanupAndResolve(fallbackResponse);
            }, 5 * 60 * 1000);

            const cleanupAndResolve = (answer: string) => {
                clearInterval(pingIntervalId);
                clearTimeout(timeoutId);
                eventStream.req.off("close", onClose);
                context?.abortSignal?.removeEventListener("abort", onAbort);
                if (pendingQuestions.has(questionId)) {
                    pendingQuestions.delete(questionId);
                }
                if (context?.userId && context?.projectId) {
                    void getActiveSession(context.userId, context.projectId).then((session) => {
                        if (session && session.pendingQuestion?.questionId === questionId) {
                            return saveActiveSession(context.userId!, context.projectId!, {
                                ...session,
                                pendingQuestion: null,
                            });
                        }
                    });
                }
                resolve(answer);
            };

            const onClose = () => {
                clearInterval(pingIntervalId);
            };

            const onAbort = () => {
                cleanupAndResolve(fallbackResponse);
            };

            eventStream.req.once("close", onClose);
            if (context?.abortSignal) {
                if (context.abortSignal.aborted) {
                    cleanupAndResolve(fallbackResponse);
                    return;
                }
                context.abortSignal.addEventListener("abort", onAbort, { once: true });
            }

            pendingQuestions.set(questionId, {
                resolve: cleanupAndResolve,
                timeoutId,
                pingIntervalId,
                fallbackResponse,
                userId: context?.userId,
                projectId: context?.projectId,
            });
        });
    } catch (error) {
        console.error("Error in qnaToolHandler:", error);
        return { error: (error as Error).message };
    }
};