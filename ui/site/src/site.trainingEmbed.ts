import { Chessground } from '@lichess-org/chessground';
import { uciToMove } from '@lichess-org/chessground/util';
import { Chess, normalizeMove } from 'chessops/chess';
import { chessgroundDests } from 'chessops/compat';
import { makeFen, parseFen } from 'chessops/fen';
import { makeUci, parseUci } from 'chessops/util';

interface Opts {
  fen: FEN;
  lastMove: Uci;
  solution: Uci[];
  success: string;
  retry: string;
  continue: string;
}

export function initModule(opts: Opts) {
  const status = document.querySelector<HTMLElement>('[role=status]')!;
  const promotion = document.querySelector<HTMLElement>('.promotion')!;
  let pos = Chess.fromSetup(parseFen(opts.fen).unwrap()).unwrap();
  const color = pos.turn;
  let ply = 0;
  const ground = Chessground(document.querySelector<HTMLElement>('.cg-wrap')!, {
    orientation: color,
    coordinates: false,
    premovable: { enabled: false },
    movable: { free: false, events: { after: play } },
  });

  function render(lastMove: Uci, done = false) {
    ground.set({
      fen: makeFen(pos.toSetup()),
      turnColor: pos.turn,
      check: pos.isCheck(),
      lastMove: uciToMove(lastMove),
      movable: { color: done ? undefined : color, dests: done ? new Map() : chessgroundDests(pos) },
    });
    if (done) ground.stop();
  }

  function play(from: Key, to: Key) {
    if (ground.state.pieces.get(to)?.role === 'pawn' && (to[1] === '1' || to[1] === '8')) {
      ground.stop();
      promotion.hidden = false;
      promotion.onclick = e => {
        if (!(e.target instanceof HTMLButtonElement)) return;
        promotion.hidden = true;
        submit(from + to + e.target.value);
      };
    } else submit(from + to);
  }

  function submit(uci: Uci) {
    const move = parseUci(uci)!;
    const expected = parseUci(opts.solution[ply])!;
    const correct = makeUci(normalizeMove(pos, move)) === makeUci(normalizeMove(pos, expected));
    const next = pos.clone();
    next.play(move);
    if (!correct && !next.isCheckmate()) {
      status.textContent = opts.retry;
      render(opts.solution[ply - 1] || opts.lastMove);
      return;
    }
    pos = next;
    ply++;
    const reply = opts.solution[ply];
    if (!reply || pos.isCheckmate()) {
      status.textContent = opts.success;
      render(uci, true);
    } else {
      status.textContent = opts.continue;
      render(uci, true);
      setTimeout(() => {
        pos.play(parseUci(reply)!);
        ply++;
        render(reply);
      }, 350);
    }
  }

  render(opts.lastMove);
}
