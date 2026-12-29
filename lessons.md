# 教訓

- Claudeの内蔵ブラウザでは、公開ページのオフライン機能（Service Worker）を正しく確認できない。登録エラーが出ても、普段のChromeで確かめてから判断する。
- GitHubへの公開では、普段のメールアドレスではなく、GitHubの非公開用アドレス（`ID+ユーザー名@users.noreply.github.com`）でコミットする。
