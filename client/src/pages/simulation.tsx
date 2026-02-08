import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { useTheme } from "@/components/theme-provider";
import { Link } from "wouter";
import { PlayFeed } from "@/components/play-feed";
import {
  ArrowLeft, Play as PlayIcon, Pause, SkipForward, RotateCcw,
  Trophy, Sun, Moon, Zap, Shield, Target, Clock, ChevronRight,
} from "lucide-react";

interface SimTeam {
  code: string;
  name: string;
  color: string;
}

interface SimPlay {
  id: number;
  quarter: number;
  time: string;
  teamCode: string;
  type: string;
  description: string;
  yardsGained: number;
  playerName: string;
  defender: string | null;
  tackledBy: string | null;
  isTouchdown: boolean;
  isKeyPlay: boolean;
  homeScore: number;
  awayScore: number;
}

interface SimData {
  homeTeam: SimTeam;
  awayTeam: SimTeam;
  finalScore: { home: number; away: number };
  plays: SimPlay[];
}

const FAMOUS_GAMES = [
  { label: "Super Bowl XLIX (2015)", value: "Super Bowl XLIX Patriots vs Seahawks February 2015" },
  { label: "Super Bowl LI (2017)", value: "Super Bowl LI Patriots vs Falcons February 2017" },
  { label: "Super Bowl XLII (2008)", value: "Super Bowl XLII Giants vs Patriots February 2008" },
  { label: "Super Bowl XLIII (2009)", value: "Super Bowl XLIII Steelers vs Cardinals February 2009" },
  { label: "Super Bowl LIV (2020)", value: "Super Bowl LIV Chiefs vs 49ers February 2020" },
  { label: "Super Bowl LVII (2023)", value: "Super Bowl LVII Chiefs vs Eagles February 2023" },
];

function TouchdownOverlay({ team }: { team: SimTeam }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none" data-testid="overlay-touchdown">
      <div className="absolute inset-0 bg-black/60 animate-fade-in" />
      <div className="relative flex flex-col items-center gap-3 animate-touchdown-pop">
        <div className="w-20 h-20 rounded-full flex items-center justify-center" style={{ backgroundColor: team.color, boxShadow: `0 0 60px ${team.color}, 0 0 120px ${team.color}40` }}>
          <Trophy className="w-10 h-10 text-white" />
        </div>
        <div className="text-center">
          <p className="text-4xl md:text-6xl font-bold font-serif text-white tracking-tight" style={{ textShadow: `0 0 30px ${team.color}` }}>
            TOUCHDOWN!
          </p>
          <p className="text-lg text-white/80 mt-1 font-medium">{team.name}</p>
        </div>
        <div className="flex gap-2 mt-2">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="w-3 h-3 rounded-full animate-bounce"
              style={{
                backgroundColor: team.color,
                animationDelay: `${i * 0.1}s`,
                opacity: 0.6 + (i * 0.06),
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function SimScoreboard({ homeTeam, awayTeam, homeScore, awayScore, quarter, time, isRunning }: {
  homeTeam: SimTeam; awayTeam: SimTeam; homeScore: number; awayScore: number;
  quarter: number; time: string; isRunning: boolean;
}) {
  return (
    <div data-testid="sim-scoreboard" className="w-full">
      <div className="flex items-center justify-between gap-3 py-3 px-4 rounded-md bg-card">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-10 h-10 rounded-md flex items-center justify-center flex-shrink-0" style={{ backgroundColor: awayTeam.color }}>
            <span className="text-white font-bold text-xs">{awayTeam.code}</span>
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-sm truncate">{awayTeam.name.split(" ").pop()}</p>
            <p className="text-xs text-muted-foreground">{awayTeam.name.split(" ").slice(0, -1).join(" ")}</p>
          </div>
        </div>
        <div className="flex items-center gap-4 flex-shrink-0">
          <span data-testid="text-away-score" className="text-3xl font-bold tabular-nums">{awayScore}</span>
          <div className="flex flex-col items-center gap-0.5">
            {isRunning && (
              <Badge variant="destructive" className="text-[10px] px-1.5 py-0">LIVE</Badge>
            )}
            <span className="text-xs text-muted-foreground font-medium">Q{quarter}</span>
            <span className="text-xs text-muted-foreground tabular-nums">{time}</span>
          </div>
          <span data-testid="text-home-score" className="text-3xl font-bold tabular-nums">{homeScore}</span>
        </div>
        <div className="flex items-center gap-3 flex-1 min-w-0 justify-end">
          <div className="min-w-0 text-right">
            <p className="font-semibold text-sm truncate">{homeTeam.name.split(" ").pop()}</p>
            <p className="text-xs text-muted-foreground">{homeTeam.name.split(" ").slice(0, -1).join(" ")}</p>
          </div>
          <div className="w-10 h-10 rounded-md flex items-center justify-center flex-shrink-0" style={{ backgroundColor: homeTeam.color }}>
            <span className="text-white font-bold text-xs">{homeTeam.code}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function SimPlayCard({ play, homeTeam, awayTeam, isNew }: { play: SimPlay; homeTeam: SimTeam; awayTeam: SimTeam; isNew: boolean }) {
  const team = play.teamCode === homeTeam.code ? homeTeam : awayTeam;
  const isTD = play.isTouchdown;

  return (
    <Card
      data-testid={`card-sim-play-${play.id}`}
      className={`p-3 transition-all duration-500 ${isNew ? "animate-slide-in ring-1 ring-primary/30" : ""} ${isTD ? "ring-2" : ""}`}
      style={isTD ? { borderColor: team.color } : undefined}
    >
      <div className="flex items-start gap-2">
        <div className="w-8 h-8 rounded-md flex items-center justify-center flex-shrink-0" style={{ backgroundColor: team.color }}>
          <span className="text-white text-xs font-bold">{play.teamCode}</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-muted-foreground tabular-nums">Q{play.quarter} {play.time}</span>
            <Badge variant={isTD ? "default" : "outline"} className={`text-[10px] px-1.5 py-0 ${isTD ? "bg-amber-500 text-white border-amber-500" : ""}`}>
              {play.type}
            </Badge>
            {play.isKeyPlay && !isTD && (
              <Zap className="w-3 h-3 text-amber-500 flex-shrink-0" />
            )}
          </div>

          <p className="text-sm mt-1 leading-relaxed">{play.description}</p>

          <div className="flex items-center gap-3 mt-1.5 flex-wrap">
            {play.yardsGained !== 0 && (
              <span className={`text-xs font-medium ${play.yardsGained > 0 ? "text-emerald-500" : "text-red-500"}`}>
                {play.yardsGained > 0 ? "+" : ""}{play.yardsGained} yards
              </span>
            )}
            {play.playerName && (
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Target className="w-3 h-3" />
                {play.playerName}
              </span>
            )}
            {play.tackledBy && (
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Shield className="w-3 h-3" />
                Tackled by {play.tackledBy}
              </span>
            )}
            {play.defender && !play.tackledBy && (
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Shield className="w-3 h-3" />
                {play.defender}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 mt-1.5">
            <span className="text-[10px] text-muted-foreground tabular-nums">
              Score: {awayTeam.code} {play.awayScore} - {homeTeam.code} {play.homeScore}
            </span>
          </div>
        </div>
      </div>
    </Card>
  );
}

export default function Simulation() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { theme, toggleTheme } = useTheme();

  const [gameInput, setGameInput] = useState("");
  const [simData, setSimData] = useState<SimData | null>(null);
  const [visibleCount, setVisibleCount] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [showTouchdown, setShowTouchdown] = useState<SimTeam | null>(null);
  const [speed, setSpeed] = useState(3000);
  const [explanations, setExplanations] = useState<Record<number, string | { text: string; citations?: string[]; hasLiveCommentary?: boolean; isError?: boolean }>>({});
  const [loadingExplanation, setLoadingExplanation] = useState<number | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const simulateMutation = useMutation({
    mutationFn: async (game: string) => {
      const res = await apiRequest("POST", "/api/simulate", { game });
      return res.json();
    },
    onSuccess: (data: SimData) => {
      setSimData(data);
      setVisibleCount(0);
      setIsRunning(false);
      toast({ title: "Simulation ready!", description: `${data.plays.length} plays generated` });
    },
    onError: () => {
      toast({ title: "Could not generate simulation", description: "Please try again or pick a different game", variant: "destructive" });
    },
  });

  const currentPlay = simData && visibleCount > 0 ? simData.plays[visibleCount - 1] : null;
  const homeScore = currentPlay?.homeScore ?? 0;
  const awayScore = currentPlay?.awayScore ?? 0;
  const currentQuarter = currentPlay?.quarter ?? 1;
  const currentTime = currentPlay?.time ?? "15:00";
  const isComplete = simData ? visibleCount >= simData.plays.length : false;

  const advancePlay = useCallback(() => {
    if (!simData) return;
    setVisibleCount(prev => {
      const next = prev + 1;
      if (next > simData.plays.length) {
        setIsRunning(false);
        return prev;
      }
      const play = simData.plays[next - 1];
      if (play?.isTouchdown) {
        const team = play.teamCode === simData.homeTeam.code ? simData.homeTeam : simData.awayTeam;
        setShowTouchdown(team);
        setTimeout(() => setShowTouchdown(null), 2500);
      }
      return next;
    });
  }, [simData]);

  useEffect(() => {
    if (isRunning && simData) {
      intervalRef.current = setInterval(advancePlay, speed);
      return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
    }
    if (intervalRef.current) clearInterval(intervalRef.current);
  }, [isRunning, simData, advancePlay, speed]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [visibleCount]);

  useEffect(() => {
    if (isComplete && isRunning) {
      setIsRunning(false);
    }
  }, [isComplete, isRunning]);

  const handleStart = () => {
    const text = gameInput.trim();
    if (!text) {
      toast({ title: "Please enter a game", variant: "destructive" });
      return;
    }
    simulateMutation.mutate(text);
  };

  const handlePickGame = (value: string) => {
    setGameInput(value);
    simulateMutation.mutate(value);
  };

  const handleExplainPlay = useCallback(async (play: any) => {
    if (explanations[play.id]) return;
    setLoadingExplanation(play.id);
    try {
      const res = await apiRequest("POST", "/api/explain", {
        play: {
          type: play.type,
          description: play.description,
          team: play.teamCode,
          yardsGained: play.yardsGained,
          quarter: play.quarter,
          time: play.time,
          playerName: play.playerName,
        },
        gameState: {
          seahawksScore: homeScore,
          patriotsScore: awayScore,
          quarter: currentQuarter,
          down: 1, // Simulated plays don't have down/dist yet
          yardsToGo: 10,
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
      console.error("Explainer error:", err);
      const errorMessage = err?.message || "The Gridiron Guide is having trouble right now. This usually happens when the AI service is busy processing requests. Please try again in a few seconds!";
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
  }, [explanations, homeScore, awayScore, currentQuarter, toast]);

  const handleReset = () => {
    setSimData(null);
    setVisibleCount(0);
    setIsRunning(false);
    setGameInput("");
  };

  const visiblePlays = simData ? simData.plays.slice(0, visibleCount) : [];

  return (
    <div className="min-h-screen flex flex-col">
      {showTouchdown && <TouchdownOverlay team={showTouchdown} />}

      <header className="sticky top-0 z-50 backdrop-blur-md bg-background/80 border-b">
        <div className="max-w-5xl mx-auto px-4 py-2 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <Link href="/">
              <Button data-testid="button-back-dashboard" size="icon" variant="ghost">
                <ArrowLeft className="w-4 h-4" />
              </Button>
            </Link>
            <Trophy className="w-5 h-5 text-amber-500" />
            <span className="font-bold text-sm">Simulation Mode</span>
          </div>
          <Button data-testid="button-theme-toggle-sim" size="icon" variant="ghost" onClick={toggleTheme}>
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </Button>
        </div>
      </header>

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-4">
        {!simData && !simulateMutation.isPending && (
          <div className="max-w-2xl mx-auto">
            <div className="text-center mb-8">
              <h1 className="text-2xl md:text-3xl font-bold font-serif">
                Replay a Classic Game
              </h1>
              <p className="text-muted-foreground mt-2 text-sm">
                Enter any past NFL game and watch it unfold play-by-play with detailed stats
              </p>
            </div>

            <Card className="p-6">
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Enter a game</label>
                  <div className="flex gap-2">
                    <Input
                      data-testid="input-game-name"
                      placeholder='e.g. "Super Bowl XLIX Patriots vs Seahawks"'
                      value={gameInput}
                      onChange={(e) => setGameInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleStart()}
                    />
                    <Button data-testid="button-simulate" onClick={handleStart}>
                      Simulate
                      <ChevronRight className="w-4 h-4 ml-1" />
                    </Button>
                  </div>
                </div>

                <div>
                  <p className="text-xs text-muted-foreground mb-2">Or pick a famous game:</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {FAMOUS_GAMES.map((game) => (
                      <Button
                        key={game.value}
                        data-testid={`button-preset-${game.label.replace(/\s+/g, "-").toLowerCase()}`}
                        variant="outline"
                        size="sm"
                        className="justify-start text-left"
                        onClick={() => handlePickGame(game.value)}
                      >
                        <Trophy className="w-3 h-3 mr-1.5 flex-shrink-0 text-amber-500" />
                        {game.label}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
            </Card>
          </div>
        )}

        {simulateMutation.isPending && (
          <div className="max-w-2xl mx-auto">
            <Card className="p-8">
              <div className="flex flex-col items-center gap-4">
                <div className="w-12 h-12 border-3 border-amber-500 border-t-transparent rounded-full animate-spin" />
                <div className="text-center">
                  <p className="font-semibold">Generating Simulation</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Building play-by-play with real player names, stats, and game details...
                  </p>
                </div>
                <div className="w-full max-w-sm space-y-2 mt-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-5/6" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              </div>
            </Card>
          </div>
        )}

        {simData && (
          <div className="space-y-4">
            <SimScoreboard
              homeTeam={simData.homeTeam}
              awayTeam={simData.awayTeam}
              homeScore={homeScore}
              awayScore={awayScore}
              quarter={currentQuarter}
              time={currentTime}
              isRunning={isRunning}
            />

            <div className="flex items-center gap-2 flex-wrap">
              {!isComplete && (
                <Button
                  data-testid="button-play-pause"
                  size="sm"
                  onClick={() => setIsRunning(!isRunning)}
                >
                  {isRunning ? <Pause className="w-4 h-4 mr-1" /> : <PlayIcon className="w-4 h-4 mr-1" />}
                  {isRunning ? "Pause" : visibleCount === 0 ? "Start" : "Resume"}
                </Button>
              )}
              {!isRunning && !isComplete && visibleCount < (simData?.plays.length ?? 0) && (
                <Button data-testid="button-next-play" size="sm" variant="outline" onClick={advancePlay}>
                  <SkipForward className="w-4 h-4 mr-1" />
                  Next Play
                </Button>
              )}
              <Button data-testid="button-reset-sim" size="sm" variant="outline" onClick={handleReset}>
                <RotateCcw className="w-4 h-4 mr-1" />
                New Game
              </Button>

              <div className="ml-auto flex items-center gap-2">
                <Clock className="w-3 h-3 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">Speed:</span>
                {[{ label: "1x", val: 4000 }, { label: "2x", val: 2000 }, { label: "3x", val: 1000 }].map(s => (
                  <Button
                    key={s.label}
                    size="sm"
                    variant={speed === s.val ? "default" : "outline"}
                    className="text-xs px-2 toggle-elevate"
                    data-testid={`button-speed-${s.label}`}
                    onClick={() => setSpeed(s.val)}
                  >
                    {s.label}
                  </Button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Badge variant="secondary" className="text-[10px]">
                {visibleCount} / {simData.plays.length} plays
              </Badge>
              {isComplete && (
                <Badge className="text-[10px] bg-amber-500 text-white border-amber-500">
                  FINAL
                </Badge>
              )}
            </div>

            <Card className="overflow-hidden">
              <div className="flex items-center justify-between gap-2 px-4 py-3 border-b flex-wrap">
                <h2 className="font-semibold text-sm">Play-by-Play</h2>
                {isComplete && (
                  <span className="text-xs font-medium">
                    Final: {simData.awayTeam.code} {simData.finalScore.away} - {simData.homeTeam.code} {simData.finalScore.home}
                  </span>
                )}
              </div>
              <div className="max-h-[600px] overflow-hidden">
                {visiblePlays.length === 0 ? (
                  <div className="text-center py-20 text-muted-foreground text-sm">
                    Press Start to begin the simulation...
                  </div>
                ) : (
                  <PlayFeed
                    plays={visiblePlays.map(p => ({
                      id: p.id,
                      quarter: p.quarter,
                      time: p.time,
                      team: p.teamCode as any,
                      type: p.type,
                      description: p.description,
                      yardsGained: p.yardsGained,
                      playerName: p.playerName,
                      isTouchdown: p.isTouchdown,
                      isKeyPlay: p.isKeyPlay,
                    })).reverse()}
                    onExplainPlay={handleExplainPlay}
                    explanations={explanations}
                    loadingExplanation={loadingExplanation}
                  />
                )}
              </div>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
