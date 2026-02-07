import type { GameState } from "@/lib/game-data";
import { Badge } from "@/components/ui/badge";

interface ScoreboardProps {
  gameState: GameState;
}

export function Scoreboard({ gameState }: ScoreboardProps) {
  return (
    <div data-testid="scoreboard" className="w-full">
      <div className="flex items-center justify-between gap-3 py-3 px-4 rounded-md bg-card">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-10 h-10 rounded-md bg-seahawks-navy flex items-center justify-center flex-shrink-0">
            <span className="text-seahawks-green font-bold text-sm">SEA</span>
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-sm truncate">Seahawks</p>
            <p className="text-xs text-muted-foreground">Seattle</p>
          </div>
        </div>

        <div className="flex items-center gap-4 flex-shrink-0">
          <span data-testid="text-seahawks-score" className="text-3xl font-bold tabular-nums">
            {gameState.seahawksScore}
          </span>
          <div className="flex flex-col items-center gap-0.5">
            {gameState.isLive && (
              <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
                LIVE
              </Badge>
            )}
            <span className="text-xs text-muted-foreground font-medium">
              Q{gameState.quarter}
            </span>
            <span className="text-xs text-muted-foreground tabular-nums">
              {gameState.timeRemaining}
            </span>
          </div>
          <span data-testid="text-patriots-score" className="text-3xl font-bold tabular-nums">
            {gameState.patriotsScore}
          </span>
        </div>

        <div className="flex items-center gap-3 flex-1 min-w-0 justify-end">
          <div className="min-w-0 text-right">
            <p className="font-semibold text-sm truncate">Patriots</p>
            <p className="text-xs text-muted-foreground">New England</p>
          </div>
          <div className="w-10 h-10 rounded-md bg-patriots-navy flex items-center justify-center flex-shrink-0">
            <span className="text-patriots-red font-bold text-sm">NE</span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center gap-3 mt-2 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className={`w-2 h-2 rounded-full ${gameState.possession === "SEA" ? "bg-seahawks-green" : "bg-patriots-red"}`} />
          {gameState.possession === "SEA" ? "SEA" : "NE"} Ball
        </span>
        <span className="text-border">|</span>
        <span>{gameState.down}{getOrdinal(gameState.down)} & {gameState.yardsToGo}</span>
        <span className="text-border">|</span>
        <span>{gameState.ballPosition}</span>
      </div>
    </div>
  );
}

function getOrdinal(n: number): string {
  const suffixes = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return suffixes[(v - 20) % 10] || suffixes[v] || suffixes[0];
}
