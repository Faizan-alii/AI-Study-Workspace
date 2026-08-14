/**
 * Parses a `text/event-stream` response body from a POST request (native
 * EventSource only supports GET, so for the chat endpoint - which needs a
 * JSON body - we read the ReadableStream ourselves and parse SSE frames by
 * hand). Frames look like:
 *
 *   event: token
 *   data: {"text":"Hello"}
 *
 *   event: sources
 *   data: [...]
 *
 * Blank line terminates a frame.
 */
export interface SseFrame {
  event: string;
  data: unknown;
}

export async function* streamSse(response: Response): AsyncGenerator<SseFrame> {
  if (!response.body) return;
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let boundary: number;
    while ((boundary = buffer.indexOf('\n\n')) !== -1) {
      const rawFrame = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);

      let event = 'message';
      let dataLine = '';
      for (const line of rawFrame.split('\n')) {
        if (line.startsWith('event:')) event = line.slice(6).trim();
        else if (line.startsWith('data:')) dataLine += line.slice(5).trim();
      }
      if (!dataLine) continue;
      try {
        yield { event, data: JSON.parse(dataLine) };
      } catch {
        yield { event, data: dataLine };
      }
    }
  }
}

export async function* streamChatAnswer(
  apiBase: string,
  documentId: string,
  message: string,
): AsyncGenerator<SseFrame> {
  const res = await fetch(`${apiBase}/documents/${documentId}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message }),
  });
  if (!res.ok) {
    throw new Error("We couldn't reach the AI assistant. Please try again.");
  }
  yield* streamSse(res);
}
