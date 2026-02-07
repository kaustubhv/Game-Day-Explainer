import { useState, useRef, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Send, Bot, User, Loader2, Sparkles, X } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

interface ChatEntry {
  role: "user" | "assistant";
  content: string;
}

const SUGGESTED_QUESTIONS = [
  "What is a touchdown?",
  "How does scoring work?",
  "Who are the Seahawks' best players?",
  "What is a first down?",
  "Why do they kick the ball sometimes?",
  "What does the quarterback do?",
];

export function AiAssistant() {
  const [messages, setMessages] = useState<ChatEntry[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;

    const userMessage: ChatEntry = { role: "user", content: text.trim() };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput("");
    setIsLoading(true);

    try {
      const res = await apiRequest("POST", "/api/ai-chat", {
        message: text.trim(),
        history: updatedMessages.slice(-18),
      });
      const data = await res.json();
      setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Sorry, I had trouble answering that. Try again in a moment!" },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  if (!isOpen) {
    return (
      <Button
        data-testid="button-open-ai-chat"
        onClick={() => setIsOpen(true)}
        className="fixed bottom-4 right-4 z-50 rounded-full shadow-lg gap-2"
        size="lg"
      >
        <Sparkles className="w-4 h-4" />
        Ask AI
      </Button>
    );
  }

  return (
    <Card
      data-testid="panel-ai-assistant"
      className="fixed bottom-4 right-4 z-50 w-[360px] max-w-[calc(100vw-2rem)] shadow-xl flex flex-col"
      style={{ maxHeight: "min(520px, calc(100vh - 2rem))" }}
    >
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b flex-wrap">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-seahawks-green/15 flex items-center justify-center">
            <Bot className="w-4 h-4 text-seahawks-green" />
          </div>
          <div>
            <p className="font-semibold text-sm leading-tight">Gridiron Guide</p>
            <p className="text-[10px] text-muted-foreground leading-tight">AI Football Expert</p>
          </div>
        </div>
        <Button
          data-testid="button-close-ai-chat"
          size="icon"
          variant="ghost"
          onClick={() => setIsOpen(false)}
        >
          <X className="w-4 h-4" />
        </Button>
      </div>

      <ScrollArea className="flex-1 min-h-0" ref={scrollRef}>
        <div className="p-3 space-y-3">
          {messages.length === 0 && (
            <div className="space-y-3 py-2">
              <div className="flex gap-2">
                <Avatar className="w-7 h-7 flex-shrink-0">
                  <AvatarFallback className="bg-seahawks-green/15 text-seahawks-green text-[10px]">
                    <Bot className="w-3.5 h-3.5" />
                  </AvatarFallback>
                </Avatar>
                <div className="bg-muted px-3 py-2 rounded-md text-sm max-w-[85%]">
                  Hey there! I'm your Gridiron Guide. Ask me anything about the game, football rules, or the teams playing today. No question is too basic!
                </div>
              </div>

              <div className="pl-9 space-y-1.5">
                <p className="text-xs text-muted-foreground">Try asking:</p>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_QUESTIONS.map((q) => (
                    <Badge
                      key={q}
                      variant="outline"
                      className="cursor-pointer text-[10px] px-2 py-0.5"
                      data-testid={`badge-suggestion-${q.slice(0, 10).replace(/\s/g, "-")}`}
                      onClick={() => sendMessage(q)}
                    >
                      {q}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          )}

          {messages.map((msg, i) => (
            <div
              key={i}
              data-testid={`ai-message-${msg.role}-${i}`}
              className={`flex gap-2 ${msg.role === "user" ? "flex-row-reverse" : ""}`}
            >
              <Avatar className="w-7 h-7 flex-shrink-0">
                <AvatarFallback className={
                  msg.role === "assistant"
                    ? "bg-seahawks-green/15 text-seahawks-green text-[10px]"
                    : "bg-primary/10 text-primary text-[10px]"
                }>
                  {msg.role === "assistant" ? <Bot className="w-3.5 h-3.5" /> : <User className="w-3.5 h-3.5" />}
                </AvatarFallback>
              </Avatar>
              <div
                className={`px-3 py-2 rounded-md text-sm max-w-[85%] whitespace-pre-wrap ${
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted"
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex gap-2">
              <Avatar className="w-7 h-7 flex-shrink-0">
                <AvatarFallback className="bg-seahawks-green/15 text-seahawks-green text-[10px]">
                  <Bot className="w-3.5 h-3.5" />
                </AvatarFallback>
              </Avatar>
              <div className="bg-muted px-3 py-2 rounded-md text-sm flex items-center gap-1.5">
                <Loader2 className="w-3 h-3 animate-spin" />
                <span className="text-muted-foreground">Thinking...</span>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="p-3 border-t">
        <div className="flex items-center gap-2">
          <Input
            data-testid="input-ai-chat"
            placeholder="Ask about football..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
            className="flex-1"
          />
          <Button
            data-testid="button-send-ai-chat"
            size="icon"
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || isLoading}
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
}
