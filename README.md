# 한국 장기

브라우저에서 두는 장기 게임입니다. 수읽기는 Fairy-Stockfish를 WebAssembly로 빌드해 기기 안에서 합니다. 서버가 필요 없습니다.

- `docs/`: 완성본. GitHub Pages로 열면 휴대폰에 앱처럼 설치되고 인터넷 없이도 됩니다. `janggi-net.bin`은 장기용 신경망입니다.
- `web/`: 화면(`page.html`)과 게임 코드(`app.js`)
- `engine/`: 빌드된 엔진, 수정 내용(`single-thread.patch`), 진입점(`janggi_web.cpp`), 빌드 스크립트
- 복기 설명은 엔진 수순을 규칙대로 따라가 확인된 사실만 문장으로 만듭니다(`app.js`의 `explain`).
- `web/kibo.js`: 기보 파일(.gib 등) 읽기와 기보함
- `web/lessons.js`, `web/lessons2.js`, `web/lessons3.js`: 강의 52편(규칙, 기본기, 초반, 전술, 종반, 포진 심화, 접장기, 실전 해설, 시험). `node tools/check_lessons.js`가 모든 장면을 엔진으로 검사합니다.
- `web/study.js`: 강의 재생, 박보장기, 내 실수 문제, 약점 통계, 코치, 시계, 포진 도우미
- `web/talk.js`, `web/i18n/`: 한국어, 영어, 일본어, 중국어(간체). 처음에는 시스템 언어를 따르고, 없는 언어면 영어로 엽니다. 짧은 말은 `ui.js`, 강의는 `lessons.*.txt`, 형세와 이유 설명문은 `talk.js`에 언어마다 따로 씁니다. `node tools/check_i18n.js`가 빠진 번역을 찾습니다.
- `web/shell.js`: 화면 이동(홈, 대국, 배우기, 문제, 기보함, 내 기록), 상대 열 명, 설정, 첫 사용 안내
- `web/home.js`: 홈 화면, 복기 총평, 판 꾸미기, 백업
- `web/assets/`: 글꼴과 대표 그림. 제목 글꼴은 `tools/fonts.py`로 쓰는 글자만 남깁니다. Pretendard, 고운바탕, Noto Serif JP, Noto Serif SC는 SIL OFL입니다.
- `art/scene.c`, `art/scene.py`: 대표 그림을 빛 추적으로 그립니다.
- `web/data.json`: 포진 책, 외통 문제, 전술 문제. 모두 엔진끼리 둔 판에서 만들었고 인터넷 기보는 쓰지 않았습니다. 만드는 차례는 다음과 같습니다.
  1. `tools/selfplay.js`로 판을 만들고 합칩니다(`CORPUS`에 파일 경로).
  2. `tools/mine.js`(외통), `tools/tactics.js`(전술), `tools/book.js`(포진)로 뽑습니다.
  3. `tools/pack.js`, `tools/pack_tac.js`, `tools/book.js pack`이 다시 검증해 넣습니다.
- `tools/calib.js`: 난이도 단계끼리 대국시켜 간격을 잽니다. 실력 점수의 기준값(`study.js`의 `RL`)이 여기서 나왔습니다.
- `tests/run.py`: 화면 크기 열 가지, 자판, 엔진 고장, 강의, 문제, 시계, 인터넷 끊김, 네 언어의 모든 화면과 강의, 대국부터 복기와 백업까지 브라우저로 시험합니다. 올릴 때마다 GitHub에서 자동으로 돕니다.
- `web/privacy.html`: 개인정보 처리방침과 이용 안내
- `art/`: 판과 알 그림. `render_art.py <글꼴 폴더>`로 다시 만듭니다. 글자는 Yuji Boku, Yuji Syuku, Gowun Batang(SIL OFL) 글꼴로 새겼습니다.
- `python3 build.py`: `web/`와 `engine/`을 `docs/index.html`로 합칩니다.

## 라이선스

GPL-3.0. 엔진 원본: https://github.com/fairy-stockfish/fairy-stockfish.wasm
장기용 신경망 `janggi-9991472750de.nnue`: https://github.com/fairy-stockfish/Fairy-Stockfish-NNUE (GPL-3.0)
