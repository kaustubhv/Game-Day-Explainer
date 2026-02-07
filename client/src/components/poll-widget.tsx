import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ThumbsUp, ThumbsDown, BarChart3 } from "lucide-react";

interface PollData {
  id: number;
  question: string;
  yesVotes: number;
  noVotes: number;
  userVote?: "yes" | "no" | null;
  isActive: boolean;
}

interface PollWidgetProps {
  polls: PollData[];
  onVote: (pollId: number, vote: "yes" | "no") => void;
  isAuthenticated: boolean;
}

export function PollWidget({ polls, onVote, isAuthenticated }: PollWidgetProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <BarChart3 className="w-4 h-4 text-muted-foreground" />
        <h3 className="font-semibold text-sm">Live Polls</h3>
      </div>

      {polls.length === 0 && (
        <div className="text-center py-4 text-muted-foreground text-sm">
          No active polls right now
        </div>
      )}

      {polls.map((poll) => {
        const total = poll.yesVotes + poll.noVotes;
        const yesPercent = total > 0 ? Math.round((poll.yesVotes / total) * 100) : 50;
        const noPercent = total > 0 ? 100 - yesPercent : 50;

        return (
          <Card key={poll.id} data-testid={`card-poll-${poll.id}`} className="p-4">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <p className="text-sm font-medium">{poll.question}</p>
              {poll.isActive && (
                <Badge variant="outline" className="text-[10px] flex-shrink-0">Active</Badge>
              )}
            </div>

            <div className="mt-3 space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Yes ({yesPercent}%)</span>
                <span>No ({noPercent}%)</span>
              </div>
              <div className="flex h-3 rounded-md overflow-hidden bg-muted">
                <div
                  className="bg-seahawks-green transition-all duration-500"
                  style={{ width: `${yesPercent}%` }}
                />
                <div
                  className="bg-patriots-red transition-all duration-500"
                  style={{ width: `${noPercent}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground text-center">{total} votes</p>
            </div>

            {poll.isActive && isAuthenticated && !poll.userVote && (
              <div className="flex items-center gap-2 mt-3">
                <Button
                  data-testid={`button-vote-yes-${poll.id}`}
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => onVote(poll.id, "yes")}
                >
                  <ThumbsUp className="w-3 h-3 mr-1" /> Yes
                </Button>
                <Button
                  data-testid={`button-vote-no-${poll.id}`}
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => onVote(poll.id, "no")}
                >
                  <ThumbsDown className="w-3 h-3 mr-1" /> No
                </Button>
              </div>
            )}

            {poll.userVote && (
              <p className="text-xs text-muted-foreground mt-2 text-center">
                You voted: {poll.userVote === "yes" ? "Yes" : "No"}
              </p>
            )}
          </Card>
        );
      })}
    </div>
  );
}
