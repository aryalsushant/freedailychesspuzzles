/**
 * Long-form introductions for the theme hubs. Each guide explains the motif,
 * how to spot it and what usually goes wrong, in plain language.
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
      "A mate-in-1 puzzle asks for a single move that leaves the enemy king in check with no legal way out: it cannot step to a safe square, nothing can capture the checking piece, and nothing can block the line. These are the first puzzles most players solve, but they reward a habit that matters at every level: looking at every check before anything else.",
      "Most one-move mates come from a handful of patterns. The back-rank mate lands a rook or queen on the first or eighth rank behind a wall of pawns. The queen supported by a pawn or minor piece mates on the square right in front of the king. Knights deliver smothered mates when the king is hemmed in by its own pieces, and long-range bishops finish off kings whose escape squares are already covered.",
      "When you get one wrong, it is almost always because the king had an escape square you didn't see, or a defender could capture the checking piece. Before you move, name the squares around the king and check each one.",
    ],
    lookFor: [
      "List every check, including captures with check",
      "Count the king's flight squares",
      "Ask whether the checking piece can be taken or blocked",
    ],
  },
  "mate-in-2": {
    body: [
      "In a mate in 2 you play a move, your opponent replies with their best defence, and your second move is checkmate. Whatever they choose, the mate has to follow. That forcing requirement is what makes these puzzles a good bridge from spotting patterns to real calculation.",
      "The first move is often a check that drives the king onto a worse square, or a sacrifice that removes a defender or blocks an escape route. Sometimes it is a quiet move: no check and no capture, but it covers the last flight square or threatens two different mates so the defence cannot stop both.",
      "Work backwards. Picture the mating position first, with which piece giving check, from where, and which squares need covering. Then find the move that forces your opponent into it. Before you commit, run through every reasonable reply, especially checks of your own king and captures of your key attacker. A line that mates against three defences but fails against the fourth is not a solution.",
    ],
    lookFor: [
      "Imagine the final mating picture first",
      "Prefer forcing first moves: checks, captures, threats",
      "Test every defence, not just the obvious one",
    ],
  },
  "mate-in-3": {
    body: [
      "A mate in 3 is three moves of yours against two replies from the defender, and every one of your moves has to be forcing enough that the line cannot escape. These puzzles are where calculation becomes the main skill: you need to hold a short tree of variations in your head and be sure each branch ends in mate.",
      "Typical ideas include a chain of checks that drags the king into the open, a sacrifice on the first move that opens a file or diagonal, and a decoy that pulls the king onto a square where a known pattern, such as a smothered mate or a back-rank mate, becomes possible.",
      "The most common mistake is stopping a move too early: you see a crushing attack and assume mate follows. Count the moves out loud, and at every step ask what the defender would most like to do. If the king can run, can it be caught? If a piece can block, does the block lose immediately? Three moves is short enough to check fully, so check it fully.",
    ],
    lookFor: [
      "Use checks to take away the defender's choices",
      "Look for sacrifices that open lines to the king",
      "Verify each branch ends in mate, not just a big advantage",
    ],
  },
  "back-rank-mate": {
    body: [
      "A back-rank mate happens when a rook or queen checks a king along its first rank (or eighth, for Black) and the king cannot step forward because its own pawns are in the way. It is the most common checkmate in club chess, and it decides games long before checkmate appears on the board, because the mere threat ties defenders to the back rank.",
      "The pattern is simple; the setups are not. Often the back rank is guarded by a single rook or queen, and the winning move removes or distracts that guard: a sacrifice that must be captured, a check that forces the defender off the rank, or a double attack that overloads it. Watch for rooks doubled on an open file and for queen sacrifices that leave a rook free to land with mate.",
      "On defence, the classic fix is luft: a pawn move such as h3 or g6 that gives the king a breathing square. When you see a castled king with no luft and only one defender of the back rank, start calculating.",
    ],
    lookFor: [
      "Castled king with three pawns unmoved in front",
      "A single piece guarding the back rank",
      "Sacrifices or checks that pull that guard away",
    ],
  },
  "smothered-mate": {
    body: [
      "In a smothered mate a knight gives check to a king that cannot move because every surrounding square is occupied by its own pieces. Since knight checks cannot be blocked, if the knight cannot be captured, the game is over. It most often happens to a castled king in the corner, boxed in by a rook and pawns.",
      "The textbook version, sometimes called Philidor's legacy, runs: a queen check on the diagonal drives the king into the corner, knight checks on f7 and then h6 (the second a double check) bounce it between g8 and h8, and then the queen is sacrificed on g8. The rook is forced to capture, closing the last escape square, and the knight returns to f7 with mate. Quicker versions appear in the opening, where a knight lands on f7 or d3 next to an uncastled king surrounded by its own pieces.",
      "Spotting it starts with noticing a king with no free squares. Then ask whether a knight can reach a checking square that no enemy piece covers. If something is in the way, a sacrifice may force that piece to block its own king.",
    ],
    lookFor: [
      "A king with zero free squares",
      "Knight checks the defender cannot capture",
      "Queen sacrifices that force a piece onto the last escape square",
    ],
  },
  fork: {
    body: [
      "A fork is a single move that attacks two or more targets at once. The opponent can usually save only one, so the other is lost. Knights are famous for it, because their jump attacks squares that are hard to see coming, but every piece can fork: pawns fork two pieces on a diagonal, queens fork king and rook, and even kings can attack two loose pieces in an endgame.",
      "The strongest forks include a check. When one of the targets is the king, the opponent has no time to rescue the other piece. A royal fork of king and queen is the dream, but a knight check that also hits an undefended rook is just as decisive.",
      "Many fork puzzles need a preparatory move. A sacrifice or exchange can pull a piece onto the forking square, a technique called attraction, or clear a defender away so the forking square becomes safe. If you notice two enemy pieces a knight's jump apart from the same square, look for a way to get there.",
    ],
    lookFor: [
      "Undefended pieces and pieces on the same colour or line",
      "Knight squares that hit the king and something else",
      "Exchanges that drag a target onto a forkable square",
    ],
  },
  pin: {
    body: [
      "A pin happens when a piece cannot move, or should not move, because doing so would expose a more valuable piece behind it to capture. Only long-range pieces pin: bishops along diagonals, rooks along files and ranks, and queens along either. If the piece behind is the king, the pin is absolute and the pinned piece is not allowed to move at all.",
      "Pins win material in two ways. The pinned piece can be attacked again, often by a pawn, and it cannot run away. Or the pin removes a defender: a knight pinned to its queen is no longer really guarding the square it seems to guard, so a capture there simply wins.",
      "In puzzles, watch for kings and queens on the same line as an enemy bishop, rook or queen, even with pieces in between. A single exchange can turn an innocent-looking alignment into a pin. And when your own piece is pinned, remember that the pinning piece can sometimes be attacked or blocked; breaking a pin with tempo is a common defensive resource.",
    ],
    lookFor: [
      "King or queen lined up with an enemy long-range piece",
      "Pinned defenders that only appear to guard a square",
      "Extra attackers, especially pawns, on a pinned piece",
    ],
  },
  skewer: {
    body: [
      "A skewer is a pin turned inside out. A long-range piece attacks a valuable piece, and when that piece moves out of the way, the less valuable piece behind it is captured. The classic case is a check along a rank or diagonal: the king must step aside, and the rook or queen standing behind it falls.",
      "Skewers are especially common in endgames, where kings walk into the open and rooks roam long files. A rook check that wins the enemy rook behind the king decides many rook endgames, and bishops do the same along diagonals. In queen endings, a check that skewers king and queen turns a draw into a win in one move.",
      "To find them, look for two enemy pieces on the same rank, file or diagonal with nothing in between, the more valuable one in front. If the front piece is the king, any check along that line works. If it isn't, you need the front piece to be attacked by something of lower value, or to be unable to step aside without losing something else.",
    ],
    lookFor: [
      "Two enemy pieces on one line, most valuable in front",
      "Checks along ranks and diagonals in open endgames",
      "Kings and queens sharing a line",
    ],
  },
  "discovered-attack": {
    body: [
      "A discovered attack happens when one piece moves out of the way and uncovers an attack by a piece behind it, usually a bishop, rook or queen. The moving piece is free to make its own threat at the same time, so the opponent faces two problems at once and can usually solve only one.",
      "The most powerful version is a discovered check. Because the opponent must deal with the check, the piece that moved can do almost anything: capture a queen, fork two pieces, or land on a square where it would normally be taken. Players call this a windmill when it can be repeated, collecting material on every turn.",
      "To spot a discovered attack, look for your own pieces lined up behind each other, aiming at an enemy king, queen or loose piece. The front piece is the trigger. Then ask which square it could move to with the biggest threat of its own, ideally a capture or check. On defence, be suspicious whenever an enemy piece stands between their rook or bishop and your king.",
    ],
    lookFor: [
      "Your own piece blocking your bishop, rook or queen",
      "A trigger move that also checks or captures",
      "Enemy kings and queens on the uncovered line",
    ],
  },
  "double-check": {
    body: [
      "A double check is a move that gives check with two pieces at once. It always arises from a discovered check where the moving piece also checks. Because no single move can capture or block two checking pieces, the only legal answer is to move the king. That makes it the most forcing move in chess.",
      "Double checks lead to some of the most beautiful mates. The king is often forced onto a square where the next check is mate, or it cannot move at all and the game ends at once. Famous examples include a rook moving off a file to check while the bishop behind it checks from a diagonal, with the king wedged in by its own pieces.",
      "Because the defender loses every option except a king move, double checks justify spectacular sacrifices beforehand. If you can set one up, the piece that moves can stand on a square attacked several times; it doesn't matter, since nothing has time to take it. Look for a piece in front of your rook or bishop that could also check the king when it steps away.",
    ],
    lookFor: [
      "A discovered check where the moving piece also checks",
      "King moves only: count where it can go",
      "Sacrifices that make the double check possible",
    ],
  },
  sacrifice: {
    body: [
      "A sacrifice gives up material on purpose to get something worth more: a mating attack, a promoted pawn, a forced win of bigger material, or sometimes just a position the opponent cannot hold. Puzzles tagged sacrifice involve at least one move where you hand over material your opponent can accept.",
      "Sacrifices tend to cluster around a few goals. Opening lines toward the king, as when a bishop takes on h7 or a rook lands on h8. Removing the one defender that holds everything together. Deflecting a piece from a key square, or attracting the king onto a square where a fork or mate follows. In endgames, pawn breaks that sacrifice one or two pawns to promote another are a sacrifice too.",
      "The skill is not courage, it's calculation. A sacrifice is only correct if every reasonable reply, including declining it, leaves you better off. When you consider one, write down what you are getting for the material, then check the replies that hurt the most: captures with check, counter-threats, and simply ignoring the offer.",
    ],
    lookFor: [
      "Pieces that are the only defenders of a key square",
      "Lines to the king blocked by a single pawn or piece",
      "What happens if the sacrifice is declined",
    ],
  },
  deflection: {
    body: [
      "Deflection forces a defending piece away from the square or line it is guarding. Once it's lured away, whatever it was protecting, whether a back rank, a mating square or another piece, becomes vulnerable. The deflecting move is usually a capture, a check or a sacrifice that the defender cannot ignore.",
      "A classic example: a rook guards the back rank against mate. You give a check or offer a piece that only that rook can deal with. When it moves, the back rank is open and your queen or rook mates. Another common pattern is deflecting the only defender of a pawn's promotion square, or the queen that is covering a fork.",
      "Deflection is related to overloading. A piece with two jobs cannot do both, and attacking one job often deflects it from the other. When you study a position, ask of each enemy piece: what is it defending? If the answer is a lot, look for a forcing move that makes it choose.",
    ],
    lookFor: [
      "Defenders with more than one job",
      "Checks or captures only one piece can answer",
      "What becomes undefended once that piece moves",
    ],
  },
  attraction: {
    body: [
      "Attraction, also called decoy, forces an enemy piece, very often the king, onto a particular square where it becomes a target. The square might allow a knight fork, a skewer along a diagonal, a mating net, or a pin. The decoying move is typically a sacrifice the opponent is obliged to accept.",
      "A familiar pattern: sacrifice a rook or bishop on f7 or h7 so the king has to capture, then fork king and queen with a knight check. Another is drawing the king forward with a check into the open, where a queen and rook can finish the job. In endgames, attraction can pull an enemy king in front of its own pawn or onto the same diagonal as its queen.",
      "To find attraction ideas, picture where you would like the enemy king or queen to stand. If there is a square where a known tactic works, ask whether a forcing move, usually a capture the opponent cannot refuse, could bring it there. If declining the sacrifice is a reasonable reply, the idea doesn't work yet.",
    ],
    lookFor: [
      "Squares where a fork or mate would work if the king stood there",
      "Forcing captures that bring a piece onto that square",
      "Whether the sacrifice can safely be declined",
    ],
  },
  clearance: {
    body: [
      "A clearance move empties a square, file or diagonal so another of your pieces can use it. Often the piece in the way is your own: a knight blocking your bishop's diagonal, a rook sitting on the square your queen needs. The key is to clear it with tempo, by a check, capture or threat, so your opponent has no time to fix the problem you're about to create.",
      "A typical puzzle has a mating square that is occupied by your own piece. Moving it with check, or sacrificing it, makes room for the queen to land. Another version clears a file for a rook by pushing a pawn with an attack, or opens a long diagonal by giving up the piece that blocks it.",
      "When you see a powerful move that is illegal only because one of your own pieces is standing in the way, think clearance. Ask where the blocking piece could go with the most force. A clearance sacrifice often looks absurd at first, because the piece seems to be thrown away, but what it unlocks is worth much more.",
    ],
    lookFor: [
      "Your own pieces blocking your best line or square",
      "Moving them with check or capture to gain time",
      "The follow-up that the cleared line allows",
    ],
  },
  intermezzo: {
    body: [
      "An intermezzo, also called a zwischenzug or in-between move, is an unexpected move played before the obvious reply. Your opponent captures and expects you to recapture, but first you play a check or a bigger threat, and only then take back, often in better circumstances or with extra material.",
      "Intermezzos punish automatic play. In a trade, both players usually assume the recapture is forced. But if there is a check that also attacks something, or a threat against the queen that must be answered, the whole calculation changes. They also appear in defence: when a piece is attacked, an in-between check can gain the time needed to save it.",
      "The habit that finds them is simple: before you make any recapture, or before you assume your opponent will make one, look at every check and every attack on the queen. If one exists, ask whether playing it first improves the outcome. Many puzzles in this collection start with a capture that looks like it must be answered, and the solution is something else entirely.",
    ],
    lookFor: [
      "Checks or queen attacks before an obvious recapture",
      "Whether the intermezzo improves the trade",
      "The opponent's own in-between options",
    ],
  },
  "quiet-move": {
    body: [
      "A quiet move is one that doesn't check, capture or directly threaten material, yet it is the only way to win. Quiet moves are hard precisely because our eyes look for forcing moves first. When every check fails and every capture lets the opponent off the hook, the answer is often a calm move that takes away a key square or prepares an unstoppable threat.",
      "Typical quiet moves include a king step that avoids a future check, a rook lift that brings a piece into the attack, a pawn move that cuts off the enemy king's escape, or a retreat that opens a line for another piece. In mating attacks, a quiet move often creates two threats at once, so the defender cannot parry both.",
      "If you've tried every forcing move and none works, stop and ask what your opponent wants to do next. Preventing that, while keeping your threats alive, may be the solution. These puzzles reward patience: the quiet move is usually followed by a forcing finish once the defender has run out of useful replies.",
    ],
    lookFor: [
      "Forcing moves that almost work, and why they fail",
      "Squares the defending king or pieces still need",
      "Moves that create two threats at once",
    ],
  },
  "trapped-piece": {
    body: [
      "A trapped piece has no safe squares to move to and can be won by attacking it. Bishops get trapped behind pawn chains or after grabbing a pawn on a7 or h7, queens run out of squares after raiding pawns, and knights on the rim, as the saying goes, can be dim and stuck.",
      "The winning idea is usually two steps: first take away the piece's escape squares, then attack it. A well-timed pawn push often does both at once. Sometimes the piece is not trapped yet, and the puzzle's first move closes the last door, for example by attacking a supporting piece or blocking a retreat route with check.",
      "When you see an enemy piece far from home, count its legal moves and look at where each one lands. If every retreat is covered, you only need one more attacker. Look especially at bishops and queens that have just captured something in your camp. Greedy pieces are the easiest ones to trap.",
    ],
    lookFor: [
      "Enemy pieces deep in your half with few retreats",
      "Pawn pushes that attack and cut off escape at once",
      "Bishops on a7/h7 and queens that grabbed a pawn",
    ],
  },
  promotion: {
    body: [
      "Promotion puzzles revolve around turning a pawn into a new queen, or occasionally a knight, rook or bishop when that works better. A pawn that reaches the last rank is usually decisive, so these puzzles are about clearing the path and making sure nothing can stop it.",
      "Common techniques include deflecting the piece that guards the promotion square, blocking the opponent's rook or bishop from getting behind the pawn, and breakthrough sacrifices where several pawns face each other and one is given up so another can run. Watch for promotions with check, which gain the time needed to stop counterplay.",
      "Underpromotion deserves a mention: if a queen would give stalemate, or if a knight promotion gives a fork or check that a queen could not, choose the minor piece. Before you promote, look at the position after the new piece appears. Can it be captured at once? Does the opponent have a perpetual check? Making a queen is only winning if you can keep it.",
    ],
    lookFor: [
      "Who controls the promotion square",
      "Sacrifices that deflect the last defender",
      "Stalemate and knight-promotion tricks",
    ],
  },
  zugzwang: {
    body: [
      "Zugzwang is a German word for compulsion to move. It describes a position where the side to move would be fine if it could pass, but every legal move makes its position worse. Chess does not allow passing, so a player in zugzwang has to damage their own position.",
      "Zugzwang is mostly an endgame weapon. In king and pawn endings, the opposition, where kings face each other with one square between them, is a zugzwang idea: whoever must move gives way. In other endings, a waiting move with a king or a spare pawn tempo can force the defender to abandon a key square or let a pawn through.",
      "These puzzles often have solutions that look strangely quiet. The winning move may be a king step to the side, or a rook move that changes nothing except whose turn it is. To find them, ask what the opponent's pieces are doing and what would happen if they had to move. If every move loses something, your job is to hand them the move.",
    ],
    lookFor: [
      "Positions where the defender has no useful moves",
      "King opposition and spare pawn tempi",
      "Waiting moves that keep everything else the same",
    ],
  },
  endgame: {
    body: [
      "Endgame puzzles come from positions with little material left: kings, a few pawns and a handful of pieces. With fewer pieces, the king becomes an active fighter and every tempo matters. Small advantages such as an outside passed pawn, a more active rook or a better king position become decisive.",
      "The tactics here look different from middlegame ones. Instead of sacrifices against the king, think of pawn breakthroughs, skewers along open lines, stalemate tricks, and races where you count moves to promotion. Many endgame puzzles test technique: the only move that keeps a winning position winning, or the only move that saves a draw.",
      "Good endgame habits help in every puzzle here. Activate your king, put rooks behind passed pawns, count tempi carefully in pawn races, and before every capture consider whether the resulting pawn ending is won. When you're not sure, calculate concrete lines rather than relying on general rules.",
    ],
    lookFor: [
      "Pawn races: count the moves for both sides",
      "King activity and opposition",
      "Stalemate traps and skewers on open lines",
    ],
  },
  "rook-endgame": {
    body: [
      "Rook endgames are the most common endgames in practical play, which is why so many games are decided in them. With only rooks and pawns left, the details matter: the position of each king, whether the rooks are active or passive, and whether a passed pawn is supported from behind.",
      "Useful landmarks include the Lucena position, where the stronger side builds a bridge with the rook to shelter the king and promote; the Philidor position, the main defensive setup with the rook on the third rank; and the principle that rooks belong behind passed pawns, both your own and the opponent's.",
      "Rook endgame puzzles often hinge on a single tactic: a skewer that wins the rook behind the king, a check that drives the king away from its pawn, or a pawn sacrifice that deflects the defending rook. When you solve them, look for checks from a distance, which the king cannot escape easily, and keep track of your own king's safety, since perpetual checks are a constant defensive resource.",
    ],
    lookFor: [
      "Skewers along ranks and files",
      "Cutting off the defending king",
      "Lucena and Philidor ideas",
    ],
  },
  "pawn-endgame": {
    body: [
      "Pawn endgames have only kings and pawns left. They are the most concrete endings in chess: nearly every position is either won, drawn or lost, and you can often calculate to the end. That makes them unforgiving, since a single wasted tempo can flip the result, and very rewarding to study.",
      "The key ideas are few. Opposition: when kings face each other with one square between them, the side not to move holds the key squares. The square of the pawn: a quick way to tell whether a king can catch a passed pawn. Outside passed pawns, which decoy the enemy king to one side while your king feasts on the other. And breakthroughs, where pawn sacrifices create a passed pawn that cannot be stopped.",
      "Puzzles here often need exact counting. Before you push a pawn or take one, count how many moves each side needs to promote, and remember that a pawn on its starting square can move two squares at once. Check for stalemate when the defending king is nearly boxed in.",
    ],
    lookFor: [
      "Opposition and key squares",
      "The square of a passed pawn",
      "Breakthrough sacrifices and exact tempo counts",
    ],
  },
  beginner: {
    body: [
      "Beginner puzzles are the first puzzle of every daily set, rated 950 or lower on the Lichess scale. They are short, usually one or two moves for you, and they focus on the patterns every player needs: one-move checkmates, undefended pieces, simple forks and pins.",
      "If you're new to chess puzzles, these are the place to start. Each one comes from a real game, so the positions look like positions you'll reach yourself. Solving a few a day builds the habit that improves results fastest: before every move, look at checks, captures and threats for both sides.",
      "Use the archive for practice. Every past set can be replayed without affecting your streak, and solutions sit under each puzzle when you want to check your line. Once these feel easy, move on to the second and third puzzles of each day, which step up in difficulty gradually.",
    ],
    lookFor: [
      "Checks, captures and threats, in that order",
      "Pieces that nobody defends",
      "Your opponent's last move and what it threatens",
    ],
  },
};
