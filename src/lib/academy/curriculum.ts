export type AcademyLevel = "beginner" | "intermediate" | "advanced";
export type AcademyCategory = "lesson" | "opening" | "puzzle";

export interface AcademyItem {
  id: string;
  category: AcademyCategory;
  level: AcademyLevel;
  title: string;
  summary: string;
  instruction: string;
  hint: string;
  fen: string;
  solutionUci: string[]; // Sequence of expected player moves (or alternating UCI moves)
  orientation: "w" | "b";
}

export const ACADEMY_ITEMS: AcademyItem[] = [
  // BEGINNER LESSONS
  {
    id: "lesson-center-control",
    category: "lesson",
    level: "beginner",
    title: "Control the Center",
    summary: "Claiming e4 or d4 opens lines for your queen and bishops.",
    instruction: "Play the classical King's Pawn opening move to occupy the center.",
    hint: "Advance the pawn in front of your White King two squares (e2 to e4).",
    fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    solutionUci: ["e2e4"],
    orientation: "w",
  },
  {
    id: "lesson-castling-safety",
    category: "lesson",
    level: "beginner",
    title: "King Safety: Castling",
    summary: "Castle early to tuck your King away and activate your Rook.",
    instruction: "White's kingside is clear. Perform kingside castling now.",
    hint: "Move the White King from e1 to g1.",
    fen: "r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4",
    solutionUci: ["e1g1"],
    orientation: "w",
  },
  {
    id: "lesson-promotion",
    category: "lesson",
    level: "beginner",
    title: "Pawn Promotion",
    summary: "When a pawn reaches the 8th rank, promote it into a Queen.",
    instruction: "Push your passed pawn to e8 and promote it to a Queen for checkmate.",
    hint: "Move e7 to e8 and select the Queen.",
    fen: "6k1/4P3/6K1/8/8/8/8/8 w - - 0 1",
    solutionUci: ["e7e8q"],
    orientation: "w",
  },

  // INTERMEDIATE LESSONS
  {
    id: "lesson-knight-fork",
    category: "lesson",
    level: "intermediate",
    title: "Royal Knight Fork",
    summary: "Knights excel at attacking two high-value targets simultaneously.",
    instruction: "Find the Knight move that checks the Black King and attacks the Queen on d8.",
    hint: "Jump the Knight from f5 or e5? Check c7 from b5 or d5: Nf7+ or Nc7+.",
    fen: "3q1rk1/pp3ppp/8/1N6/8/8/PP3PPP/4R1K1 w - - 0 1",
    solutionUci: ["b5c7"],
    orientation: "w",
  },
  {
    id: "lesson-pin-tactic",
    category: "lesson",
    level: "intermediate",
    title: "Absolute Pin on the King",
    summary: "A pinned piece cannot legally move if it exposes the King to check.",
    instruction: "Pin the Black Knight on c6 against the Black King on e8.",
    hint: "Slide the Bishop from f1 to b5.",
    fen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3",
    solutionUci: ["f1b5"],
    orientation: "w",
  },

  // ADVANCED LESSONS
  {
    id: "lesson-lucena-bridge",
    category: "lesson",
    level: "advanced",
    title: "Opposition in King & Pawn Endgames",
    summary: "Direct opposition forces the defending King to yield key squares.",
    instruction: "Take the opposition with your King to escort your pawn forward.",
    hint: "Step the White King straight ahead to e5.",
    fen: "4k3/8/8/4P3/4K3/8/8/8 w - - 0 1",
    solutionUci: ["e4d5"],
    orientation: "w",
  },

  // OPENINGS
  {
    id: "opening-italian",
    category: "opening",
    level: "beginner",
    title: "Italian Game (Giuoco Piano)",
    summary: "Classical 1.e4 e5 2.Nf3 Nc6 3.Bc4 targeting the vulnerable f7 square.",
    instruction: "Complete the Italian Game setup by developing your Bishop to c4.",
    hint: "Move the f1 Bishop to c4.",
    fen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3",
    solutionUci: ["f1c4"],
    orientation: "w",
  },
  {
    id: "opening-queens-gambit",
    category: "opening",
    level: "intermediate",
    title: "Queen's Gambit",
    summary: "1.d4 d5 2.c4 challenges Black's central pawn for long-term spatial control.",
    instruction: "Offer the Queen's Gambit by advancing the c-pawn.",
    hint: "Play c2 to c4.",
    fen: "rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq d6 0 2",
    solutionUci: ["c2c4"],
    orientation: "w",
  },
  {
    id: "opening-sicilian-najdorf",
    category: "opening",
    level: "advanced",
    title: "Sicilian Defense Counterattack",
    summary: "1.e4 c5 creates an asymmetrical battle for the initiative.",
    instruction: "Respond as Black to 1.e4 with the fighting Sicilian Defense.",
    hint: "Advance the c-pawn from c7 to c5.",
    fen: "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1",
    solutionUci: ["c7c5"],
    orientation: "b",
  },

  // TACTICAL PUZZLES
  {
    id: "puzzle-back-rank",
    category: "puzzle",
    level: "beginner",
    title: "Back-Rank Checkmate",
    summary: "Exploit a trapped King behind its own unmoved pawns.",
    instruction: "White to move. Deliver checkmate in 1 move on the 8th rank.",
    hint: "Send your Rook all the way to d8.",
    fen: "6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1",
    solutionUci: ["d1d8"],
    orientation: "w",
  },
  {
    id: "puzzle-scholars-mate",
    category: "puzzle",
    level: "beginner",
    title: "F7 Weakness Checkmate",
    summary: "The f7 square is only defended by the King at the start.",
    instruction: "White to move. Capture on f7 with the Queen for immediate checkmate.",
    hint: "Move the Queen from h5 to f7.",
    fen: "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4",
    solutionUci: ["h5f7"],
    orientation: "w",
  },
  {
    id: "puzzle-smothered-mate",
    category: "puzzle",
    level: "intermediate",
    title: "Smothered Knight Mate",
    summary: "A King hemmed in by its own pieces falls to a lone Knight.",
    instruction: "Black's King on h8 is boxed in by its Rook and pawns. Deliver checkmate.",
    hint: "Jump your Knight to f7.",
    fen: "6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1",
    solutionUci: ["g5f7"],
    orientation: "w",
  },
  {
    id: "puzzle-greek-gift",
    category: "puzzle",
    level: "advanced",
    title: "Greek Gift Sacrifice",
    summary: "Sacrifice the Bishop on h7 to rip open the castled King's fortress.",
    instruction: "White to move. Launch the classic Bishop sacrifice on h7.",
    hint: "Capture the h7 pawn with your Bishop (Bxh7+).",
    fen: "r1bq1rk1/pppnnppp/4p3/3pP3/3P4/2PB1N2/PP3PPP/RNBQ1RK1 w - - 0 8",
    solutionUci: ["d3h7"],
    orientation: "w",
  },
];

export function getDailyChallenge(date = new Date()): AcademyItem {
  const puzzles = ACADEMY_ITEMS.filter((i) => i.category === "puzzle");
  const dayIndex = Math.floor(date.getTime() / 86_400_000);
  return puzzles[dayIndex % puzzles.length];
}
