export interface GameState {
  quarter: number;
  timeRemaining: string;
  possession: "SEA" | "NE";
  down: number;
  yardsToGo: number;
  ballPosition: string;
  seahawksScore: number;
  patriotsScore: number;
  isLive: boolean;
}

export interface Play {
  id: number;
  quarter: number;
  time: string;
  team: "SEA" | "NE";
  type: string;
  description: string;
  yardsGained: number;
  aiExplanation?: string;
  isKeyPlay: boolean;
  playerName?: string;
}

export interface PlayerInfo {
  id: string;
  name: string;
  team: "SEA" | "NE";
  position: string;
  number: number;
  college: string;
  experience: string;
  signatureMoves: string[];
  stats: Record<string, string>;
  bio: string;
}

export const PLAYERS: PlayerInfo[] = [
  {
    id: "drake-maye",
    name: "Drake Maye",
    team: "NE",
    position: "Quarterback",
    number: 10,
    college: "North Carolina",
    experience: "2nd Year",
    signatureMoves: ["Deep Throws", "Read-Option", "Pocket Mobility"],
    stats: { "Pass Yards": "3,812", "Touchdowns": "24", "Passer Rating": "92.7", "Completion %": "66.4%" },
    bio: "Drake Maye was selected 3rd overall in the 2024 NFL Draft. With elite arm talent and impressive mobility, he has quickly become the face of the Patriots' rebuild. Known for his ability to extend plays and make throws from all arm angles."
  },
  {
    id: "geno-smith",
    name: "Geno Smith",
    team: "SEA",
    position: "Quarterback",
    number: 7,
    college: "West Virginia",
    experience: "12th Year",
    signatureMoves: ["Intermediate Passing", "Play-Action", "Audibles"],
    stats: { "Pass Yards": "4,282", "Touchdowns": "29", "Passer Rating": "97.1", "Completion %": "69.8%" },
    bio: "A veteran quarterback who found his renaissance in Seattle. Geno Smith has become one of the most efficient passers in the league, known for his high football IQ and ability to read defenses. His leadership has been instrumental in Seattle's run."
  },
  {
    id: "dk-metcalf",
    name: "DK Metcalf",
    team: "SEA",
    position: "Wide Receiver",
    number: 14,
    college: "Ole Miss",
    experience: "6th Year",
    signatureMoves: ["Deep Routes", "Jump Ball", "YAC Power"],
    stats: { "Receptions": "78", "Rec Yards": "1,215", "Touchdowns": "10", "Avg Yards": "15.6" },
    bio: "Standing 6'4\" with blazing speed, DK Metcalf is a matchup nightmare. His combination of size, speed, and physicality makes him one of the most dangerous deep threats in the NFL. His spectacular catches consistently change game momentum."
  },
  {
    id: "rhamondre-stevenson",
    name: "Rhamondre Stevenson",
    team: "NE",
    position: "Running Back",
    number: 38,
    college: "Oklahoma",
    experience: "4th Year",
    signatureMoves: ["Power Running", "Stiff Arm", "Pass Protection"],
    stats: { "Rush Yards": "1,044", "Touchdowns": "8", "Avg Yards": "4.5", "Receptions": "42" },
    bio: "A bruising runner with surprising agility, Rhamondre Stevenson is the engine of the Patriots' offense. His physical running style and ability to break tackles make him a reliable workhorse. He's also an excellent pass protector and receiving option."
  },
  {
    id: "devon-witherspoon",
    name: "Devon Witherspoon",
    team: "SEA",
    position: "Cornerback",
    number: 21,
    college: "Illinois",
    experience: "3rd Year",
    signatureMoves: ["Press Coverage", "Ball Hawking", "Blitz Packages"],
    stats: { "Interceptions": "5", "Pass Deflections": "16", "Tackles": "68", "Forced Fumbles": "2" },
    bio: "One of the most electrifying defensive players in the league, Devon Witherspoon combines shutdown coverage ability with a rare knack for making game-changing plays. His aggressive style and football instincts make him a Pro Bowl cornerback."
  },
  {
    id: "christian-gonzalez",
    name: "Christian Gonzalez",
    team: "NE",
    position: "Cornerback",
    number: 0,
    college: "Oregon",
    experience: "3rd Year",
    signatureMoves: ["Man Coverage", "Ball Skills", "Recovery Speed"],
    stats: { "Interceptions": "4", "Pass Deflections": "14", "Tackles": "55", "Passer Rating Allowed": "62.3" },
    bio: "A lockdown cornerback with elite ball skills, Christian Gonzalez has developed into one of the best young defenders in the NFL. His length, speed, and instincts allow him to shadow top receivers and create turnovers consistently."
  },
];

export const INITIAL_PLAYS: Play[] = [
  {
    id: 1, quarter: 1, time: "15:00", team: "NE", type: "Kickoff",
    description: "Patriots kick off to start Super Bowl LX. Touchback on the kick.",
    yardsGained: 0, isKeyPlay: false, playerName: "Joey Slye"
  },
  {
    id: 2, quarter: 1, time: "14:45", team: "SEA", type: "Run",
    description: "Kenneth Walker III runs up the middle for 4 yards.",
    yardsGained: 4, isKeyPlay: false, playerName: "Kenneth Walker III"
  },
  {
    id: 3, quarter: 1, time: "14:12", team: "SEA", type: "Pass",
    description: "Geno Smith throws a quick slant to DK Metcalf for 12 yards. First down!",
    yardsGained: 12, isKeyPlay: true, playerName: "DK Metcalf"
  },
  {
    id: 4, quarter: 1, time: "13:38", team: "SEA", type: "Pass",
    description: "Smith rolls right, finds Tyler Lockett on a crossing route for 8 yards.",
    yardsGained: 8, isKeyPlay: false, playerName: "Tyler Lockett"
  },
  {
    id: 5, quarter: 1, time: "13:01", team: "SEA", type: "Run",
    description: "Walker III takes the handoff and powers through for 6 yards. First down at the NE 45.",
    yardsGained: 6, isKeyPlay: false, playerName: "Kenneth Walker III"
  },
  {
    id: 6, quarter: 1, time: "12:22", team: "SEA", type: "Pass",
    description: "INCOMPLETE. Deep ball intended for Metcalf is broken up by Christian Gonzalez!",
    yardsGained: 0, isKeyPlay: true, playerName: "Christian Gonzalez"
  },
  {
    id: 7, quarter: 1, time: "11:55", team: "SEA", type: "Pass",
    description: "Smith hits Jaxon Smith-Njigba on a quick out for 5 yards.",
    yardsGained: 5, isKeyPlay: false, playerName: "Jaxon Smith-Njigba"
  },
  {
    id: 8, quarter: 1, time: "11:18", team: "SEA", type: "Field Goal",
    description: "Jason Myers kicks a 47-yard field goal. GOOD! Seahawks take an early lead.",
    yardsGained: 0, isKeyPlay: true, playerName: "Jason Myers"
  },
  {
    id: 9, quarter: 1, time: "11:12", team: "SEA", type: "Kickoff",
    description: "Seahawks kickoff. Fair catch at the 22-yard line.",
    yardsGained: 0, isKeyPlay: false
  },
  {
    id: 10, quarter: 1, time: "10:58", team: "NE", type: "Pass",
    description: "Drake Maye fires a bullet pass to Hunter Henry for 15 yards! First down, Patriots.",
    yardsGained: 15, isKeyPlay: true, playerName: "Drake Maye"
  },
];

export const INITIAL_GAME_STATE: GameState = {
  quarter: 1,
  timeRemaining: "10:42",
  possession: "NE",
  down: 1,
  yardsToGo: 10,
  ballPosition: "NE 37",
  seahawksScore: 3,
  patriotsScore: 0,
  isLive: true,
};

export const GLOSSARY: Record<string, string> = {
  "Blitz": "When the defense sends extra players to rush the quarterback, hoping to tackle him or disrupt the play before he can throw.",
  "Audible": "When the quarterback changes the play at the line of scrimmage by calling out a new play, usually because he sees something in the defense.",
  "Play-Action": "A fake handoff to the running back to trick the defense into thinking it's a run play, then the QB throws a pass.",
  "Slant Route": "A quick pass pattern where the receiver runs a few steps forward, then cuts diagonally toward the middle of the field.",
  "Down": "The offense gets 4 tries (downs) to move the ball 10 yards. If they do, they get a fresh set of 4 downs.",
  "First Down": "Successfully moving the ball 10 or more yards, which resets the down count back to 1st and 10.",
  "Touchdown": "Scoring 6 points by getting the ball into the opponent's end zone, either by running or catching it there.",
  "Field Goal": "Kicking the ball through the goalposts for 3 points, usually attempted on 4th down when close enough.",
  "Interception": "When a defender catches a pass intended for an offensive player, giving his team the ball.",
  "Sack": "When a defensive player tackles the quarterback behind the line of scrimmage before he can throw.",
  "Fumble": "When a player loses control of the ball before being tackled, and either team can recover it.",
  "Red Zone": "The area between the 20-yard line and the end zone. Scoring is very likely here.",
  "Shotgun": "A formation where the quarterback stands several yards behind the center to receive the snap, giving more time to read the defense.",
  "Two-Minute Warning": "An automatic timeout when 2 minutes are left in the 2nd or 4th quarter, giving both teams time to strategize.",
  "Punt": "Kicking the ball to the other team on 4th down when you're too far to attempt a field goal.",
};

export function getTeamName(code: "SEA" | "NE"): string {
  return code === "SEA" ? "Seahawks" : "Patriots";
}

export function getTeamFullName(code: "SEA" | "NE"): string {
  return code === "SEA" ? "Seattle Seahawks" : "New England Patriots";
}
