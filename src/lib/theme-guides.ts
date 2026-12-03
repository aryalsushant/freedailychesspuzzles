/**
 * Introductions for the theme hubs: what the motif is and how to spot it.
 */
export interface ThemeGuide {
  /** Paragraphs of the introduction. */
  body: string[];
  /** Short checklist shown beside the introduction. */
  lookFor: string[];
}

export const THEME_GUIDES: Record<string, ThemeGuide> = {
  "mate-in-1": {
    body: [
      "One move, and it has to be checkmate: the king is in check, can't step to a safe square, and nothing can take or block the checking piece. Most players start with these, and they build the one habit that helps at every level, which is looking at every check first.",
      "The usual patterns are a rook or queen landing on the back rank behind the king's own pawns, a queen right in front of the king with a pawn or minor piece guarding it, a knight mate against a king boxed in by its own pieces, and a long bishop covering the last escape square. When you get one wrong, the king usually had a square you didn't check, or a defender could take your piece.",
    ],
    lookFor: ["Every check, including captures", "The king's free squares", "Can the checking piece be taken or blocked?"],
  },
  "mate-in-2": {
    body: [
      "You move, your opponent makes their best reply, and your next move mates, whatever they chose. The first move is often a check that pushes the king somewhere worse, or a sacrifice that removes a defender. Sometimes it's a quiet move that covers the last escape square or threatens two mates at once.",
      "Start from the end: picture the mate (which piece checks, from where, which squares need covering), then find the move that forces it. Before you play it, go through every reply, especially checks against your own king and captures of your attacking piece.",
    ],
    lookFor: ["The final mating position", "Checks, captures and threats first", "Every defence, not only the obvious one"],
  },
  "mate-in-3": {
    body: [
      "Three moves of yours against two replies, and each of your moves has to be forcing enough that the king can't slip out. You have to keep a small tree of lines in your head. The common ideas are a run of checks that drags the king into the open, a first-move sacrifice that opens a file or diagonal, and a decoy that walks the king into a known pattern such as a smothered or back-rank mate.",
      "The usual mistake is to see a strong attack and assume mate follows. Count the moves, and at each step ask what the defender most wants to do: run with the king, block, or give a check of their own.",
    ],
    lookFor: ["Checks that take away the defender's choices", "Sacrifices that open lines to the king", "Every branch ending in mate"],
  },
  "back-rank-mate": {
    body: [
      "A rook or queen checks the king along its first rank (the eighth for Black), and the king can't step up because its own pawns are in the way. It's the most common mate in club games, and the threat alone often ties a defender to the back rank for the whole game.",
      "Usually one rook or the queen guards the rank, and the winning move gets rid of it: a sacrifice it has to take, a check that pulls it away, or a double attack it can't meet. The defence is luft, a pawn move like h3 or g6 that gives the king a square. A castled king with no luft and one back-rank defender is worth calculating.",
    ],
    lookFor: ["Castled king, pawns unmoved", "One piece guarding the back rank", "Checks or sacrifices that pull it away"],
  },
  "smothered-mate": {
    body: [
      "A knight checks a king that can't move because its own pieces fill every square around it. Knight checks can't be blocked, so if nobody can take the knight, it's mate. It mostly happens to a castled king in the corner, hemmed in by a rook and pawns.",
      "The textbook line, Philidor's legacy: a queen check sends the king to the corner, knight checks bounce it between g8 and h8, the queen is sacrificed on g8, the rook has to take, and the knight mates on f7. Faster versions turn up in the opening, with a knight landing on f7 or d3 next to an uncastled king.",
    ],
    lookFor: ["A king with no free squares", "A knight check nobody can capture", "A queen sacrifice that fills the last square"],
  },
  fork: {
    body: [
      "One move attacks two things, and your opponent can only save one. Knights are best known for it because their jumps are easy to miss, but pawns fork pieces on a diagonal, queens fork king and rook, and in endgames even kings fork loose pieces.",
      "Forks that include a check are the strongest, since the king has to move and the other piece falls. Many fork puzzles need a move first: a sacrifice that pulls a piece onto the right square, or a trade that removes the defender of the forking square.",
    ],
    lookFor: ["Loose pieces", "Knight squares that hit the king and something else", "Trades that drag a target into place"],
  },
  pin: {
    body: [
      "A piece can't move, or shouldn't, because a more valuable piece stands behind it on the same line. Only bishops, rooks and queens pin. If the piece behind is the king, the pinned piece can't legally move at all.",
      "A pin wins material when you attack the pinned piece again (pawns are best for this), or when the pinned piece only looks like it defends something. A knight pinned to its queen doesn't really guard the square in front of it. When your own piece is pinned, you can sometimes attack or block the pinning piece with tempo.",
    ],
    lookFor: ["King or queen on a line with your bishop, rook or queen", "Pinned pieces that only seem to defend", "A pawn that can hit the pinned piece"],
  },
  skewer: {
    body: [
      "The reverse of a pin: you attack a valuable piece, it moves away, and you take the piece behind it. The classic case is a check along a rank or diagonal that wins the rook or queen behind the king.",
      "Skewers show up most in endgames, where kings are out in the open and rooks run along long files. A rook check that wins the rook behind the king decides a lot of rook endings, and in queen endings a skewer of king and queen wins on the spot. Look for two enemy pieces on one line with nothing between them and the more valuable one in front.",
    ],
    lookFor: ["Two pieces on one line, bigger one in front", "Checks along ranks and diagonals"],
  },
  "discovered-attack": {
    body: [
      "One of your pieces moves out of the way and uncovers an attack from the bishop, rook or queen behind it. The piece that moved can make a threat of its own, so your opponent has two problems and one move.",
      "A discovered check is the strongest kind: while they deal with the check, the moving piece can take a queen or land on a square that's normally defended. If it can be repeated, collecting material every move, it's called a windmill. Look for your pieces lined up behind each other pointing at the enemy king or queen, then pick the square where the front one does the most damage.",
    ],
    lookFor: ["Your piece blocking your own bishop, rook or queen", "A front-piece move that also checks or captures"],
  },
  "double-check": {
    body: [
      "Check from two pieces at once. It comes from a discovered check where the piece that moved also gives check. No single move can block or take both checkers, so the king has to move.",
      "Because the king is the only piece that can respond, the checking piece can stand on a square that's attacked several times and nothing has time to take it. That's why double checks often come after a big sacrifice, and why they lead to so many mates: the king either runs into the next check or can't move at all.",
    ],
    lookFor: ["A discovered check where the moving piece checks too", "Where the king can go afterwards", "A sacrifice that sets it up"],
  },
  sacrifice: {
    body: [
      "You give up material on purpose for something bigger: a mating attack, a new queen, more material back, or a position the other side can't hold. Puzzles tagged sacrifice have at least one move where your opponent can take something for free.",
      "Most sacrifices open a line to the king (bishop takes h7, rook lands on h8), remove the one defender holding things together, or pull a piece onto a square where a fork or mate follows. A sacrifice only works if every reply leaves you better off, including declining it, so check the replies that hurt most: captures with check, counter-threats, and ignoring the offer.",
    ],
    lookFor: ["A lone defender of a key square", "A single piece or pawn blocking the way to the king", "What happens if they don't take"],
  },
  deflection: {
    body: [
      "You force a defending piece off the square or line it guards, and whatever it was protecting falls. The move that does it is usually a check, a capture or a sacrifice the defender can't ignore.",
      "A typical case: one rook guards the back rank, you give a check only that rook can answer, and once it moves your queen mates on the back rank. Deflection goes hand in hand with overloading, because a piece with two jobs can't do both. Ask what each enemy piece is defending, and if one is defending a lot, find a forcing move that makes it choose.",
    ],
    lookFor: ["Defenders with two jobs", "A check or capture only one piece can answer", "What's left loose after it moves"],
  },
  attraction: {
    body: [
      "Also called a decoy: you force an enemy piece, often the king, onto a square where it gets hit by a fork, skewer, pin or mate. The decoy is usually a sacrifice they have to take.",
      "The familiar one is a sacrifice on f7 or h7 so the king takes, followed by a knight check that forks king and queen. To find these, picture where you'd like the enemy king or queen to stand, then look for a capture they can't refuse that puts it there. If they can safely decline, it doesn't work yet.",
    ],
    lookFor: ["A square where a fork or mate would work", "A sacrifice that drags the piece there", "Whether declining is safe"],
  },
  clearance: {
    body: [
      "You empty a square, file or diagonal so another of your pieces can use it. Often the thing in the way is your own piece: a knight blocking your bishop, or a rook sitting where the queen needs to go. Do it with a check, capture or threat so your opponent has no time to cover the line.",
      "A typical puzzle has a mating square taken up by your own piece. Moving it with check, or giving it away, lets the queen in. If a great move is illegal only because your own piece is in the way, look for clearance. The sacrifice can look silly until you see what it opens.",
    ],
    lookFor: ["Your piece blocking your best square or line", "Moving it with check or capture"],
  },
  intermezzo: {
    body: [
      "Also called a zwischenzug or in-between move. Your opponent takes and expects you to take back, but first you play a check or a bigger threat, and recapture afterwards, often with something extra.",
      "Before any recapture, yours or theirs, look at every check and every attack on the queen. If there's one, see whether playing it first changes the result. They work on defence too: an in-between check can buy the move you need to save an attacked piece.",
    ],
    lookFor: ["A check or queen attack before the obvious recapture", "Your opponent's own in-between moves"],
  },
  "quiet-move": {
    body: [
      "No check, no capture, no direct threat, and still the only move that wins. These are hard because we look at forcing moves first. When every check fails and every capture lets them off, the answer is often a calm move that takes away a square or sets up a threat they can't stop.",
      "Typical quiet moves: a king step out of a future check, a rook lift into the attack, a pawn move that cuts off the king, or a retreat that opens a line for another piece. If you've tried every forcing move, ask what your opponent wants to do next and stop it while keeping your own threats.",
    ],
    lookFor: ["Why the forcing moves almost work", "Squares the defender still needs", "Moves that make two threats"],
  },
  "trapped-piece": {
    body: [
      "A piece with no safe squares can be won just by attacking it. Bishops get stuck after grabbing a pawn on a7 or h7, queens run out of room after raiding pawns, and knights on the edge often have nowhere to go.",
      "It usually takes two steps: cut off the escape squares, then attack. One pawn push can do both. When an enemy piece is deep in your half, count its moves and where each one lands. If every square is covered, you need one more attacker.",
    ],
    lookFor: ["Pieces deep in your half with few retreats", "A pawn push that attacks and cuts off at once", "Bishops on a7 or h7, queens that grabbed a pawn"],
  },
  promotion: {
    body: [
      "Getting a pawn to the last rank, usually as a queen, sometimes as a knight, rook or bishop when that works better. A new queen usually decides the game, so these puzzles are about clearing the way: deflecting the piece that guards the promotion square, stopping a rook from getting behind the pawn, or a pawn sacrifice that lets another pawn through.",
      "Underpromote when a queen would stalemate, or when a knight gives a check or fork a queen can't. Before you promote, look at the position with the new piece on the board: can it be taken straight away, and does your opponent have a perpetual check?",
    ],
    lookFor: ["Who controls the promotion square", "A sacrifice that removes the last defender", "Stalemate and knight-promotion tricks"],
  },
  zugzwang: {
    body: [
      "German for 'compulsion to move'. The side to move would be fine if they could pass, but every legal move makes things worse. You can't pass in chess, so they have to hurt their own position.",
      "It's mostly an endgame idea. In king and pawn endings, opposition (kings facing each other one square apart) is a zugzwang: whoever has to move gives way. The winning move often looks like it does nothing, a king step to the side or a rook move that only hands over the turn. Ask what would happen if your opponent had to move right now.",
    ],
    lookFor: ["A defender with no useful moves", "Opposition and spare pawn moves", "Waiting moves"],
  },
  endgame: {
    body: [
      "Positions with little left: kings, a few pawns, a few pieces. The king becomes a fighting piece and every move counts. Small things like an outside passed pawn, a more active rook or a better king decide the game.",
      "The tactics are different from the middlegame: pawn breakthroughs, skewers on open lines, stalemate tricks, and races where you count moves to promotion. Many puzzles test technique, the one move that keeps a win or saves a draw. Bring your king up, put rooks behind passed pawns, and before a trade into a pawn ending, work out whether it's won.",
    ],
    lookFor: ["Pawn races, counted for both sides", "King activity and opposition", "Stalemate traps"],
  },
  "rook-endgame": {
    body: [
      "The most common endgame in real games. With only rooks and pawns left, details decide it: where the kings are, whether the rooks are active, and whether a passed pawn is backed up from behind.",
      "Two positions worth knowing are the Lucena (the stronger side builds a bridge with the rook to shelter the king and promote) and the Philidor (the main drawing setup, rook on the third rank). Puzzles here often turn on one tactic: a skewer that wins the rook behind the king, a check that drives the king away from its pawn, or a pawn sacrifice that deflects the defending rook. Watch your own king too, since perpetual check is always the defender's way out.",
    ],
    lookFor: ["Skewers along ranks and files", "Cutting off the defending king", "Lucena and Philidor ideas"],
  },
  "pawn-endgame": {
    body: [
      "Only kings and pawns. You can often calculate these to the end, and one wasted move can turn a win into a draw or a loss.",
      "The main ideas: opposition (with the kings one square apart, the side not to move holds the key squares), the square of the pawn (a quick check of whether the king catches a passed pawn), outside passed pawns that pull the enemy king away, and breakthroughs where pawn sacrifices make a passer that can't be stopped. Count moves to promotion for both sides before you push or take, remember a pawn on its first square can move two, and watch for stalemate.",
    ],
    lookFor: ["Opposition and key squares", "The square of a passed pawn", "Breakthroughs and exact move counts"],
  },
  beginner: {
    body: [
      "The first puzzle of every daily set, rated 950 or lower on the Lichess scale. Usually one or two moves for you: mate in one, a loose piece, a simple fork or pin. They're from real games, so the positions look like ones you'll get yourself.",
      "Before every move, look at checks, captures and threats for both sides. Every old set in the archive can be replayed without touching your streak, and each puzzle has its solution underneath. When these feel easy, puzzles 2 and 3 of each day are the next step.",
    ],
    lookFor: ["Checks, captures, threats", "Pieces nobody defends", "What your opponent's last move threatens"],
  },
};
