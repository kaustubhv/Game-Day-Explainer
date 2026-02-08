import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import OpenAI from "openai";
import { z } from "zod";
import { insertRoomSchema, insertChatMessageSchema, insertPollSchema, insertPollVoteSchema } from "@shared/schema";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

interface PerplexityResult {
  commentary: string;
  citations: string[];
}

async function searchPlayCommentary(playDescription: string, teamName: string, playerName: string): Promise<PerplexityResult> {
  const apiKey = process.env.PERPLEXITY_API_KEY;
  if (!apiKey) {
    return { commentary: "", citations: [] };
  }

  try {
    const searchQuery = `${playerName || teamName} ${playDescription} NFL game analysis commentary`;
    const response = await fetch("https://api.perplexity.ai/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.1-sonar-small-128k-online",
        messages: [
          {
            role: "system",
            content: "Search Twitter/X.com, Reddit r/nfl r/fantasyfootball, and sports news sites for real-time commentary and reactions about this NFL play. Return a concise summary of what fans, analysts, and commentators are saying. Include specific quotes or reactions when available. Keep it under 150 words."
          },
          {
            role: "user",
            content: searchQuery
          }
        ],
        max_tokens: 300,
        temperature: 0.2,
        search_domain_filter: ["twitter.com", "x.com", "reddit.com", "espn.com", "nfl.com", "theathletic.com"],
        search_recency_filter: "week",
        return_related_questions: false,
      }),
    });

    if (!response.ok) {
      console.error("Perplexity API error:", response.status, await response.text().catch(() => ""));
      return { commentary: "", citations: [] };
    }

    const data = await response.json() as any;
    const commentary = data.choices?.[0]?.message?.content || "";
    const citations: string[] = data.citations || [];
    return { commentary, citations };
  } catch (error) {
    console.error("Perplexity search failed:", error);
    return { commentary: "", citations: [] };
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  await setupAuth(app);
  registerAuthRoutes(app);

  const createRoomBody = z.object({ name: z.string().min(1).max(100).optional() });

  app.post("/api/rooms", isAuthenticated, async (req: any, res) => {
    try {
      const parsed = createRoomBody.safeParse(req.body);
      const userId = req.user.claims.sub;
      const room = await storage.createRoom({
        name: parsed.success && parsed.data.name ? parsed.data.name : "Watch Party",
        createdBy: userId,
        code: "",
      });

      const defaultPolls = [
        "Will the Seahawks score on this drive?",
        "Will Drake Maye throw a touchdown in Q1?",
      ];
      for (const question of defaultPolls) {
        await storage.createPoll({ roomCode: room.code, question });
      }

      res.json(room);
    } catch (error) {
      console.error("Error creating room:", error);
      res.status(500).json({ message: "Failed to create room" });
    }
  });

  app.get("/api/rooms/:code", async (req, res) => {
    try {
      const room = await storage.getRoomByCode(req.params.code);
      if (!room) {
        return res.status(404).json({ message: "Room not found" });
      }
      res.json(room);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch room" });
    }
  });

  app.get("/api/chat/:roomCode", async (req, res) => {
    try {
      const messages = await storage.getChatMessages(req.params.roomCode);
      res.json(messages);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  const chatBody = z.object({ roomCode: z.string().min(1), content: z.string().min(1).max(500) });

  app.post("/api/chat", isAuthenticated, async (req: any, res) => {
    try {
      const parsed = chatBody.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid message data" });
      }
      const userId = req.user.claims.sub;
      const claims = req.user.claims;
      const msg = await storage.createChatMessage({
        roomCode: parsed.data.roomCode,
        userId,
        userName: claims.first_name || claims.email || "Anonymous",
        userImage: claims.profile_image_url || null,
        content: parsed.data.content,
      });

      broadcastToRoom(parsed.data.roomCode, { type: "chat_message", data: msg });

      res.json(msg);
    } catch (error) {
      console.error("Error sending message:", error);
      res.status(500).json({ message: "Failed to send message" });
    }
  });

  const pollBody = z.object({ roomCode: z.string().min(1), question: z.string().min(1).max(200) });

  app.post("/api/polls", isAuthenticated, async (req: any, res) => {
    try {
      const parsed = pollBody.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid poll data" });
      }
      const poll = await storage.createPoll({
        roomCode: parsed.data.roomCode,
        question: parsed.data.question,
      });
      broadcastToRoom(parsed.data.roomCode, { type: "poll_update", data: poll });
      res.json(poll);
    } catch (error) {
      res.status(500).json({ message: "Failed to create poll" });
    }
  });

  app.get("/api/polls/:roomCode", async (req, res) => {
    try {
      const activePolls = await storage.getActivePolls(req.params.roomCode);
      const pollsWithVotes = await Promise.all(
        activePolls.map(async (poll) => {
          const votes = await storage.getPollVotes(poll.id);
          return { ...poll, ...votes };
        })
      );
      res.json(pollsWithVotes);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch polls" });
    }
  });

  const voteBody = z.object({ pollId: z.number(), vote: z.enum(["yes", "no"]) });

  app.post("/api/polls/vote", isAuthenticated, async (req: any, res) => {
    try {
      const parsed = voteBody.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid vote data" });
      }
      const userId = req.user.claims.sub;
      const { pollId, vote } = parsed.data;

      const poll = await storage.getPollById(pollId);
      if (!poll) {
        return res.status(404).json({ message: "Poll not found" });
      }

      const existing = await storage.getUserVote(pollId, userId);
      if (existing) {
        return res.status(400).json({ message: "Already voted" });
      }

      const pollVote = await storage.votePoll({ pollId, userId, vote });
      const votes = await storage.getPollVotes(pollId);

      broadcastToRoom(poll.roomCode, { type: "poll_update", data: { pollId, ...votes } });

      res.json({ ...pollVote, ...votes });
    } catch (error) {
      res.status(500).json({ message: "Failed to vote" });
    }
  });

  const explainBody = z.object({
    play: z.object({
      type: z.string(),
      description: z.string(),
      team: z.string(),
      yardsGained: z.number().optional(),
      quarter: z.number(),
      time: z.string(),
      playerName: z.string().optional(),
    }),
    gameState: z.object({
      seahawksScore: z.number(),
      patriotsScore: z.number(),
      quarter: z.number(),
      down: z.number(),
      yardsToGo: z.number(),
    }),
  });

  app.post("/api/explain", isAuthenticated, async (req, res) => {
    try {
      const parsed = explainBody.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid explain request" });
      }
      const { play, gameState } = parsed.data;

      const teamName = play.team === "SEA" ? "Seattle Seahawks" : play.team === "NE" ? "New England Patriots" : play.team;

      const perplexitySearch = searchPlayCommentary(
        play.description,
        teamName,
        play.playerName || ""
      );

      const [perplexityResult] = await Promise.all([perplexitySearch]);
      const hasCommentary = perplexityResult.commentary.length > 0;

      const realTimeContext = hasCommentary
        ? `\n\nREAL-TIME COMMENTARY FROM NEWS, X.COM & REDDIT:\n${perplexityResult.commentary}\n\nUse this real-time context to enrich your explanation. Reference what fans, analysts, or commentators are saying when relevant. If a source has an interesting take, mention it naturally.`
        : "";

      const response = await openai.chat.completions.create({
        model: "gpt-5.1",
        messages: [
          {
            role: "system",
            content: `You are a friendly football expert explaining plays to complete beginners who know nothing about American football.

Your job is to explain each play in simple, fun language. Include:
1. What actually happened in plain English
2. Why this matters for the game (strategy)
3. Define any football terms used (like "slant route", "blitz", etc.)
4. If real-time commentary is available, weave in what fans and analysts are saying about this play or player

Keep it concise (4-5 sentences max), enthusiastic, and beginner-friendly. Use analogies to everyday life when possible. Don't use jargon without explaining it.`
          },
          {
            role: "user",
            content: `Explain this play to a football beginner:

Play: ${play.description}
Type: ${play.type}
Team: ${teamName}
Player: ${play.playerName || "Unknown"}
Yards Gained: ${play.yardsGained}
Quarter: ${play.quarter}, Time: ${play.time}
Current Score: ${gameState.seahawksScore} - ${gameState.patriotsScore}
Situation: ${gameState.down}${getOrdinal(gameState.down)} down, ${gameState.yardsToGo} yards to go${realTimeContext}`
          }
        ],
        max_completion_tokens: 400,
      });

      const explanation = response.choices[0]?.message?.content;
      if (!explanation) {
        return res.status(500).json({
          message: "The AI explainer couldn't generate an explanation right now. This can happen when the service is busy. Please try again in a moment!",
          explanation: null,
          citations: [],
        });
      }

      res.json({
        explanation,
        citations: perplexityResult.citations,
        hasLiveCommentary: hasCommentary,
      });
    } catch (error) {
      console.error("Error generating explanation:", error);
      res.status(500).json({
        message: "The explainer hit a snag. This usually means the AI service is temporarily unavailable. Give it another try!",
        explanation: null,
        citations: [],
      });
    }
  });

  const aiChatBody = z.object({
    message: z.string().min(1).max(1000),
    history: z.array(z.object({
      role: z.enum(["user", "assistant"]),
      content: z.string(),
    })).max(20).optional(),
  });

  app.post("/api/ai-chat", isAuthenticated, async (req, res) => {
    try {
      const parsed = aiChatBody.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid chat request" });
      }

      const { message, history = [] } = parsed.data;

      const messages: { role: "system" | "user" | "assistant"; content: string }[] = [
        {
          role: "system",
          content: `You are "Gridiron Guide", a fun and friendly AI assistant built into a Super Bowl LX live explainer app (Seattle Seahawks vs New England Patriots). You help complete beginners understand American football.

Your personality: enthusiastic, patient, uses simple analogies, never condescending. You love making football accessible to everyone.

You can help with:
- Explaining football rules, positions, and strategies in simple terms
- Answering questions about the Seahawks and Patriots players, history, and stats
- Breaking down what just happened in the game
- Explaining penalties, scoring, formations, and play types
- Fun facts about the Super Bowl, the teams, and football culture
- Recommending what to watch for next in the game

Current game context: Super Bowl LX, Seattle Seahawks vs New England Patriots. The Seahawks are currently leading 3-0 in the 1st quarter.

Key players to know:
- Seahawks: Geno Smith (QB), Kenneth Walker III (RB), DK Metcalf (WR), Devon Witherspoon (CB)
- Patriots: Drake Maye (QB), Rhamondre Stevenson (RB), Ja'Lynn Polk (WR), Christian Barmore (DT)

Keep answers concise (2-4 sentences unless the user asks for detail). Use everyday analogies. If you don't know something specific about the live game, say so honestly and offer what you do know.`
        },
        ...history.map(h => ({ role: h.role as "user" | "assistant", content: h.content })),
        { role: "user" as const, content: message },
      ];

      const response = await openai.chat.completions.create({
        model: "gpt-5.1",
        messages,
        max_completion_tokens: 400,
      });

      const reply = response.choices[0]?.message?.content || "Sorry, I couldn't come up with an answer right now.";
      res.json({ reply });
    } catch (error) {
      console.error("Error in AI chat:", error);
      res.status(500).json({ message: "Failed to get AI response" });
    }
  });

  const simulateBody = z.object({
    game: z.string().min(3).max(200),
  });

  app.post("/api/simulate", isAuthenticated, async (req, res) => {
    try {
      const parsed = simulateBody.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Please provide a valid game description" });
      }

      const { game } = parsed.data;
      const maxRetries = 2;

      const systemPrompt = `Return ONLY valid JSON with no markdown or explanation. Generate 8 key plays from an NFL game using this exact structure:
{"homeTeam":{"code":"XX","name":"Team","color":"#hex"},"awayTeam":{"code":"YY","name":"Team","color":"#hex"},"finalScore":{"home":0,"away":0},"plays":[{"id":1,"quarter":1,"time":"12:00","teamCode":"XX","type":"Pass","description":"Short desc","yardsGained":5,"playerName":"Name","tackledBy":"Name","isTouchdown":false,"isKeyPlay":false,"homeScore":0,"awayScore":0}]}`;

      const extractAndRepairJson = (raw: string): string => {
        let cleaned = raw.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
        const firstBrace = cleaned.indexOf("{");
        if (firstBrace > 0) cleaned = cleaned.substring(firstBrace);
        if (firstBrace < 0) return "";

        try { JSON.parse(cleaned); return cleaned; } catch {}

        const lastBrace = cleaned.lastIndexOf("}");
        if (lastBrace > 0) {
          cleaned = cleaned.substring(0, lastBrace + 1);
          let openBraces = 0, openBrackets = 0;
          for (const ch of cleaned) {
            if (ch === "{") openBraces++;
            if (ch === "}") openBraces--;
            if (ch === "[") openBrackets++;
            if (ch === "]") openBrackets--;
          }
          for (let i = 0; i < openBrackets; i++) cleaned += "]";
          for (let i = 0; i < openBraces; i++) cleaned += "}";
        }
        return cleaned;
      }

      let data: any = null;
      let lastError = "";

      for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
          const response = await openai.chat.completions.create({
            model: "gpt-5.1",
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: `Generate play-by-play JSON for: ${game}. Use real player names. Keep descriptions under 10 words.` }
            ],
            max_completion_tokens: 2048,
          });

          const raw = response.choices?.[0]?.message?.content || "";
          const finishReason = response.choices?.[0]?.finish_reason || "unknown";
          console.log(`Simulation attempt ${attempt + 1}: finish_reason=${finishReason}, raw length=${raw.length}`);

          if (raw.length === 0) {
            lastError = "Empty AI response";
            console.log("Empty response, retrying...");
            continue;
          }

          const cleaned = extractAndRepairJson(raw);
          if (cleaned.length === 0) {
            lastError = "No JSON found in response";
            continue;
          }

          data = JSON.parse(cleaned);
          break;
        } catch (parseErr: any) {
          lastError = parseErr?.message || "Parse error";
          console.error(`Simulation attempt ${attempt + 1} parse error:`, lastError);
        }
      }

      if (!data) {
        return res.status(500).json({ message: "Failed to generate simulation after multiple attempts. Please try again." });
      }

      try {

        const teamSchema = z.object({ code: z.string(), name: z.string(), color: z.string().default("#333333") });
        const simResponseSchema = z.object({
          homeTeam: teamSchema.optional(),
          home_team: teamSchema.optional(),
          awayTeam: teamSchema.optional(),
          away_team: teamSchema.optional(),
          finalScore: z.object({ home: z.number(), away: z.number() }).optional(),
          final_score: z.object({ home: z.number(), away: z.number() }).optional(),
          plays: z.array(z.object({
            id: z.coerce.number(),
            quarter: z.coerce.number(),
            time: z.string(),
            teamCode: z.string().optional().default(""),
            team: z.string().optional(),
            type: z.string(),
            description: z.string(),
            yardsGained: z.coerce.number().optional().default(0),
            yards_gained: z.coerce.number().optional(),
            playerName: z.string().nullable().optional().default("Unknown"),
            player_name: z.string().nullable().optional(),
            defender: z.string().nullable().optional().default(null),
            tackledBy: z.string().nullable().optional().default(null),
            tackled_by: z.string().nullable().optional(),
            isTouchdown: z.boolean().optional().default(false),
            is_touchdown: z.boolean().optional(),
            isKeyPlay: z.boolean().optional().default(false),
            is_key_play: z.boolean().optional(),
            homeScore: z.coerce.number().optional().default(0),
            home_score: z.coerce.number().optional(),
            awayScore: z.coerce.number().optional().default(0),
            away_score: z.coerce.number().optional(),
          }).transform(p => ({
            id: p.id,
            quarter: p.quarter,
            time: p.time,
            teamCode: p.teamCode || p.team || "",
            type: p.type,
            description: p.description,
            yardsGained: p.yardsGained ?? p.yards_gained ?? 0,
            playerName: p.playerName ?? p.player_name ?? "Unknown",
            defender: p.defender ?? null,
            tackledBy: p.tackledBy ?? p.tackled_by ?? null,
            isTouchdown: p.isTouchdown ?? p.is_touchdown ?? false,
            isKeyPlay: p.isKeyPlay ?? p.is_key_play ?? false,
            homeScore: p.homeScore ?? p.home_score ?? 0,
            awayScore: p.awayScore ?? p.away_score ?? 0,
          }))).min(1),
        });

        const validated = simResponseSchema.safeParse(data);
        if (!validated.success) {
          console.error("Simulation response failed validation:", validated.error.issues.map(i => `${i.path.join(".")}: ${i.message}`).join("; "));
          console.error("Keys in response:", Object.keys(data));
          if (data.plays) console.error("First play keys:", Object.keys(data.plays[0] || {}));
          return res.status(500).json({ message: "Generated data was in an unexpected format. Please try again." });
        }

        const v = validated.data;
        const normalized = {
          homeTeam: v.homeTeam || v.home_team || { code: "HOME", name: "Home Team", color: "#333333" },
          awayTeam: v.awayTeam || v.away_team || { code: "AWAY", name: "Away Team", color: "#666666" },
          finalScore: v.finalScore || v.final_score || { home: 0, away: 0 },
          plays: v.plays,
        };

        res.json(normalized);
      } catch (parseErr: any) {
        console.error("Failed to parse simulation response. Error:", parseErr?.message);
        console.error("Failed to parse simulation response");
        res.status(500).json({ message: "Failed to generate simulation. Please try again." });
      }
    } catch (error) {
      console.error("Error generating simulation:", error);
      res.status(500).json({ message: "Failed to generate simulation" });
    }
  });

  app.get("/api/game/state", (req, res) => {
    res.json({
      quarter: 1,
      timeRemaining: "10:42",
      possession: "NE",
      down: 1,
      yardsToGo: 10,
      ballPosition: "NE 37",
      seahawksScore: 3,
      patriotsScore: 0,
      isLive: true,
    });
  });

  const wss = new WebSocketServer({ server: httpServer, path: "/ws" });
  const roomClients = new Map<string, Set<WebSocket>>();

  wss.on("connection", (ws, req) => {
    const url = new URL(req.url || "", `http://${req.headers.host}`);
    const room = url.searchParams.get("room") || "global";

    if (!roomClients.has(room)) {
      roomClients.set(room, new Set());
    }
    roomClients.get(room)!.add(ws);

    ws.on("close", () => {
      roomClients.get(room)?.delete(ws);
      if (roomClients.get(room)?.size === 0) {
        roomClients.delete(room);
      }
    });

    ws.on("message", (data) => {
      try {
        const msg = JSON.parse(data.toString());
        if (msg.type === "ping") {
          ws.send(JSON.stringify({ type: "pong" }));
        }
      } catch {}
    });
  });

  function broadcastToRoom(room: string, message: any) {
    const clients = roomClients.get(room);
    if (!clients) return;
    const data = JSON.stringify(message);
    clients.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(data);
      }
    });
  }

  return httpServer;
}

function getOrdinal(n: number): string {
  const suffixes = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return suffixes[(v - 20) % 10] || suffixes[v] || suffixes[0];
}
