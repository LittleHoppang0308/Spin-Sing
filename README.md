# Spin & Sing 🎵

누구나 노래를 등록하고, 🎲 뽑기를 누르면 등록된 노래 중 하나가 또르륵 랜덤으로 나오는 웹페이지.
서버 없이 **GitHub Pages + GitHub Issues + GitHub Actions** 만으로 무료로 동작합니다.

## 동작 방식

1. 사이트에서 **＋ 노래 등록** → 미리 채워진 GitHub 이슈 작성 창이 열림 (GitHub 로그인 필요)
2. **Submit new issue** → Actions가 이슈를 읽어 `data/songs.json`에 추가·커밋하고 이슈에 답글 후 닫음
3. 같은 워크플로가 Pages를 다시 배포 → 1~2분 뒤 사이트에 반영

중복(제목+가수)·잘못된 링크는 자동으로 거절됩니다. 노래 삭제/수정은 `data/songs.json`을 직접 고치면 됩니다.

## 최초 설정 (한 번만)

1. **Settings → Pages → Build and deployment → Source: GitHub Actions**
2. (선택) **Issues → Labels** 에 `song` 라벨 만들기 — 없어도 제목의 `[노래]`로 인식합니다.
3. **Actions** 탭에서 `Site` 워크플로를 한 번 실행(Run workflow)하거나 main에 push

사이트 주소: `https://littlehoppang0308.github.io/Spin-Sing/`

포크해서 쓸 경우 `app.js` 맨 위 `CONFIG.owner / repo`를 바꾸세요.

## 로컬 실행

```bash
python3 -m http.server 8000
```
