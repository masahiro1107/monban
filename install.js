// ブラウザで開いた人に、最初の1回だけ、アプリのように全画面で開く方法を伝える。
// ホーム画面から開いたときは記録が別になるので、始める前に出す
{
  const iphone = /iPhone|iPad/.test(navigator.userAgent);
  const full = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  let seen = true;
  try { seen = localStorage.getItem('monban-install'); localStorage.setItem('monban-install', '1'); } catch {}
  if (iphone && !full && !seen) {
    window.PhoneLock.dialog('アプリのように開けます', 'Safariで開いて、共有ボタンから「ホーム画面に追加」を押してください。ホーム画面の「もんばん」から開くと、画面いっぱいになります。', [{ text: 'このまま試す' }]);
  }
}
