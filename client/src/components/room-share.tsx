import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Share2, Copy, Check, Users, Link as LinkIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface RoomShareProps {
  roomCode: string;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
  isAuthenticated: boolean;
}

export function RoomShare({ roomCode, onCreateRoom, onJoinRoom, isAuthenticated }: RoomShareProps) {
  const [joinCode, setJoinCode] = useState("");
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const shareUrl = roomCode ? `${window.location.origin}/room/${roomCode}` : "";

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    toast({ title: "Link copied!", description: "Share it with your friends" });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleJoin = () => {
    if (joinCode.trim()) {
      onJoinRoom(joinCode.trim().toUpperCase());
      setJoinCode("");
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button data-testid="button-share-room" variant="outline" size="sm">
          <Share2 className="w-3.5 h-3.5 mr-1.5" />
          {roomCode ? "Share Room" : "Watch Party"}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            Watch Party
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {!isAuthenticated ? (
            <div className="text-center py-4">
              <p className="text-sm text-muted-foreground mb-3">Log in to create or join a watch party</p>
              <Button onClick={() => window.location.href = "/api/login"} data-testid="button-login-party">
                Log In
              </Button>
            </div>
          ) : (
            <>
              {roomCode ? (
                <Card className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <LinkIcon className="w-4 h-4 text-muted-foreground" />
                    <p className="text-sm font-medium">Your Room Link</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      data-testid="input-room-link"
                      value={shareUrl}
                      readOnly
                      className="text-xs"
                    />
                    <Button
                      data-testid="button-copy-link"
                      size="icon"
                      variant="outline"
                      onClick={handleCopy}
                    >
                      {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Room Code: <Badge variant="secondary" className="text-[10px]">{roomCode}</Badge>
                  </p>
                </Card>
              ) : (
                <Button
                  data-testid="button-create-room"
                  className="w-full"
                  onClick={onCreateRoom}
                >
                  <Users className="w-4 h-4 mr-2" />
                  Create Watch Party
                </Button>
              )}

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">or join one</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Input
                  data-testid="input-join-code"
                  placeholder="Enter room code"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  maxLength={8}
                  className="uppercase"
                />
                <Button
                  data-testid="button-join-room"
                  variant="outline"
                  onClick={handleJoin}
                  disabled={!joinCode.trim()}
                >
                  Join
                </Button>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
