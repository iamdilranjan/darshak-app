import "server-only";

// Minimal streaming client for Groq's OpenAI-compatible Chat Completions API.

export type ChatMessage =
  | { role: "system" | "user"; content: string }
  | { role: "assistant"; content: string | null; tool_calls?: ToolCall[] }
  | { role: "tool"; tool_call_id: string; content: string };

export type ToolCall = { id: string; type: "function"; function: { name: string; arguments: string } };

export type StreamEvent = { type: "text"; delta: string } | { type: "done"; content: string; toolCalls: ToolCall[] };

const ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";

export const DEFAULT_MODEL = "openai/gpt-oss-120b";

export async function* streamChat({
  apiKey,
  model,
  messages,
  tools,
  signal,
}: {
  apiKey: string;
  model: string;
  messages: ChatMessage[];
  tools: readonly object[];
  signal?: AbortSignal;
}): AsyncGenerator<StreamEvent> {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    signal,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      messages,
      // Groq rejects tool_choice without tools, so plain-text calls send neither.
      ...(tools.length ? { tools, tool_choice: "auto" } : {}),
      temperature: 0.2,
      max_completion_tokens: 1500,
      stream: true,
    }),
  });

  if (!res.ok || !res.body) {
    const detail = await res.text().catch(() => "");
    throw new Error(res.status === 401 ? "Groq API key is invalid." : res.status === 429 ? "AI is busy right now (rate limit). Try again in a minute." : `AI request failed (${res.status}). ${detail.slice(0, 200)}`);
  }

  let content = "";
  const calls: { id: string; name: string; args: string }[] = [];
  const decoder = new TextDecoder();
  let buffer = "";

  for await (const chunk of res.body as unknown as AsyncIterable<Uint8Array>) {
    buffer += decoder.decode(chunk, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const data = line.startsWith("data:") ? line.slice(5).trim() : "";
      if (!data || data === "[DONE]") continue;
      const delta = JSON.parse(data).choices?.[0]?.delta;
      if (!delta) continue;
      if (delta.content) {
        content += delta.content;
        yield { type: "text", delta: delta.content };
      }
      for (const tc of delta.tool_calls ?? []) {
        const slot = (calls[tc.index] ??= { id: "", name: "", args: "" });
        if (tc.id) slot.id = tc.id;
        if (tc.function?.name) slot.name += tc.function.name;
        if (tc.function?.arguments) slot.args += tc.function.arguments;
      }
    }
  }

  yield {
    type: "done",
    content,
    toolCalls: calls.filter(Boolean).map((c) => ({ id: c.id, type: "function", function: { name: c.name, arguments: c.args } })),
  };
}
