# 분홍빛 메아리 (Pink Echo) — MVP v1.0

내가 건넨 다정함이 나에게 돌아오는 곳. Bloomier Lab의 자기자비 연습 웹앱(PWA)입니다.

매일 다정한 말을 건네 분홍빛 알을 품고, 누적 7일이 되면 아기 앵무새가 부화합니다.
앵무새는 사용자가 건넨 말을 기억했다가 앵무새 목소리로 다시 들려줍니다.

## 실행

```bash
npm install
npm run dev      # 개발 서버
npm run build    # 타입 검사 + 프로덕션 빌드 (dist/)
npm run preview  # 빌드 결과 미리보기
```

마이크는 HTTPS 또는 localhost에서만 동작합니다.

## 구조

| 경로 | 내용 |
| --- | --- |
| `src/lib/store.tsx` | 앱 상태(LocalStorage), 기록 추가·수정·삭제, 성장 로직 |
| `src/lib/db.ts` | IndexedDB — 문장 기록과 녹음 파일 |
| `src/lib/audio.ts` | 녹음(MediaRecorder), 앵무새 목소리 변환(Web Audio 피치 시프트), 재생, 효과음·배경음 |
| `src/lib/speech.ts` | 한국어 TTS(SpeechSynthesis), 선택적 음성 인식(SpeechRecognition) |
| `src/lib/voice.ts` | 기록 재생 경로 선택: 앵무새 목소리 → 원래 목소리 → TTS → 글로 보여주기 |
| `src/lib/safety.ts` | 재생 전 문장 확인(자기비난·위기 표현) |
| `src/components/` | 수채화풍 SVG 알·앵무새·둥지·꽃잎 |
| `src/screens/` | 온보딩, 홈, 입력, 부화, 따라 말하기, 보관함, 힘든 날, 설정 |

## 성장 규칙

- 다정한 말을 저장한 **날짜**를 `activeDates`에 중복 없이 추가하며, `growthStage = min(7, 활동일 수)`입니다.
- 하루에 여러 번 저장해도 하루 한 단계까지만 자랍니다. 연속일이 아니라 누적일 기준입니다.
- 오래 접속하지 않거나 기록을 지워도 단계는 줄지 않습니다. 줄어드는 경우는 "전체 데이터 삭제"뿐입니다.
- 7일째에 부화가 시작되고, 이름을 지으면 `petStage = bird`로 저장되어 부화 장면이 다시 나오지 않습니다.

## 개발 테스트 도구

주소에 `?dev=1`을 붙이면 오른쪽 아래에 `DEV` 패널이 나타납니다(일반 화면에는 보이지 않음).

- 다음 활동일 시뮬레이션
- 즉시 부화 테스트
- 앱 상태 초기화

## 미지원 환경 대응

- 마이크/녹음 불가 → 글 입력만 표시하고 이유를 안내합니다.
- 목소리 변환 실패 → 원래 목소리로 재생하고 그 사실을 표시합니다.
- 한국어 TTS 음성 없음 → 소리 대신 문장을 화면으로 보여주고 그렇게 안내합니다.
- 음성 인식은 기본으로 꺼져 있으며, 외부 전송 가능성을 안내한 뒤 설정에서 켤 수 있습니다.

이 앱은 웰니스 서비스이며 진단이나 치료를 제공하지 않습니다.

## 토스 미니앱(앱인토스) 출시

`@apps-in-toss/web-framework` 3.x 기반의 비게임 WebView 미니앱으로 구성돼 있어요.

| 파일 | 내용 |
| --- | --- |
| `apps-in-toss.config.ts` | 앱 이름(`pink-echo`), 마이크 권한, 토스 내비게이션 바, WebView 옵션, `webBundleDir: 'dist'` |
| `src/lib/toss.ts` | 토스 환경 감지, 마이크 권한 요청, 뒤로가기(`graniteEvent.backEvent`), 햅틱, 토스 저장소 백업 |

```bash
npm run dev        # 브라우저 개발. 주소에 ?toss=1 을 붙이면 devtools mock으로 토스 환경을 흉내 내요
npm run build      # 타입 검사 → vite build → ait build  → 프로젝트 루트에 pink-echo.ait 생성
npx ait token add  # 콘솔에서 발급한 배포 토큰 등록 (최초 1회)
npm run deploy     # ait deploy — pink-echo.ait 업로드
```

토스 안에서 달라지는 점

- 녹음 전에 토스 앱의 마이크 권한을 확인·요청해요. 거부해도 글로 모든 기능을 쓸 수 있어요.
- 화면 안 뒤로 버튼 대신 토스 내비게이션 바·시스템 뒤로가기를 써요. 첫 화면에서 뒤로 가면 미니앱이 닫혀요.
- 성장 상태와 글 기록은 토스 앱 저장소(`Storage`)에도 백업되고, WebView 저장소가 비면 되살려요. 녹음 파일은 기기 IndexedDB에만 있어요.
- 서비스 워커는 등록하지 않아요.
- `appName`은 앱인토스 콘솔에 등록한 이름과 같아야 해요. 다르면 `apps-in-toss.config.ts`를 고쳐 주세요.
