import { secureStore } from './secure-store';

export interface SSEClientOptions {
  url: string;
  method?: 'POST' | 'GET';
  headers?: Record<string, string>;
  body?: any;
  onEvent: (event: string, data: any) => void;
  onError: (error: Error) => void;
  onDone: () => void;
}

export interface SSEClient {
  abort: () => void;
}

/**
 * React Native compatible Server-Sent Events client using XMLHttpRequest
 * with progressive response parsing.
 */
export async function createSSEClient(
  options: SSEClientOptions
): Promise<SSEClient> {
  const token = await secureStore.getToken();

  const xhr = new XMLHttpRequest();
  let aborted = false;
  let lastIndex = 0;
  let buffer = '';
  let currentEvent = 'message';

  xhr.open(options.method || 'POST', options.url, true);

  xhr.setRequestHeader('Content-Type', 'application/json');
  xhr.setRequestHeader('Accept', 'text/event-stream');
  xhr.setRequestHeader('Cache-Control', 'no-cache');

  if (token) {
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
  }

  if (options.headers) {
    Object.entries(options.headers).forEach(([k, v]) => {
      xhr.setRequestHeader(k, v);
    });
  }

  const processBuffer = () => {
    const rawChunk = xhr.responseText.slice(lastIndex);
    lastIndex = xhr.responseText.length;
    buffer += rawChunk;

    const lines = buffer.split('\n');
    // keep the uncompleted tail in the buffer
    buffer = lines.pop() || '';

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) {
        // empty line signifies end of an event block in SSE
        currentEvent = 'message';
        continue;
      }

      if (line.startsWith('event:')) {
        currentEvent = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        const rawData = line.slice(5).trim();
        let parsedData = rawData;
        try {
          parsedData = JSON.parse(rawData);
        } catch {
          parsedData = rawData;
        }
        options.onEvent(currentEvent, parsedData);
      }
    }
  };

  xhr.onprogress = () => {
    if (aborted) return;
    try {
      processBuffer();
    } catch (e: any) {
      console.warn('SSE chunk processing error:', e);
    }
  };

  xhr.onload = () => {
    if (aborted) return;
    try {
      processBuffer();
    } catch {}

    if (xhr.status >= 200 && xhr.status < 300) {
      options.onDone();
    } else {
      let errMsg = `SSE request failed with status ${xhr.status}`;
      try {
        const parsed = JSON.parse(xhr.responseText);
        if (parsed.message) errMsg = parsed.message;
      } catch {}
      const err = new Error(errMsg) as Error & { status?: number };
      err.status = xhr.status;
      options.onError(err);
    }
  };

  xhr.onerror = () => {
    if (aborted) return;
    const err = new Error('Network error during SSE streaming') as Error & { status?: number };
    err.status = 0;
    options.onError(err);
  };

  xhr.ontimeout = () => {
    if (aborted) return;
    const err = new Error('SSE connection timed out') as Error & { status?: number };
    err.status = 0;
    options.onError(err);
  };

  const payload =
    options.body !== undefined
      ? typeof options.body === 'string'
        ? options.body
        : JSON.stringify(options.body)
      : null;

  xhr.send(payload);

  return {
    abort: () => {
      aborted = true;
      xhr.abort();
    },
  };
}
