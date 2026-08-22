import { createServerFn } from "@tanstack/react-start";

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

type ChatResult =
  | { ok: true; text: string }
  | { ok: false; error: string };

function asMessages(input: unknown): ChatMessage[] {
  if (!input || typeof input !== "object") throw new Error("invalid");
  const messages = (input as { messages?: unknown }).messages;
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > 16) {
    throw new Error("messages");
  }
  return messages.map((m) => {
    if (!m || typeof m !== "object") throw new Error("message");
    const role = (m as ChatMessage).role;
    const content = (m as ChatMessage).content;
    if (role !== "user" && role !== "assistant") throw new Error("role");
    if (typeof content !== "string" || content.length === 0 || content.length > 4000) {
      throw new Error("content");
    }
    return { role, content: content.trim() };
  });
}

export const askStHonore = createServerFn({ method: "POST" })
  .validator((input: unknown) => ({ messages: asMessages(input) }))
  .handler(async ({ data }): Promise<ChatResult> => {
    const apiKey = process.env.XAI_API_KEY;
    if (!apiKey) {
      return { ok: false, error: "AI is not available in this environment" };
    }

    const { retrieveContext, SYSTEM_PROMPT } = await import("@/lib/knowledge");

    const lastUser = [...data.messages].reverse().find((m) => m.role === "user");
    const context = retrieveContext(lastUser?.content ?? "");

    const history = data.messages.slice(-8).map((m) => ({
      role: m.role,
      content: m.content.slice(0, 2000),
    }));

    const res = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "grok-4.5",
        temperature: 0.3,
        max_tokens: 700,
        messages: [
          { role: "system", content: `${SYSTEM_PROMPT}\n\n官網資料：\n${context}` },
          ...history,
        ],
      }),
    });

    if (!res.ok) {
      return { ok: false, error: `xAI API error ${res.status}` };
    }

    const body = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = body.choices?.[0]?.message?.content?.trim() ?? "";
    if (!text) return { ok: false, error: "empty" };
    return { ok: true, text };
  });
