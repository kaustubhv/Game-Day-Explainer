import {
  rooms, chatMessages, polls, pollVotes,
  type Room, type InsertRoom,
  type ChatMessage, type InsertChatMessage,
  type Poll, type InsertPoll,
  type PollVote, type InsertPollVote,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and } from "drizzle-orm";
import { randomUUID } from "crypto";

export interface IStorage {
  createRoom(data: InsertRoom): Promise<Room>;
  getRoomByCode(code: string): Promise<Room | undefined>;
  getChatMessages(roomCode: string): Promise<ChatMessage[]>;
  createChatMessage(data: InsertChatMessage): Promise<ChatMessage>;
  createPoll(data: InsertPoll): Promise<Poll>;
  getPollById(id: number): Promise<Poll | undefined>;
  getActivePolls(roomCode: string): Promise<Poll[]>;
  votePoll(data: InsertPollVote): Promise<PollVote>;
  getPollVotes(pollId: number): Promise<{ yesVotes: number; noVotes: number }>;
  getUserVote(pollId: number, userId: string): Promise<PollVote | undefined>;
}

function generateRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export class DatabaseStorage implements IStorage {
  async createRoom(data: InsertRoom): Promise<Room> {
    const code = generateRoomCode();
    const [room] = await db.insert(rooms).values({ ...data, code }).returning();
    return room;
  }

  async getRoomByCode(code: string): Promise<Room | undefined> {
    const [room] = await db.select().from(rooms).where(eq(rooms.code, code));
    return room || undefined;
  }

  async getChatMessages(roomCode: string): Promise<ChatMessage[]> {
    return db.select().from(chatMessages)
      .where(eq(chatMessages.roomCode, roomCode))
      .orderBy(chatMessages.createdAt);
  }

  async createChatMessage(data: InsertChatMessage): Promise<ChatMessage> {
    const [msg] = await db.insert(chatMessages).values(data).returning();
    return msg;
  }

  async createPoll(data: InsertPoll): Promise<Poll> {
    const [poll] = await db.insert(polls).values(data).returning();
    return poll;
  }

  async getPollById(id: number): Promise<Poll | undefined> {
    const [poll] = await db.select().from(polls).where(eq(polls.id, id));
    return poll || undefined;
  }

  async getActivePolls(roomCode: string): Promise<Poll[]> {
    return db.select().from(polls)
      .where(and(eq(polls.roomCode, roomCode), eq(polls.isActive, true)))
      .orderBy(desc(polls.createdAt));
  }

  async votePoll(data: InsertPollVote): Promise<PollVote> {
    const [vote] = await db.insert(pollVotes).values(data).returning();
    return vote;
  }

  async getPollVotes(pollId: number): Promise<{ yesVotes: number; noVotes: number }> {
    const votes = await db.select().from(pollVotes).where(eq(pollVotes.pollId, pollId));
    const yesVotes = votes.filter((v) => v.vote === "yes").length;
    const noVotes = votes.filter((v) => v.vote === "no").length;
    return { yesVotes, noVotes };
  }

  async getUserVote(pollId: number, userId: string): Promise<PollVote | undefined> {
    const [vote] = await db.select().from(pollVotes)
      .where(and(eq(pollVotes.pollId, pollId), eq(pollVotes.userId, userId)));
    return vote || undefined;
  }
}

export const storage = new DatabaseStorage();
