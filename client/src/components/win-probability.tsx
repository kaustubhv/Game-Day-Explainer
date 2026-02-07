import { Card } from "@/components/ui/card";
import { TrendingUp } from "lucide-react";

interface WinProbabilityProps {
  seahawksProb: number;
  patriotsProb: number;
}

export function WinProbability({ seahawksProb, patriotsProb }: WinProbabilityProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <TrendingUp className="w-4 h-4 text-muted-foreground" />
        <h3 className="font-semibold text-sm">Win Probability</h3>
      </div>

      <Card className="p-4" data-testid="card-win-probability">
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-seahawks-green" />
                <span className="font-medium">Seahawks</span>
              </div>
              <span className="font-bold tabular-nums">{seahawksProb.toFixed(1)}%</span>
            </div>
            <div className="h-4 rounded-md overflow-hidden bg-muted">
              <div
                className="h-full bg-seahawks-green transition-all duration-1000 ease-out rounded-md"
                style={{ width: `${seahawksProb}%` }}
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-patriots-red" />
                <span className="font-medium">Patriots</span>
              </div>
              <span className="font-bold tabular-nums">{patriotsProb.toFixed(1)}%</span>
            </div>
            <div className="h-4 rounded-md overflow-hidden bg-muted">
              <div
                className="h-full bg-patriots-red transition-all duration-1000 ease-out rounded-md"
                style={{ width: `${patriotsProb}%` }}
              />
            </div>
          </div>
        </div>

        <p className="text-xs text-muted-foreground mt-3 text-center">
          Based on historical data & current game state
        </p>
      </Card>
    </div>
  );
}
