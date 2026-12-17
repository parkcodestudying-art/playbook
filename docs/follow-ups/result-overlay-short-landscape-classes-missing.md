# 결과 화면의 낮은 가로 화면 배치 클래스가 CSS로 만들어지지 않는다

**Symptom**: `components/game/overlays.tsx`의 `SHORT_LANDSCAPE`로 정한 낮은 가로 화면(높이 480px 이하) 배치, 곧 결과 카드의 `max-w-3xl`, `flex-row`, 그림 폭 46%가 적용되지 않는다.

**Observed evidence**: `${SHORT_LANDSCAPE}:max-w-3xl`처럼 상수에 `:클래스`를 문자열로 이어 붙여 쓴다. 개발 서버(`next dev`)가 내려 주는 CSS에서 해당 `@media` 규칙을 찾을 수 없었다. 표지 작업 중 같은 방식으로 쓴 `${PORTRAIT}:items-center` 계열 클래스도 만들어지지 않는 것을 같은 방법으로 확인했다.

**Suspected cause**: Tailwind v4는 소스 파일의 글자를 그대로 훑어 클래스를 찾는다. 변수를 이어 붙인 클래스는 완성된 글자로 파일에 없어서 찾지 못한다(미확인: 결과 화면에서 직접 비교하지는 않았다).

**What was tried**: 표지와 이야기 화면은 `app/globals.css`의 `@custom-variant`(`stacked`, `squat`, `roomy`)로 바꿔 해결했다. 결과 화면은 `cover-and-story` 스펙의 범위 밖이라 그대로 두었다.

**Proposed next step**: `overlays.tsx`의 `SHORT_LANDSCAPE`를 `@custom-variant`로 바꾸고, 568×320과 844×330에서 결과 카드가 가로로 배치되는지 브라우저에서 확인한다.
