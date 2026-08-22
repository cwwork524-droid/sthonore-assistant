import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUp, RotateCcw, MapPin, Cake, Truck, CreditCard, Phone, Sparkles } from "lucide-react";
import { askStHonore, type ChatMessage } from "@/lib/chat";
import { Button } from "@/components/ui/button";
import { CakeMark } from "@/components/mark";
import { RichText } from "@/components/rich-text";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "sthonore-concierge-v1";

const GREETING: ChatMessage = {
  role: "assistant",
  content:
    "你好，我係聖安娜助手。我會根據官方網站 sthonore.com 嘅產品、分店、訂購同會員資料答你。價錢同優惠以官網確認為準。想問啲咩？",
};

type Topic = {
  label: string;
  prompt: string;
  icon: typeof Cake;
};

const TOPICS: Topic[] = [
  { label: "月餅優惠", prompt: "而家有咩中秋月餅優惠？金沙流心奶黃點賣？", icon: Sparkles },
  { label: "網上訂蛋糕", prompt: "點樣喺網上訂蛋糕？自取同送貨有咩分別？", icon: Cake },
  { label: "送貨收費", prompt: "送貨點收費？滿幾多先免運？邊啲地方唔送？", icon: Truck },
  { label: "分店位置", prompt: "沙田同旺角有邊間分店？營業時間同電話？", icon: MapPin },
  { label: "Cake Easy 會員", prompt: "Cake Easy 會員點登記？迎新同生日優惠係咩？", icon: CreditCard },
  { label: "聯絡客服", prompt: "點聯絡聖安娜客服？熱線、WhatsApp 同電郵係咩？", icon: Phone },
];

type Stored = { messages: ChatMessage[] };

function loadMessages(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [GREETING];
    const parsed = JSON.parse(raw) as Stored;
    if (!Array.isArray(parsed.messages) || parsed.messages.length === 0) return [GREETING];
    return parsed.messages.slice(0, 40);
  } catch {
    return [GREETING];
  }
}

export function ChatApp() {
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setMessages(loadMessages());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ messages }));
  }, [messages, hydrated]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, pending]);

  const canSend = useMemo(() => input.trim().length > 0 && !pending, [input, pending]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || pending) return;
    setError(null);
    setInput("");
    const next: ChatMessage[] = [...messages, { role: "user", content }];
    setMessages(next);
    setPending(true);
    try {
      const payload = next.filter((m) => m.content !== GREETING.content);
      const result = await askStHonore({ data: { messages: payload } });
      if (result.ok) {
        setMessages([...next, { role: "assistant", content: result.text }]);
      } else {
        const fallback = result.error.includes("not available")
          ? "而家暫時用唔到智能回覆。請直接去官網 www.sthonore.com，或 WhatsApp／致電 2991 6700。"
          : "回覆出咗問題，請稍後再試。你亦可以 WhatsApp／致電 2991 6700，或電郵 feedback@sthonore.com。";
        setMessages([...next, { role: "assistant", content: fallback }]);
        setError(result.error);
      }
    } catch {
      setMessages([
        ...next,
        {
          role: "assistant",
          content: "網絡似乎不穩。請稍後再試，或直接瀏覽 www.sthonore.com。",
        },
      ]);
    } finally {
      setPending(false);
      inputRef.current?.focus();
    }
  }

  function reset() {
    setMessages([GREETING]);
    setError(null);
    setInput("");
    inputRef.current?.focus();
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void send(input);
    }
  }

  return (
    <div className="flex min-h-dvh bg-bg text-ink">
      <aside className="hidden w-80 shrink-0 flex-col border-r border-line bg-surface lg:flex">
        <div className="px-6 pt-8 pb-5">
          <div className="flex items-center gap-3">
            <CakeMark className="size-10 text-primary" />
            <div>
              <p className="font-display text-lg font-semibold tracking-tight">聖安娜助手</p>
              <p className="text-xs text-muted">St. Honore Concierge</p>
            </div>
          </div>
          <p className="mt-5 text-sm leading-relaxed text-ink-soft">
            根據官方網站 sthonore.com 嘅產品、分店、訂購同會員資料即時解答。
          </p>
        </div>
        <div className="flex-1 space-y-2 px-4">
          <p className="px-2 text-xs font-medium tracking-widest text-muted uppercase">常見問題</p>
          {TOPICS.map((topic) => (
            <button
              key={topic.label}
              type="button"
              onClick={() => void send(topic.prompt)}
              disabled={pending}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-ink-soft transition-colors duration-150 hover:bg-surface-2 hover:text-ink disabled:opacity-50"
            >
              <topic.icon className="size-4 shrink-0 text-primary" strokeWidth={1.75} />
              {topic.label}
            </button>
          ))}
        </div>
        <div className="border-t border-line px-6 py-5 text-xs leading-relaxed text-muted">
          非官方客服助手。資料以
          <a
            href="https://www.sthonore.com/hk/"
            target="_blank"
            rel="noreferrer"
            className="mx-1 underline decoration-line-strong underline-offset-2 hover:text-ink"
          >
            sthonore.com
          </a>
          為準。
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-line bg-surface/90 px-4 py-3 backdrop-blur-sm lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <CakeMark className="size-9 text-primary lg:hidden" />
            <div className="min-w-0">
              <h1 className="font-display text-base font-semibold tracking-tight lg:text-lg">聖安娜助手</h1>
              <p className="truncate text-xs text-muted">產品 · 分店 · 訂購 · 會員</p>
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="開新對話"
            onClick={reset}
            className="text-ink-soft hover:text-ink"
          >
            <RotateCcw className="size-4" />
          </Button>
        </header>

        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-6 lg:px-6 lg:py-10">
            {messages.map((msg, i) => (
              <Bubble key={`${msg.role}-${i}`} message={msg} />
            ))}
            {pending ? <Typing /> : null}
            {messages.length === 1 && !pending ? (
              <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-3">
                {TOPICS.map((topic) => (
                  <button
                    key={topic.label}
                    type="button"
                    onClick={() => void send(topic.prompt)}
                    className="rounded-lg border border-line bg-surface px-3 py-3 text-left text-sm text-ink-soft shadow-soft transition-colors duration-150 hover:border-line-strong hover:text-ink"
                  >
                    <topic.icon className="mb-2 size-4 text-primary" strokeWidth={1.75} />
                    {topic.label}
                  </button>
                ))}
              </div>
            ) : null}
            <div ref={endRef} />
          </div>
        </div>

        <form
          className="border-t border-line bg-surface px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:px-8"
          onSubmit={(e) => {
            e.preventDefault();
            void send(input);
          }}
        >
          <div className="mx-auto flex w-full max-w-2xl items-end gap-2 rounded-xl border border-line bg-bg px-3 py-2 shadow-soft focus-within:border-line-strong">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value.slice(0, 500))}
              onKeyDown={onKeyDown}
              rows={1}
              placeholder="問產品、分店、送貨或會員…"
              className="max-h-32 min-h-11 flex-1 resize-none bg-transparent py-2.5 text-base leading-snug text-ink outline-none placeholder:text-muted"
            />
            <Button
              type="submit"
              size="icon"
              disabled={!canSend}
              aria-label="傳送"
              className="mb-0.5 size-11 shrink-0 rounded-md"
            >
              <ArrowUp className="size-5" />
            </Button>
          </div>
          {error ? (
            <p className="mx-auto mt-2 max-w-2xl px-1 text-xs text-muted">暫時未能連線智能回覆，已改為備用提示。</p>
          ) : (
            <p className="mx-auto mt-2 max-w-2xl px-1 text-center text-xs text-muted">
              非官方助手 · 資料快照自 sthonore.com · Enter 傳送
            </p>
          )}
        </form>
      </div>
    </div>
  );
}

function Bubble({ message }: { message: ChatMessage }) {
  const mine = message.role === "user";
  return (
    <div className={cn("flex", mine ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-xl break-words px-4 py-3",
          mine
            ? "rounded-xl rounded-br-sm bg-user text-user-fg"
            : "rounded-xl rounded-bl-sm border border-line bg-bot text-bot-fg shadow-soft",
        )}
      >
        {mine ? (
          <p className="text-sm leading-relaxed text-pretty whitespace-pre-wrap">{message.content}</p>
        ) : (
          <RichText text={message.content} />
        )}
      </div>
    </div>
  );
}

function Typing() {
  return (
    <div className="flex justify-start">
      <div className="flex items-center gap-1.5 rounded-xl rounded-bl-sm border border-line bg-bot px-4 py-3 shadow-soft">
        <span className="size-1.5 animate-pulse rounded-full bg-muted" />
        <span className="size-1.5 animate-pulse rounded-full bg-muted [animation-delay:120ms]" />
        <span className="size-1.5 animate-pulse rounded-full bg-muted [animation-delay:240ms]" />
        <span className="sr-only">正在回覆</span>
      </div>
    </div>
  );
}
