import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { User, X } from "lucide-react";
import type { PlayerInfo } from "@/lib/game-data";

interface PlayerCardProps {
  player: PlayerInfo;
  compact?: boolean;
}

export function PlayerCard({ player, compact }: PlayerCardProps) {
  const teamColors = player.team === "SEA"
    ? "border-seahawks-green/30"
    : "border-patriots-red/30";

  const teamBg = player.team === "SEA"
    ? "bg-seahawks-navy"
    : "bg-patriots-navy";

  const teamAccent = player.team === "SEA"
    ? "text-seahawks-green"
    : "text-patriots-red";

  if (compact) {
    return (
      <Dialog>
        <DialogTrigger asChild>
          <Button
            data-testid={`button-player-${player.id}`}
            variant="ghost"
            size="sm"
            className="gap-1.5"
          >
            <User className="w-3 h-3" />
            <span className="text-xs">{player.name}</span>
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-md">
          <PlayerCardContent player={player} />
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Card
          data-testid={`card-player-${player.id}`}
          className={`p-3 hover-elevate cursor-pointer ${teamColors}`}
        >
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-md ${teamBg} flex items-center justify-center flex-shrink-0`}>
              <span className={`font-bold text-sm ${teamAccent}`}>#{player.number}</span>
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-sm truncate">{player.name}</p>
              <p className="text-xs text-muted-foreground">{player.position} | {player.team === "SEA" ? "Seahawks" : "Patriots"}</p>
            </div>
          </div>
        </Card>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <PlayerCardContent player={player} />
      </DialogContent>
    </Dialog>
  );
}

function PlayerCardContent({ player }: { player: PlayerInfo }) {
  const teamBg = player.team === "SEA" ? "bg-seahawks-navy" : "bg-patriots-navy";
  const teamAccent = player.team === "SEA" ? "text-seahawks-green" : "text-patriots-red";
  const accentBg = player.team === "SEA" ? "bg-seahawks-green/10" : "bg-patriots-red/10";

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-md ${teamBg} flex items-center justify-center flex-shrink-0`}>
            <span className={`font-bold text-lg ${teamAccent}`}>#{player.number}</span>
          </div>
          <div>
            <p className="text-lg font-bold">{player.name}</p>
            <p className="text-sm text-muted-foreground font-normal">
              {player.position} | {player.team === "SEA" ? "Seattle Seahawks" : "New England Patriots"}
            </p>
          </div>
        </DialogTitle>
      </DialogHeader>

      <ScrollArea className="max-h-[60vh]">
        <div className="space-y-4 pr-2">
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1.5">Background</p>
            <div className="flex items-center gap-3 text-sm flex-wrap">
              <span>{player.college}</span>
              <span className="text-border">|</span>
              <span>{player.experience}</span>
            </div>
          </div>

          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1.5">Bio</p>
            <p className="text-sm leading-relaxed">{player.bio}</p>
          </div>

          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Signature Moves</p>
            <div className="flex flex-wrap gap-1.5">
              {player.signatureMoves.map((move) => (
                <Badge key={move} variant="secondary">{move}</Badge>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Season Stats</p>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(player.stats).map(([key, value]) => (
                <div key={key} className={`p-2 rounded-md ${accentBg}`}>
                  <p className="text-xs text-muted-foreground">{key}</p>
                  <p className={`text-sm font-bold ${teamAccent}`}>{value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </ScrollArea>
    </>
  );
}
