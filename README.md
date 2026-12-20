# 서우의 반짝 학습플래너 🌟

초등 저학년 서우의 공부·습관·용돈·독서·방 꾸미기를 한 곳에서 관리하는 단일 HTML 학습 플래너예요.

- **공개 주소**: https://shinyjin0-dev.github.io/seowoo-planner/
- **파일**: `index.html` 하나로 동작해요. 인라인 SVG와 시스템 폰트만 사용하고, 실시간 동기화용 Firebase v10 compat CDN(`firebase-app-compat.js`, `firebase-firestore-compat.js`)만 불러와요 (네트워크가 없거나 CDN 로드에 실패해도 앱은 localStorage만으로 그대로 동작해요).
- **저장·실시간 동기화**: 모든 기록은 즉시 이 기기의 `localStorage`(`seowoo-planner-v2`)에 저장되고, 온라인일 때 250ms 디바운스로 Firestore `planners/seowoo-main` 문서에 올라가 폰↔태블릿에 `onSnapshot`으로 실시간 반영돼요. 오프라인이 되면 이 기기에만 저장했다가 다시 연결되면 자동으로 맞춰져요. (Firestore 보안 규칙에서 `planners/{docId}` 읽기/쓰기가 허용되어 있어야 동기화돼요.)
- **서우 전용 모드**: 주소 뒤에 `?mode=child` (또는 `?kid=1`)를 붙여 열면 서우 모드로 고정되고 상단의 모드 전환 버튼(엄마 모드)이 숨겨져요. 비밀번호 잠금과 동기화는 똑같이 동작해요.
- **가족 비밀번호 잠금**: 처음 열면 가족 비밀번호 4자리 잠금 화면이 나오고, 한 번 풀면 같은 기기에서는 기억해요. 상단의 `🔒 잠금` 버튼으로 다시 잠글 수 있어요.
- **비밀번호 바꾸기**: `index.html` 안의 `LOCK_PIN` 값을 바꿔요.
- **배포**: GitHub Pages가 `gh-pages` 브랜치 루트에서 배포돼요. 수정한 뒤에는 `main`과 `gh-pages` 브랜치를 모두 업데이트해 주세요(`git push origin main:gh-pages`).

## 화면 구성
- **🧒 서우 모드**: 오늘 미션 · 100원 미션 · 서재 · 용돈기입장 · 서우 방
- **👩‍👧 엄마 모드**: 목표 분량 역산기 · 로드맵/진도표 · 완북 · 주간 루틴 · 교재 목록 편집 · 상점 편집 · 용돈 설정 · 서재
