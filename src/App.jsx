
import { useState } from "react";
import "./App.css";

// CHECK IF AN ARROW IS BLOCKED
function isBlocked(arrow, arrows) {
  return arrows.some((other) => {
    if (other.id === arrow.id) return false;

    if (arrow.dir === "right")
      return other.row === arrow.row && other.col > arrow.col;

    if (arrow.dir === "left")
      return other.row === arrow.row && other.col < arrow.col;

    if (arrow.dir === "up")
      return other.col === arrow.col && other.row < arrow.row;

    if (arrow.dir === "down")
      return other.col === arrow.col && other.row > arrow.row;

    return false;
  });
}

// CHECK WHETHER THE PUZZLE IS SOLVABLE
function isSolvable(arrows) {
  let remaining = [...arrows];

  while (remaining.length > 0) {
    const movable = remaining.filter(
      (arrow) => !isBlocked(arrow, remaining)
    );

    if (movable.length === 0) return false;

    const ids = new Set(movable.map((a) => a.id));
    remaining = remaining.filter((a) => !ids.has(a.id));
  }

  return true;
}

// SEEDED RANDOM GENERATOR
function createRandom(seed) {
  let value = seed >>> 0;

  return function () {
    value = (value + 0x6D2B79F5) | 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// GENERATE ENDLESS LEVELS
function generateLevel(level) {
  const size = 4 + Math.floor((level - 1) / 5);
  const count = Math.min(size * size, 5 + level);
  const directions = ["up", "down", "left", "right"];
  const random = createRandom(level * 987654321);

  for (let attempt = 0; attempt < 1000; attempt++) {
    const positions = Array.from(
      { length: size * size },
      (_, i) => i
    );

    for (let i = positions.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [positions[i], positions[j]] = [positions[j], positions[i]];
    }

    const arrows = positions.slice(0, count).map((position, i) => ({
      id: i + 1,
      row: Math.floor(position / size),
      col: position % size,
      dir: directions[Math.floor(random() * 4)],
    }));

    if (isSolvable(arrows)) return arrows;
  }

  // SAFE FALLBACK
  const positions = Array.from(
    { length: size * size },
    (_, i) => i
  );

  for (let i = positions.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }

  const rowDirections = Array.from(
    { length: size },
    () => random() < 0.5 ? "left" : "right"
  );

  return positions.slice(0, count).map((position, i) => ({
    id: i + 1,
    row: Math.floor(position / size),
    col: position % size,
    dir: rowDirections[Math.floor(position / size)],
  }));
}

function App() {
  const [level, setLevel] = useState(1);
  const [arrows, setArrows] = useState(() => generateLevel(1));
  const [movingId, setMovingId] = useState(null);
  const [moves, setMoves] = useState(0);
  const [lives, setLives] = useState(3);
  const [gameOver, setGameOver] = useState(false);

  const boardSize = 4 + Math.floor((level - 1) / 5);

  // MOVE AN ARROW
  function moveArrow(id) {
    if (movingId !== null || gameOver) return;

    const arrow = arrows.find((a) => a.id === id);
    if (!arrow) return;

    // LOSE ONE LIFE IF BLOCKED
    if (isBlocked(arrow, arrows)) {
      setLives((prev) => {
        if (prev <= 1) setGameOver(true);
        return prev - 1;
      });
      return;
    }

    // MOVE THE ARROW OUTSIDE THE BOARD
    setMovingId(id);
    setMoves((prev) => prev + 1);

    setTimeout(() => {
      setArrows((prev) => prev.filter((a) => a.id !== id));
      setMovingId(null);
    }, 350);
  }

  // NEXT LEVEL
  function nextLevel() {
    const newLevel = level + 1;

    setLevel(newLevel);
    setArrows(generateLevel(newLevel));
    setMoves(0);
    setLives(3);
    setGameOver(false);
    setMovingId(null);
  }

  // RESTART LEVEL
  function restart() {
    if (movingId !== null) return;

    setArrows(generateLevel(level));
    setMoves(0);
    setLives(3);
    setGameOver(false);
  }

  return (
    <main className="game">
      <h1>ARROW ESCAPE</h1>

      <p className="subtitle">
        Clear the board. Find your way out!
      </p>

      {/* GAME STATISTICS */}
      <div className="stats">
        <div>
          LEVEL
          <strong>{level}</strong>
        </div>

        <div>
          ARROWS
          <strong>{arrows.length}</strong>
        </div>

        <div>
          MOVES
          <strong>{moves}</strong>
        </div>

        <div>
          LIVES
          <strong>{"❤️".repeat(lives) || "💔"}</strong>
        </div>
      </div>

      {/* GAME BOARD */}
      <div
        className="board"
        style={{
          gridTemplateColumns: `repeat(${boardSize}, minmax(0, 1fr))`,
        }}
      >
        {Array.from(
          { length: boardSize * boardSize },
          (_, i) => {
            const row = Math.floor(i / boardSize);
            const col = i % boardSize;

            const arrow = arrows.find(
              (a) => a.row === row && a.col === col
            );

            return (
              <div className="cell" key={i}>
                {arrow && (
                  <button
                    className={`arrow ${
                      movingId === arrow.id
                        ? `moving-${arrow.dir}`
                        : ""
                    }`}
                    onClick={() => moveArrow(arrow.id)}
                    disabled={movingId !== null || gameOver}
                    aria-label={`${arrow.dir} arrow`}
                  >
                    {arrow.dir === "up" && "↑"}
                    {arrow.dir === "down" && "↓"}
                    {arrow.dir === "left" && "←"}
                    {arrow.dir === "right" && "→"}
                  </button>
                )}
              </div>
            );
          }
        )}
      </div>

      {/* GAME OVER / LEVEL COMPLETE */}
      {gameOver ? (
        <div className="level-complete">
          <h2>GAME OVER!</h2>
          <p>You lost all your lives. Try again!</p>

          <button className="restart" onClick={restart}>
            TRY AGAIN
          </button>
        </div>
      ) : arrows.length === 0 ? (
        <div className="level-complete">
          <h2>LEVEL {level} COMPLETED!</h2>
          <p>Great job! Ready for the next challenge?</p>

          <button className="restart" onClick={nextLevel}>
            NEXT LEVEL →
          </button>
        </div>
      ) : (
        <p className="instruction">
          Tap an arrow to move it outside the board.
        </p>
      )}

      {/* RESTART BUTTON */}
      <button
        className="restart"
        onClick={restart}
        disabled={movingId !== null}
      >
        RESTART LEVEL
      </button>
    </main>
  );
}

export default App;
