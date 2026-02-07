import { useState, useRef, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Send } from "lucide-react";
import type { ChatMessage } from "@shared/schema";

interface ChatPanelProps {
  messages: ChatMessage[];
  onSendMessage: (content: string) => void;
  isAuthenticated: boolean;
  currentUserId?: string;
}

export function ChatPanel({ messages, onSendMessage, isAuthenticated, currentUserId }: ChatPanelProps) {
  const [message, setMessage] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = () => {
    if (!message.trim()) return;
    onSendMessage(message.trim());
    setMessage("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b flex-wrap">
        <h2 className="font-semibold text-sm">Hype Chat</h2>
        <span className="text-xs text-muted-foreground">{messages.length} messages</span>
      </div>

      <ScrollArea className="flex-1" ref={scrollRef}>
        <div className="p-3 space-y-3">
          {messages.length === 0 && (
            <div className="text-center py-8 text-muted-foreground text-sm">
              {isAuthenticated
                ? "Be the first to drop a message!"
                : "Log in to join the conversation"
              }
            </div>
          )}
          {messages.map((msg) => (
            <div
              key={msg.id}
              data-testid={`chat-message-${msg.id}`}
              className={`flex gap-2 ${msg.userId === currentUserId ? "flex-row-reverse" : ""}`}
            >
              <Avatar className="w-7 h-7 flex-shrink-0">
                <AvatarImage src={msg.userImage || undefined} />
                <AvatarFallback className="text-[10px]">
                  {msg.userName.substring(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className={`max-w-[80%] ${msg.userId === currentUserId ? "text-right" : ""}`}>
                <p className="text-xs text-muted-foreground mb-0.5">{msg.userName}</p>
                <div className={`px-3 py-2 rounded-md text-sm ${
                  msg.userId === currentUserId
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted"
                }`}>
                  {msg.content}
                </div>
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>

      {isAuthenticated ? (
        <div className="p-3 border-t">
          <div className="flex items-center gap-2">
            <Input
              data-testid="input-chat-message"
              placeholder="Type a message..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              className="flex-1"
            />
            <Button
              data-testid="button-send-message"
              size="icon"
              onClick={handleSend}
              disabled={!message.trim()}
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      ) : (
        <div className="p-3 border-t">
          <Button
            data-testid="button-login-to-chat"
            variant="outline"
            className="w-full"
            onClick={() => window.location.href = "/api/login"}
          >
            Log in to chat
          </Button>
        </div>
      )}
    </div>
  );
}
