import { Platform } from 'react-native';
import { fetch } from 'expo/fetch';
import { secureStore } from './secure-store';

export interface SSEClientOptions {
  url: string;
  method?: 'POST' | 'GET';
  headers?: Record<string, string>;
  body?: any;
  signal?: AbortSignal;
  onEvent: (event: string, data: any) => void;
  onError: (error: Error & { status?: number }) => void;
  onDone: () => void;
  onAbort?: () => void;
}

export interface SSEClient {
  abort: () => void;
}

function parseSSEBlock(
  rawBlock: string,
  onEvent: (event: string, data: any) => void
): void {
  const normalized = rawBlock.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  if (!normalized.trim()) return;

  let eventName = 'message';
  const dataLines: string[] = [];

  for (const line of normalized.split('\n')) {
    if (!line || line.startsWith(':')) {
      continue;
    }
    if (line.startsWith('event:')) {
      eventName = line.slice(6).trim() || 'message';
    } else if (line.startsWith('data:')) {
      const value = line.startsWith('data: ') ? line.slice(6) : line.slice(5);
      dataLines.push(value);
    }
  }

  if (dataLines.length === 0) return;

  const rawData = dataLines.join('\n').trim();
  let parsedData: any = rawData;
  try {
    parsedData = JSON.parse(rawData);
  } catch {
    parsedData = rawData;
  }

  onEvent(eventName, parsedData);
}

/**
 * Streaming Server-Sent Events client backed by `expo/fetch` ReadableStream
 * on iOS, Android, and Web, with `Accept-Encoding: identity` on native to
 * prevent gzip buffering of incremental chunks.
 */
export async function createSSEClient(
  options: SSEClientOptions
): Promise<SSEClient> {
  const controller = new AbortController();
  let aborted = Boolean(options.signal?.aborted);
  let settled = false;

  const markAborted = () => {
    if (aborted) return;
    aborted = true;
    controller.abort();
  };

  if (options.signal) {
    if (options.signal.aborted) {
      controller.abort();
    } else {
      options.signal.addEventListener('abort', markAborted, { once: true });
    }
  }

  const client: SSEClient = {
    abort: () => {
      markAborted();
    },
  };

  const token = await secureStore.getToken();

  if (aborted || controller.signal.aborted) {
    if (!settled) {
      settled = true;
      options.onAbort?.();
    }
    return client;
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'text/event-stream',
    'Cache-Control': 'no-cache',
    ...(Platform.OS !== 'web' ? { 'Accept-Encoding': 'identity' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const payload =
    options.body !== undefined
      ? typeof options.body === 'string'
        ? options.body
        : JSON.stringify(options.body)
      : undefined;

  void (async () => {
    try {
      const response = await fetch(options.url, {
        method: options.method || 'POST',
        headers,
        body: payload,
        signal: controller.signal,
      });

      if (aborted || controller.signal.aborted) {
        if (!settled) {
          settled = true;
          options.onAbort?.();
        }
        return;
      }

      if (!response.ok) {
        let errMsg = `SSE request failed with status ${response.status}`;
        try {
          const text = await response.text();
          if (text) {
            try {
              const parsed = JSON.parse(text);
              if (parsed?.message) errMsg = parsed.message;
            } catch {
              errMsg = text;
            }
          }
        } catch {}
        const err = new Error(errMsg) as Error & { status?: number };
        err.status = response.status;
        if (!settled) {
          settled = true;
          options.onError(err);
        }
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) {
        // Fallback if a runtime omits ReadableStream body
        const fullText = await response.text();
        if (aborted || controller.signal.aborted) {
          if (!settled) {
            settled = true;
            options.onAbort?.();
          }
          return;
        }
        const normalized = fullText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
        for (const block of normalized.split('\n\n')) {
          parseSSEBlock(block, options.onEvent);
        }
        if (!settled) {
          settled = true;
          options.onDone();
        }
        return;
      }

      const decoder = new TextDecoder('utf-8');
      let buffer = '';
      const STREAM_IDLE_TIMEOUT_MS = 60_000;
      let timedOut = false;
      let idleTimer: ReturnType<typeof setTimeout> | null = null;

      const resetIdleTimer = () => {
        if (idleTimer) clearTimeout(idleTimer);
        idleTimer = setTimeout(() => {
          timedOut = true;
          controller.abort();
        }, STREAM_IDLE_TIMEOUT_MS);
      };

      resetIdleTimer();

      try {
        while (true) {
          const { done, value } = await reader.read();

          if (aborted || controller.signal.aborted) {
            try {
              await reader.cancel();
            } catch {}
            if (!settled) {
              settled = true;
              if (timedOut) {
                const err = new Error('Stream stalled waiting for server response') as Error & {
                  status?: number;
                };
                err.status = 0;
                options.onError(err);
              } else {
                options.onAbort?.();
              }
            }
            return;
          }

          if (value) {
            resetIdleTimer();
            buffer += decoder
              .decode(value, { stream: true })
              .replace(/\r\n/g, '\n')
              .replace(/\r/g, '\n');

            const blocks = buffer.split('\n\n');
            buffer = blocks.pop() ?? '';

            for (const block of blocks) {
              if (aborted || controller.signal.aborted) break;
              try {
                parseSSEBlock(block, options.onEvent);
              } catch (err) {
                console.warn('SSE event handler error:', err);
              }
            }
          }

          if (done) {
            buffer += decoder
              .decode()
              .replace(/\r\n/g, '\n')
              .replace(/\r/g, '\n');
            if (buffer.trim()) {
              try {
                parseSSEBlock(buffer, options.onEvent);
              } catch (err) {
                console.warn('SSE trailing event handler error:', err);
              }
            }
            break;
          }
        }
      } finally {
        if (idleTimer) clearTimeout(idleTimer);
      }

      if (!settled) {
        settled = true;
        if (aborted || controller.signal.aborted) {
          options.onAbort?.();
        } else {
          options.onDone();
        }
      }
    } catch (err: any) {
      if (settled) return;
      settled = true;

      if (
        aborted ||
        controller.signal.aborted ||
        err?.name === 'AbortError' ||
        String(err?.message || '').toLowerCase().includes('abort')
      ) {
        options.onAbort?.();
        return;
      }

      const streamErr = (
        err instanceof Error
          ? err
          : new Error(err?.message || 'Network error during SSE streaming')
      ) as Error & { status?: number };
      if (typeof streamErr.status !== 'number') {
        streamErr.status = 0;
      }
      options.onError(streamErr);
    } finally {
      options.signal?.removeEventListener('abort', markAborted);
    }
  })();

  return client;
}
