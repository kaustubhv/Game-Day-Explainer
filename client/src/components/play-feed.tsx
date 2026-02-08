import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Zap, ChevronDown, ChevronUp, Star, Globe, AlertCircle } from "lucide-react";
import type { Play } from "@/lib/game-data";

interface ExplanationData {
  text: string;
  citations?: string[];
  hasLiveCommentary?: boolean;
  isError?: boolean;
}

interface PlayFeedProps {
  plays: Play[];
  onExplainPlay: (play: Play) => void;
  explanations: Record<number, string | ExplanationData>;
  loadingExplanation: number | null;
}

function getExplanationData(value: string | ExplanationData | undefined): ExplanationData | null {
  if (!value) return null;
  if (typeof value === "string") return { text: value };
  return value;
}

function CitationsList({ citations }: { citations: string[] }) {
  if (citations.length === 0) return null;

  const getSourceLabel = (url: string): string => {
    try {
      const host = new URL(url).hostname.replace("www.", "");
      if (host.includes("twitter.com") || host.includes("x.com")) return "X.com";
      if (host.includes("reddit.com")) return "Reddit";
      if (host.includes("espn.com")) return "ESPN";
      if (host.includes("nfl.com")) return "NFL.com";
      if (host.includes("theathletic.com")) return "The Athletic";
      if (host.includes("cbssports.com")) return "CBS Sports";
      if (host.includes("foxsports.com")) return "Fox Sports";
      if (host.includes("yahoo.com")) return "Yahoo Sports";
      if (host.includes("bleacherreport.com")) return "Bleacher Report";
      return host.split(".")[0].charAt(0).toUpperCase() + host.split(".")[0].slice(1);
    } catch {
      return "Source";
    }
  };

  return (
    <div className="mt-2 pt-2 border-t border-border/50">
      <div className="flex items-center gap-1.5 mb-1.5">
        <Globe className="w-3 h-3 text-muted-foreground" />
        <span className="text-[10px] text-muted-foreground font-medium">Live Sources</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {citations.slice(0, 5).map((url, i) => (
          <a
            key={i}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            data-testid={`link-citation-${i}`}
            className="inline-block"
          >
            <Badge variant="outline" className="text-[9px] px-1.5 py-0 cursor-pointer">
              {getSourceLabel(url)}
            </Badge>
          </a>
        ))}
      </div>
    </div>
  );
}

export function PlayFeed({ plays, onExplainPlay, explanations, loadingExplanation }: PlayFeedProps) {
  const [expandedPlay, setExpandedPlay] = useState<number | null>(null);

  const togglePlay = (id: number) => {
    setExpandedPlay(expandedPlay === id ? null : id);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b flex-wrap">
        <h2 className="font-semibold text-sm">Play-by-Play</h2>
        <Badge variant="secondary" className="text-[10px]">{plays.length} plays</Badge>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-3 space-y-2">
          {plays.length === 0 && (
            <div className="text-center py-8 text-muted-foreground text-sm">
              Waiting for the game to start...
            </div>
          )}
          {[...plays].reverse().map((play) => {
            const explanationData = getExplanationData(explanations[play.id]);

            return (
              <Card
                key={play.id}
                data-testid={`card-play-${play.id}`}
                className={`p-3 transition-all duration-200 ${play.isKeyPlay ? "border-l-2 border-l-seahawks-green" : ""}`}
              >
                <div className="flex items-start gap-2">
                  <div className={`w-8 h-8 rounded-md flex items-center justify-center flex-shrink-0 text-xs font-bold ${
                    play.team === "SEA"
                      ? "bg-seahawks-navy text-seahawks-green"
                      : "bg-patriots-navy text-white"
                  }`}>
                    {play.team}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs text-muted-foreground tabular-nums">Q{play.quarter} {play.time}</span>
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0">{play.type}</Badge>
                      {play.isKeyPlay && (
                        <Star className="w-3 h-3 text-seahawks-green flex-shrink-0" />
                      )}
                    </div>
                    <p className="text-sm mt-1 leading-relaxed">{play.description}</p>

                    {play.yardsGained !== 0 && (
                      <span className={`text-xs font-medium mt-1 inline-block ${play.yardsGained > 0 ? "text-seahawks-green" : "text-patriots-red"}`}>
                        {play.yardsGained > 0 ? "+" : ""}{play.yardsGained} yards
                      </span>
                    )}

                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                      <Button
                        data-testid={`button-explain-${play.id}`}
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          if (!explanations[play.id]) {
                            onExplainPlay(play);
                          }
                          togglePlay(play.id);
                        }}
                        disabled={loadingExplanation === play.id}
                      >
                        <Zap className="w-3 h-3 mr-1" />
                        {explanationData ? "Explanation" : "Explain This"}
                        {expandedPlay === play.id ? (
                          <ChevronUp className="w-3 h-3 ml-1" />
                        ) : (
                          <ChevronDown className="w-3 h-3 ml-1" />
                        )}
                      </Button>
                      {explanationData?.hasLiveCommentary && (
                        <Badge variant="secondary" className="text-[9px] px-1.5 py-0">
                          <Globe className="w-2.5 h-2.5 mr-0.5" />
                          Live
                        </Badge>
                      )}
                    </div>

                    {expandedPlay === play.id && (
                      <div className="mt-3 p-3 rounded-md bg-muted text-sm leading-relaxed">
                        {loadingExplanation === play.id ? (
                          <div className="space-y-2">
                            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                              <Globe className="w-3 h-3 animate-pulse" />
                              Searching news, X.com & Reddit for live commentary...
                            </div>
                            <Skeleton className="h-4 w-full" />
                            <Skeleton className="h-4 w-3/4" />
                            <Skeleton className="h-4 w-5/6" />
                          </div>
                        ) : explanationData ? (
                          <div>
                            {explanationData.isError && (
                              <div className="flex items-start gap-2 mb-2 p-2 rounded-md bg-destructive/10 text-destructive text-xs">
                                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                                <span>{explanationData.text}</span>
                              </div>
                            )}
                            {!explanationData.isError && <p>{explanationData.text}</p>}
                            {explanationData.citations && explanationData.citations.length > 0 && (
                              <CitationsList citations={explanationData.citations} />
                            )}
                          </div>
                        ) : (
                          <p className="text-muted-foreground">Click "Explain This" to get an AI breakdown with live commentary.</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}
