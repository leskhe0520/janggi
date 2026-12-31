// Single-threaded web entry point for Fairy-Stockfish (GPL-3.0-or-later).
// Exposes jg_init / jg_cmd (UCI subset, "go" runs synchronously) / jg_state (janggi rules as JSON).
#include <emscripten.h>
#include <iostream>
#include <sstream>
#include "bitboard.h"
#include "endgame.h"
#include "evaluate.h"
#include "movegen.h"
#include "piece.h"
#include "position.h"
#include "psqt.h"
#include "search.h"
#include "syzygy/tbprobe.h"
#include "thread.h"
#include "tt.h"
#include "uci.h"
#include "variant.h"
using namespace Stockfish;

static Position pos;
static StateListPtr states;
static std::string out;

static const Variant* cur() { return variants.find(Options["UCI_Variant"])->second; }

static void setup(std::istringstream& is) {
  std::string t, fen;
  is >> t;
  if (t == "startpos") { fen = cur()->startFen; is >> t; }
  else while (is >> t && t != "moves") fen += t + " ";
  states = StateListPtr(new std::deque<StateInfo>(1));
  pos.set(cur(), fen, false, &states->back(), Threads.main());
  Move m;
  while (is >> t && (m = UCI::to_move(pos, t)) != MOVE_NONE) {
    states->emplace_back();
    pos.do_move(m, states->back());
  }
}

extern "C" {
EMSCRIPTEN_KEEPALIVE void jg_init() {
  pieceMap.init();
  variants.init();
  UCI::init(Options);
  Tune::init();
  PSQT::init(variants.find(Options["UCI_Variant"])->second);
  Bitboards::init();
  Position::init();
  Bitbases::init();
  Endgames::init();
  Threads.set(1);
  Search::clear();
  Options["Use NNUE"] = std::string("false");
  Options["UCI_Variant"] = std::string("janggimodern");
}

EMSCRIPTEN_KEEPALIVE void jg_cmd(const char* s) {
  std::istringstream is(s);
  std::string t, name, value;
  is >> t;
  if (t == "setoption") {
    is >> t;
    while (is >> t && t != "value") name += (name.empty() ? "" : " ") + t;
    while (is >> t) value += (value.empty() ? "" : " ") + t;
    if (Options.count(name)) Options[name] = value;
  }
  else if (t == "ucinewgame") Search::clear();
  else if (t == "position") setup(is);
  else if (t == "go") {
    Search::LimitsType l;
    l.startTime = now();
    while (is >> t)
      if (t == "depth") is >> l.depth;
      else if (t == "nodes") is >> l.nodes;
      else if (t == "movetime") is >> l.movetime;
    if (!l.depth && !l.nodes && !l.movetime) l.depth = 8;   // never search without a limit
    Threads.start_thinking(pos, states, l, false);
  }
}

// Rules snapshot of the position last set with "position ..."
EMSCRIPTEN_KEEPALIVE const char* jg_state() {
  std::ostringstream o;
  o << "{\"fen\":\"" << pos.fen() << "\",\"check\":" << (pos.checkers() ? 1 : 0)
    << ",\"bikjang\":" << (pos.bikjang() ? 1 : 0) << ",\"rule50\":" << pos.rule50_count() << ",\"moves\":[";
  int n = 0;
  std::string banned;
  for (const auto& m : MoveList<LEGAL>(pos)) {
    std::string u = '"' + UCI::move(pos, m) + '"';
    o << (n++ ? "," : "") << u;
    // Moves that lose at once by the repetition rules: the interface refuses them
    StateInfo st;
    Value w = VALUE_DRAW;
    pos.do_move(m, st);
    if (!pos.is_immediate_game_end(w) && pos.is_optional_game_end(w) && w > 0
        && pos.rule50_count() < 2 * pos.n_move_rule())
      banned += (banned.empty() ? "" : ",") + u;
    pos.undo_move(m);
  }
  Value v = VALUE_DRAW;
  std::string why;
  if (pos.is_immediate_game_end(v)) why = "agree";
  else if (!n) { v = pos.checkers() ? -VALUE_MATE : VALUE_DRAW; why = "mate"; }
  else if (pos.is_optional_game_end(v)) why = "repeat";
  o << "],\"banned\":[" << banned;
  int r = why.empty() || v == VALUE_DRAW ? 0 : (v > 0) == (pos.side_to_move() == WHITE) ? 1 : -1;
  o << "],\"over\":\"" << why << "\",\"result\":" << r << "}";
  out = o.str();
  return out.c_str();
}
}
