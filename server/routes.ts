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

      const response = await openai.chat.completions.create({
        model: "gpt-5-nano",
        messages: [
          {
            role: "system",
            content: `You are a friendly football expert explaining Super Bowl LX (Seattle Seahawks vs New England Patriots) to complete beginners who know nothing about American football. 

Your job is to explain each play in simple, fun language. Include:
1. What actually happened in plain English
2. Why this matters for the game (strategy)
3. Define any football terms used (like "slant route", "blitz", etc.)
4. What the team will likely try next

Keep it concise (3-4 sentences max), enthusiastic, and beginner-friendly. Use analogies to everyday life when possible. Don't use jargon without explaining it.`
          },
          {
            role: "user",
            content: `Explain this play to a football beginner:

Play: ${play.description}
Type: ${play.type}
Team: ${play.team === "SEA" ? "Seattle Seahawks" : "New England Patriots"}
Player: ${play.playerName || "Unknown"}
Yards Gained: ${play.yardsGained}
Quarter: ${play.quarter}, Time: ${play.time}
Current Score: Seahawks ${gameState.seahawksScore} - Patriots ${gameState.patriotsScore}
Situation: ${gameState.down}${getOrdinal(gameState.down)} down, ${gameState.yardsToGo} yards to go`
          }
        ],
        max_completion_tokens: 300,
      });

      const explanation = response.choices[0]?.message?.content || "Could not generate explanation.";
      res.json({ explanation });
    } catch (error) {
      console.error("Error generating explanation:", error);
      res.status(500).json({ message: "Failed to generate explanation" });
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
        model: "gpt-5-nano",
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
