import { defineConfig } from '@apps-in-toss/web-framework/config';

export default defineConfig({
  // 앱인토스 콘솔에 등록한 앱 이름과 같아야 해요.
  appName: 'pink-echo',
  // 다정한 말을 목소리로 녹음하기 위해 마이크만 사용해요. (거부해도 글로 모든 기능을 쓸 수 있어요)
  permissions: [{ name: 'microphone', access: 'access' }],
  navigationBar: {
    withBackButton: true,
    withHomeButton: false,
    withTitle: true,
    theme: 'light',
  },
  webView: {
    // 앵무새 목소리 재생: 인라인 재생 허용
    allowsInlineMediaPlayback: true,
    mediaPlaybackRequiresUserAction: false,
    bounces: false,
    pullToRefreshEnabled: false,
    overScrollMode: 'never',
    allowsBackForwardNavigationGestures: false,
  },
  webBundleDir: 'dist',
});
