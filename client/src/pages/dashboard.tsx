import { useState, useEffect, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Scoreboard } from "@/components/scoreboard";
import { PlayFeed } from "@/components/play-feed";
import { ChatPanel } from "@/components/chat-panel";
import { PollWidget } from "@/components/poll-widget";
import { WinProbability } from "@/components/win-probability";
import { PlayerCard } from "@/components/player-card";
import { Glossary } from "@/components/glossary";
import { RoomShare } from "@/components/room-share";
import { AiAssistant } from "@/components/ai-assistant";
import { INITIAL_GAME_STATE, INITIAL_PLAYS, PLAYERS, type Play, type GameState } from "@/lib/game-data";
import type { ChatMessage } from "@shared/schema";
import { LogOut, Trophy, Sun, Moon, PlayCircle } from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { Link } from "wouter";

export default function Dashboard() {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const { theme, toggleTheme } = useTheme();

  const [gameState, setGameState] = useState<GameState>(INITIAL_GAME_STATE);
  const [plays, setPlays] = useState<Play[]>(INITIAL_PLAYS);
  const [explanations, setExplanations] = useState<Record<number, string | { text: string; citations?: string[]; hasLiveCommentary?: boolean; isError?: boolean }>>({});
  const [loadingExplanation, setLoadingExplanation] = useState<number | null>(null);
  const [roomCode, setRoomCode] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("room") || "";
  });
  const [seahawksProb, setSeahawksProb] = useState(60.2);
  const [patriotsProb, setPatriotsProb] = useState(39.8);
  const [activeTab, setActiveTab] = useState("plays");

  const { data: pollsData = [] } = useQuery<any[]>({
    queryKey: ["/api/polls", roomCode],
    enabled: !!roomCode,
    refetchInterval: 10000,
  });

  const [localVotes, setLocalVotes] = useState<Record<number, string>>({});

  const polls = pollsData.map((p: any) => ({
    id: p.id,
    question: p.question,
    yesVotes: p.yesVotes || 0,
    noVotes: p.noVotes || 0,
    userVote: (localVotes[p.id] as "yes" | "no") || null,
    isActive: p.isActive,
  }));

  const { data: chatMessages = [] } = useQuery<ChatMessage[]>({
    queryKey: ["/api/chat", roomCode],
    enabled: !!roomCode,
    refetchInterval: 5000,
  });

  useEffect(() => {
    if (!roomCode) return;
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws?room=${roomCode}`);

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === "chat_message") {
          queryClient.invalidateQueries({ queryKey: ["/api/chat", roomCode] });
        } else if (msg.type === "poll_update") {
          queryClient.invalidateQueries({ queryKey: ["/api/polls", roomCode] });
        }
      } catch {}
    };

    const interval = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: "ping" }));
      }
    }, 30000);

    return () => {
      clearInterval(interval);
      ws.close();
    };
  }, [roomCode]);

  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      const res = await apiRequest("POST", "/api/chat", {
        roomCode,
        content,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/chat", roomCode] });
    },
    onError: () => {
      toast({ title: "Failed to send message", variant: "destructive" });
    },
  });

  const createRoomMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/rooms", {
        name: "Super Bowl LX Watch Party",
      });
      return res.json();
    },
    onSuccess: (data: any) => {
      setRoomCode(data.code);
      toast({ title: "Room created!", description: `Code: ${data.code}` });
    },
    onError: () => {
      toast({ title: "Failed to create room", variant: "destructive" });
    },
  });

  const handleExplainPlay = useCallback(async (play: Play) => {
    if (explanations[play.id]) return;
    setLoadingExplanation(play.id);
    try {
      const res = await apiRequest("POST", "/api/explain", {
        play: {
          type: play.type,
          description: play.description,
          team: play.team,
          yardsGained: play.yardsGained,
          quarter: play.quarter,
          time: play.time,
          playerName: play.playerName,
        },
        gameState: {
          seahawksScore: gameState.seahawksScore,
          patriotsScore: gameState.patriotsScore,
          quarter: gameState.quarter,
          down: gameState.down,
          yardsToGo: gameState.yardsToGo,
        },
      });
      const data = await res.json();
      if (!data.explanation) {
        throw new Error(data.message || "No explanation returned");
      }
      setExplanations((prev) => ({
        ...prev,
        [play.id]: {
          text: data.explanation,
          citations: data.citations || [],
          hasLiveCommentary: data.hasLiveCommentary || false,
        },
      }));
    } catch (err: any) {
      const errorMessage = err?.message || "The explainer couldn't generate a breakdown right now. This can happen when the AI service is busy. Please try again!";
      setExplanations((prev) => ({
        ...prev,
        [play.id]: {
          text: errorMessage,
          isError: true,
          citations: [],
        },
      }));
    } finally {
      setLoadingExplanation(null);
    }
  }, [explanations, gameState, toast]);

  const handleVote = useCallback(async (pollId: number, vote: "yes" | "no") => {
    try {
      await apiRequest("POST", "/api/polls/vote", { pollId, vote });
      setLocalVotes((prev) => ({ ...prev, [pollId]: vote }));
      queryClient.invalidateQueries({ queryKey: ["/api/polls", roomCode] });
    } catch {
      toast({ title: "Failed to vote", variant: "destructive" });
    }
  }, [toast, roomCode]);

  const handleJoinRoom = useCallback((code: string) => {
    setRoomCode(code);
    toast({ title: "Joined room!", description: `Room: ${code}` });
  }, [toast]);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-50 backdrop-blur-md bg-background/80 border-b">
        <div className="max-w-7xl mx-auto px-4 py-2 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-seahawks-green" />
            <span className="font-bold text-sm hidden sm:inline">SB LX Explainer</span>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/simulate">
              <Button data-testid="button-simulation-mode" size="sm" variant="outline">
                <PlayCircle className="w-4 h-4 mr-1" />
                <span className="hidden sm:inline">Simulate</span>
              </Button>
            </Link>
            <RoomShare
              roomCode={roomCode}
              onCreateRoom={() => createRoomMutation.mutate()}
              onJoinRoom={handleJoinRoom}
              isAuthenticated={true}
            />
            <Button
              data-testid="button-theme-toggle"
              size="icon"
              variant="ghost"
              onClick={toggleTheme}
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>
            {user && (
              <div className="flex items-center gap-2">
                <Avatar className="w-7 h-7">
                  <AvatarImage src={user.profileImageUrl || undefined} />
                  <AvatarFallback className="text-[10px]">
                    {(user.firstName || user.email || "U").substring(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <Button
                  data-testid="button-logout"
                  size="icon"
                  variant="ghost"
                  onClick={() => logout()}
                >
                  <LogOut className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-4">
        <div className="mb-4">
          <Scoreboard gameState={gameState} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <Card className="overflow-hidden">
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="w-full justify-start rounded-none border-b bg-transparent px-4 pt-2">
                  <TabsTrigger value="plays" data-testid="tab-plays" className="text-xs">
                    Play-by-Play
                  </TabsTrigger>
                  <TabsTrigger value="chat" data-testid="tab-chat" className="text-xs">
                    Hype Chat
                    {chatMessages.length > 0 && (
                      <Badge variant="secondary" className="ml-1.5 text-[9px] px-1">{chatMessages.length}</Badge>
                    )}
                  </TabsTrigger>
                  <TabsTrigger value="glossary" data-testid="tab-glossary" className="text-xs">
                    Terms
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="plays" className="m-0 min-h-[400px] max-h-[600px]">
                  <PlayFeed
                    plays={plays}
                    onExplainPlay={handleExplainPlay}
                    explanations={explanations}
                    loadingExplanation={loadingExplanation}
                  />
                </TabsContent>

                <TabsContent value="chat" className="m-0 min-h-[400px] max-h-[600px]">
                  <ChatPanel
                    messages={chatMessages}
                    onSendMessage={(msg) => sendMessageMutation.mutate(msg)}
                    isAuthenticated={true}
                    currentUserId={user?.id}
                  />
                </TabsContent>

                <TabsContent value="glossary" className="m-0 p-4 min-h-[400px] max-h-[600px] overflow-auto">
                  <Glossary />
                </TabsContent>
              </Tabs>
            </Card>
          </div>

          <div className="space-y-4">
            <WinProbability
              seahawksProb={seahawksProb}
              patriotsProb={patriotsProb}
            />

            <PollWidget
              polls={polls}
              onVote={handleVote}
              isAuthenticated={true}
            />

            <div className="space-y-3">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <span className="w-1 h-4 bg-seahawks-green rounded-full" />
                Key Players
              </h3>
              <div className="grid grid-cols-1 gap-2">
                {PLAYERS.map((player) => (
                  <PlayerCard key={player.id} player={player} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>

      <AiAssistant />
    </div>
  );
}
