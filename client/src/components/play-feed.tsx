import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Zap, ChevronDown, ChevronUp, Star } from "lucide-react";
import type { Play } from "@/lib/game-data";

interface PlayFeedProps {
  plays: Play[];
  onExplainPlay: (play: Play) => void;
  explanations: Record<number, string>;
  loadingExplanation: number | null;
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
          {[...plays].reverse().map((play) => (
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
                      {explanations[play.id] ? "Explanation" : "Explain This"}
                      {expandedPlay === play.id ? (
                        <ChevronUp className="w-3 h-3 ml-1" />
                      ) : (
                        <ChevronDown className="w-3 h-3 ml-1" />
                      )}
                    </Button>
                  </div>

                  {expandedPlay === play.id && (
                    <div className="mt-3 p-3 rounded-md bg-muted text-sm leading-relaxed">
                      {loadingExplanation === play.id ? (
                        <div className="space-y-2">
                          <Skeleton className="h-4 w-full" />
                          <Skeleton className="h-4 w-3/4" />
                          <Skeleton className="h-4 w-5/6" />
                        </div>
                      ) : explanations[play.id] ? (
                        <p>{explanations[play.id]}</p>
                      ) : (
                        <p className="text-muted-foreground">Click "Explain This" to get an AI breakdown.</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
