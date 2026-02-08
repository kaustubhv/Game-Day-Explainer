# Super Bowl LX Live Explainer

## Overview
A "Super Bowl LX Live Explainer" web application for American Football beginners featuring live play-by-play with AI-powered explanations, real-time chat, interactive polls, dynamic win probability displays, player skill cards, and shareable watch party rooms. The game is Seahawks vs Patriots.

## Architecture
- **Frontend**: React + Vite + TailwindCSS + shadcn/ui
- **Backend**: Express.js with WebSocket support
- **Database**: PostgreSQL (Neon-backed via Replit)
- **Auth**: Replit Auth (OpenID Connect)
- **AI**: OpenAI integration (gpt-5.1) for play explanations and simulation
- **Search**: Perplexity API for real-time news/X.com/Reddit commentary on plays
- **Real-time**: WebSocket for chat and poll updates

## Key Features
- Landing page with game day theme
- Dashboard with scoreboard, play-by-play feed, hype chat, polls, win probability, player cards, glossary
- AI-powered play explanations for beginners
- **AI Chat Agent ("Gridiron Guide")** - floating chat panel where users can ask any football question and get beginner-friendly AI answers with conversation history
- **Simulation Mode** - replay any past NFL game with AI-generated play-by-play including player names, yards, tackles, and special touchdown visuals (route: /simulate, endpoint: POST /api/simulate)
- Watch party rooms with shareable codes
- Dark/light theme with Seahawks (navy/green) and Patriots (red/blue) colors

## Project Structure
- `client/src/pages/` - Landing, Dashboard, Room, Simulation pages
- `client/src/components/` - UI components (scoreboard, play-feed, chat-panel, poll-widget, etc.)
- `client/src/lib/game-data.ts` - Initial game state, plays, and player data
- `server/routes.ts` - API endpoints with Zod validation
- `server/storage.ts` - Database storage layer
- `shared/schema.ts` - Drizzle schema and Zod insert schemas

## Database Tables
- `rooms` - Watch party rooms with unique codes
- `chat_messages` - Real-time chat messages per room
- `polls` - Interactive polls per room
- `poll_votes` - User votes on polls

## Recent Changes
- **Perplexity Integration** - Explainer now searches real-time news, X.com, and Reddit (r/nfl, r/fantasyfootball) for live commentary on each play via Perplexity API, with source citations displayed below explanations
- **Explainer in Simulation Mode** - Play explainer is now available in simulation mode, reusing the PlayFeed component with explain buttons; user-friendly error messages shown when AI is unavailable
- **AI model upgrade** - Switched from gpt-5-nano to gpt-5.1 for more reliable responses
- Added Simulation Mode - new /simulate page with POST /api/simulate endpoint, AI-generated play-by-play, timed play reveal with play/pause/speed controls, live scoreboard, and touchdown overlay animation
- Added AI Chat Agent ("Gridiron Guide") - floating panel with POST /api/ai-chat endpoint, conversation history, and suggested questions
- Fixed poll system to fetch from API instead of hardcoded data
- Fixed WebSocket broadcast to use room-specific codes instead of "global"
- Added Zod request validation to all POST endpoints
- Added default polls seeding when creating a room
- Added WebSocket connection with room parameter for real-time updates
