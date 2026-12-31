#!/bin/sh
# Builds janggi-engine.js / janggi-engine.wasm (needs Emscripten)
set -e
mkdir -p objn
SRCS="janggi_web.cpp benchmark.cpp bitbase.cpp bitboard.cpp endgame.cpp evaluate.cpp material.cpp misc.cpp movegen.cpp movepick.cpp pawns.cpp position.cpp psqt.cpp search.cpp thread.cpp timeman.cpp tt.cpp uci.cpp ucioption.cpp tune.cpp syzygy/tbprobe.cpp nnue/evaluate_nnue.cpp nnue/features/half_ka_v2.cpp nnue/features/half_ka_v2_variants.cpp partner.cpp parser.cpp piece.cpp variant.cpp xboard.cpp"
F="-O3 -std=c++17 -DNDEBUG -DNNUE_EMBEDDING_OFF -DSINGLE_THREAD -DLARGEBOARDS -DPRECOMPUTED_MAGICS -DIS_64BIT -DUSE_POPCNT -msimd128 -msse4.1 -DUSE_SSE41 -DUSE_SSSE3 -DUSE_SSE2 -DUSE_SSE -flto"
for s in $SRCS; do echo "$s"; done | xargs -P 2 -I{} sh -c 'o=objn/$(echo {} | tr / _).o; [ "$o" -nt {} ] || emcc '"$F"' -c {} -o $o'
# uci.cpp's interactive loop reads stdin through a JS helper that this build never calls
emcc $F objn/*.o -o janggi-engine.js -s MODULARIZE=1 -s EXPORT_NAME=JanggiEngine -s ENVIRONMENT=web,worker,node \
 -s INITIAL_MEMORY=64MB -s ALLOW_MEMORY_GROWTH=1 -s MAXIMUM_MEMORY=512MB -s STACK_SIZE=8MB \
 -s EXPORTED_RUNTIME_METHODS=ccall,cwrap,FS -s FILESYSTEM=1 -s ERROR_ON_UNDEFINED_SYMBOLS=1
