import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { BookOpen, Search } from "lucide-react";
import { GLOSSARY } from "@/lib/game-data";

export function Glossary() {
  const [search, setSearch] = useState("");
  const entries = Object.entries(GLOSSARY).filter(([term]) =>
    term.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <BookOpen className="w-4 h-4 text-muted-foreground" />
        <h3 className="font-semibold text-sm">Football Terms</h3>
      </div>

      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
        <Input
          data-testid="input-glossary-search"
          type="search"
          placeholder="Search terms..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-8 h-8 text-sm"
        />
      </div>

      <ScrollArea className="max-h-[300px]">
        <div className="space-y-2 pr-1">
          {entries.map(([term, definition]) => (
            <Card key={term} className="p-3" data-testid={`card-term-${term.toLowerCase().replace(/\s+/g, '-')}`}>
              <p className="text-sm font-semibold">{term}</p>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{definition}</p>
            </Card>
          ))}
          {entries.length === 0 && (
            <p className="text-xs text-muted-foreground text-center py-4">
              No terms match your search
            </p>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
