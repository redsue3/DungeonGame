# 황금 곳간: 자체 엔진 버전 (테스트 버전)

Unity 없이 순수 JavaScript와 Canvas2D로 만든 턴제 덱빌딩 로그라이크. 설치할 것이 없다.

## 실행

```powershell
cd game
node tools/serve.mjs
```

브라우저에서 http://localhost:5173 을 연다. 주소 뒤에 `?cls=warrior&seed=7&tier=3&floor=1` 을 붙이면 직업, 시드, 계층, 층을 골라 바로 시작한다 (직업: warrior, rogue, mage, paladin).

## 조작

| 키 | 동작 |
|---|---|
| 방향키 · WASD · 숫자패드 | 이동 (대각선은 숫자패드 7·9·1·3), 적에게 부딪히면 맨손 공격 |
| 1~8 | 카드 고르기, 이어서 칸을 누르거나 Enter(가장 가까운 적) |
| Space · Z | 한 턴 쉬기 |
| E · F | 상호작용 (계단, 상자, 제단) |
| Q | 물약 |
| X | 자동 탐색 |
| Tab · M · H | 덱 · 큰 지도 · 도움말 |
| 마우스 휠 · +/- | 확대 |

## 검사 도구

- `node tools/test-levelgen.mjs 40`: 맵 600장을 만들어 입구와 출구 사이 동선이 2개 이상인지, 못 가는 바닥이 없는지 검사한다.
- `node tools/sim.mjs 10`: 단순한 봇이 직업마다 10판씩 해 보고 어디서 죽는지 센다.
- `gallery.html`: 모든 캐릭터와 타일을 크게 보여 준다 (`?z=4&only=warrior,orc`).

## 구조

- `src/engine/`: 게임과 상관없는 엔진 (난수, 길찾기, 시야, 픽셀 페인터, 소리)
- `src/game/`: 규칙(`game.js`, `ai.js`, `levelgen.js`), 데이터(`data/`), 그림(`art/`), 화면(`view.js`, `ui.js`)
- 규칙 코드는 화면과 분리돼 있어 node에서 그대로 돌릴 수 있다.

## 수치 조정

`src/game/config.js` 한 곳에 모여 있다. 카드는 기세를 2 쓰고 기세는 턴마다 1 차므로 2턴에 카드 1장이다.

## Steam 출시 계획

같은 코드를 Electron이나 Tauri로 감싸 Windows 실행 파일을 만들고, Steamworks(업적, 클라우드 저장)는 그 위에 붙인다.
