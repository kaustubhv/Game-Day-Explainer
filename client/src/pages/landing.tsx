import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Zap, MessageCircle, TrendingUp, Users, ArrowRight, Trophy, PlayCircle } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen flex flex-col">
      <nav className="sticky top-0 z-50 backdrop-blur-md bg-background/80 border-b">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-seahawks-green" />
            <span className="font-bold text-sm">SB LX Explainer</span>
          </div>
          <Button
            data-testid="button-login"
            size="sm"
            onClick={() => window.location.href = "/api/login"}
          >
            Get Started
          </Button>
        </div>
      </nav>

      <main className="flex-1">
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-seahawks-navy via-background to-patriots-navy/20 dark:from-seahawks-navy/60 dark:via-background dark:to-patriots-navy/30" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(105,190,40,0.08),transparent_50%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_80%,rgba(198,12,48,0.08),transparent_50%)]" />

          <div className="relative max-w-6xl mx-auto px-4 py-16 md:py-24">
            <div className="max-w-2xl">
              <Badge variant="secondary" className="mb-4">
                Super Bowl LX | February 8, 2026
              </Badge>

              <h1 className="text-3xl md:text-5xl font-bold leading-tight font-serif">
                Super Bowl LX
                <br />
                <span className="text-seahawks-green">Live Explainer</span>
              </h1>

              <p className="text-muted-foreground mt-4 text-base md:text-lg max-w-lg leading-relaxed">
                New to football? We translate every play into plain English using AI. Watch the Seahawks vs Patriots with your friends and finally understand what's happening.
              </p>

              <div className="flex items-center gap-3 mt-6 flex-wrap">
                <Button
                  data-testid="button-hero-login"
                  size="lg"
                  onClick={() => window.location.href = "/api/login"}
                >
                  Join the Watch Party
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>

              <div className="flex items-center gap-4 mt-8 flex-wrap">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-md bg-seahawks-navy flex items-center justify-center">
                    <span className="text-seahawks-green text-xs font-bold">SEA</span>
                  </div>
                  <div>
                    <p className="text-sm font-medium">Seahawks</p>
                    <p className="text-xs text-muted-foreground">60.2% Win Prob</p>
                  </div>
                </div>
                <span className="text-muted-foreground font-bold">VS</span>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-md bg-patriots-navy flex items-center justify-center">
                    <span className="text-patriots-red text-xs font-bold">NE</span>
                  </div>
                  <div>
                    <p className="text-sm font-medium">Patriots</p>
                    <p className="text-xs text-muted-foreground">39.8% Win Prob</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-4 py-16">
          <h2 className="text-xl md:text-2xl font-bold font-serif text-center mb-2">
            Built for Football Beginners
          </h2>
          <p className="text-muted-foreground text-center mb-10 text-sm">
            Everything you need to enjoy the big game, explained simply
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="p-6">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-md bg-seahawks-green/10 flex items-center justify-center flex-shrink-0">
                  <Zap className="w-5 h-5 text-seahawks-green" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm mb-1">AI Play Explainer</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Every play is translated into plain English. Learn what a "blitz" or "play-action" means as it happens on screen.
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-md bg-patriots-red/10 flex items-center justify-center flex-shrink-0">
                  <MessageCircle className="w-5 h-5 text-patriots-red" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm mb-1">Hype Chat & Polls</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Chat with friends in real-time and vote on live polls. Will they score this drive? Make your predictions.
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <TrendingUp className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm mb-1">Smart Predictions</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Dynamic win probability bars that update as the game progresses. See who's favored based on historical data.
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Users className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm mb-1">Watch Party Rooms</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Create a unique room link and invite your friends to watch together. Share reactions and celebrate every play.
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-6 sm:col-span-2 bg-gradient-to-r from-amber-500/5 to-amber-600/5 dark:from-amber-500/10 dark:to-amber-600/10">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-md bg-amber-500/10 flex items-center justify-center flex-shrink-0">
                  <PlayCircle className="w-5 h-5 text-amber-500" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm mb-1">Simulation Mode</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Replay any classic NFL game play-by-play. Watch Super Bowl XLIX, the 28-3 comeback, and more unfold with detailed player stats, yard gains, tackles, and special touchdown celebrations.
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-4 py-12 text-center">
          <Card className="p-8 bg-gradient-to-r from-seahawks-navy/5 to-patriots-navy/5 dark:from-seahawks-navy/20 dark:to-patriots-navy/20">
            <h2 className="text-xl font-bold font-serif mb-2">Ready for Kickoff?</h2>
            <p className="text-sm text-muted-foreground mb-4">
              Join thousands of fans watching the big game with AI-powered explanations
            </p>
            <Button
              data-testid="button-cta-login"
              onClick={() => window.location.href = "/api/login"}
            >
              Start Watching
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Card>
        </section>
      </main>

      <footer className="border-t py-6">
        <div className="max-w-6xl mx-auto px-4 flex items-center justify-between gap-3 flex-wrap text-xs text-muted-foreground">
          <span>Super Bowl LX Live Explainer</span>
          <span>Built for beginners, powered by AI</span>
        </div>
      </footer>
    </div>
  );
}
