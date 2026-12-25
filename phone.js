// 模擬の iPhone。ホーム画面、ロック画面、SNS、iPhone の確認画面を出す。
// 「もんばん」のアプリ（app.js）は、本物の Screen Time の代わりに window.PhoneLock とやりとりする。
{
  const KEY = 'tango-lock-demo-phone';
  const APPS = [
    ['Instagram', '#d6336c', '<rect x="16" y="16" width="32" height="32" rx="10" fill="none" stroke="#fff" stroke-width="4"/><circle cx="32" cy="32" r="8" fill="none" stroke="#fff" stroke-width="4"/>'],
    ['YouTube', '#e03131', '<path d="M25 19l22 13-22 13z" fill="#fff"/>'],
    ['TikTok', '#1aa39c', '<path d="M36 15v26a8 8 0 1 1-8-8M36 17q2 9 12 10" fill="none" stroke="#fff" stroke-width="5"/>'],
    ['X', '#f1f1f1', '<path d="M19 18l26 28M45 18L19 46" stroke="#1c1c1c" stroke-width="5"/>'],
  ];
  const $ = (id) => document.getElementById(id);
  const icon = (name) => { const a = APPS.find((x) => x[0] === name); return `<span class="ic"><svg viewBox="0 0 64 64"><rect width="64" height="64" fill="${a[1]}"/>${a[2]}</svg></span>`; };

  // 覚えておくこと。until は、ロックが開いている時刻の終わり
  let mem = { auth: false, items: [], until: 0 };
  try { mem = { ...mem, ...JSON.parse(localStorage.getItem(KEY)) }; } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch {} };

  // 「時間を進める」ボタンのため、時計だけを先へずらせるようにする
  const realNow = Date.now.bind(Date);
  let ahead = 0;
  Date.now = () => realNow() + ahead;

  let view = 'app'; // app / home / shield / sns
  let sns = null; // 開こうとしている SNS
  let outfit = []; // 着せかえたもんばんの絵。下から重ねる順
  let asked = false; // ロック画面のボタンからアプリを開いた印
  let handler = null;

  const open = () => mem.until > Date.now();
  const locked = (name) => mem.items.includes(name) && !open();
  const wakeApp = () => document.dispatchEvent(new Event('visibilitychange')); // アプリに戻ってきたと知らせる
  // ほかの画面にいる間は、アプリが裏にあることにする（iPhone と同じ動きになる）
  const real = Object.getOwnPropertyDescriptor(Document.prototype, 'visibilityState');
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (view === 'app' ? real.get.call(document) : 'hidden') });
  const go = (v) => { view = v; draw(); wakeApp(); };
  const minutesLeft = () => Math.max(1, Math.ceil((mem.until - Date.now()) / 60000));

  // 時間とともに変わる一文と、下の線（iPhone のホームバーの代わり。押すとホーム画面へ）
  function tick() {
    const left = $('left');
    if (left) left.textContent = view === 'home'
      ? (!mem.items.length ? '下の「もんばん」を開いて、止めるアプリを選んでみて' : open() ? `ロックが開いています。あと${minutesLeft()}分` : '暗いアプリがロック中。押してみて')
      : open() && mem.items.includes(sns) ? `あと${minutesLeft()}分` : '画面は見本です';
    $('bar').hidden = !(view === 'sns' || view === 'shield' || (view === 'app' && mem.items.length));
  }

  const SKY = [['#ffd9a0', '#e8734a', '#7a3b52'], ['#a8dadc', '#457b6d', '#1d4038'], ['#ffc6d0', '#d1495b', '#5c2338'], ['#bfe3ff', '#3a7ca5', '#16425b'], ['#f5e6a8', '#90a955', '#31572c']];
  const post = (i) => { const c = SKY[i % 5]; const x = 60 + (i * 83) % 240; return `<div class="post"><div class="who"><i style="background:${c[1]}"></i>${['ねこ日記', 'カフェめぐり', '旅の写真', '海の近く', '山あるき'][i % 5]}</div><div class="pic"><svg viewBox="0 0 360 250"><rect width="360" height="250" fill="${c[0]}"/><circle cx="${x}" cy="80" r="34" fill="#fff8"/><path d="M0 190L${x - 30} 95 200 200 280 130 360 185V250H0z" fill="${c[1]}"/><path d="M0 220q90-40 180-5t180-10v45H0z" fill="${c[2]}"/></svg></div></div>`; };

  const VIEWS = {
    app: () => '',
    home: () => {
      const d = new Date(Date.now());
      const cell = ([name]) => `<button data-open="${name}" class="${locked(name) ? 'off' : ''}" aria-label="${name}${locked(name) ? '、ロック中' : ''}">${icon(name)}${name}</button>`;
      return `<div class="scr home"><div class="clock"><b>${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}</b>${d.getMonth() + 1}月${d.getDate()}日 ${'日月火水木金土'[d.getDay()]}曜日</div>
        <div><div class="icons">${APPS.map(cell).join('')}</div><p id="left"></p></div>
        <div class="icons dock"><button data-do="app" class="${mem.items.length ? '' : 'tap'}"><span class="ic"><img src="icon.png" alt=""></span>もんばん</button></div></div>`;
    },
    shield: () => `<div class="scr shield"><div class="mid"><div class="me" role="img" aria-label="もんばん">${(outfit.length ? outfit : ['shield-icon.png']).map((u) => `<img src="${u}" alt="">`).join('')}</div><h1>おなかすいた！</h1><p>単語をくれたら、${sns}へ通すよ</p></div>
      <button class="big" data-do="feed">エサをあげて使う</button></div>`,
    sns: () => `<div class="scr sns"><header><b>${sns}</b><span id="left"></span></header><div class="feed">${[...Array(12).keys()].map((i) => post(i + APPS.findIndex((a) => a[0] === sns))).join('')}</div>
      ${open() && mem.items.includes(sns) ? `<div class="skip"><button class="big" data-do="skip">${minutesLeft()}分すぎたことにする</button></div>` : ''}</div>`,
  };
  function draw() { $('screen').innerHTML = VIEWS[view](); tick(); $('root').inert = view !== 'app'; }

  function openSns(name) { sns = name; go(locked(name) ? 'shield' : 'sns'); }
  function expire() { // 時間切れ。SNS を見ている途中でも、ロック画面に変わる
    if (!mem.until || open()) return;
    mem.until = 0; save();
    wakeApp();
    if (view === 'sns' && locked(sns)) view = 'shield';
    draw();
  }
  const DO = {
    app: () => go('app'), home: () => go('home'), sns: () => openSns(sns),
    skip: () => { ahead += mem.until - Date.now() + 500; expire(); },
    feed: () => { asked = true; go('app'); handler?.(); },
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('#phone [data-do],#phone [data-open]');
    if (!b) return;
    if (b.dataset.open) openSns(b.dataset.open); else DO[b.dataset.do]();
  });

  // buttons は React Native の Alert と同じ形
  function dialog(title, text, buttons) {
    const el = $('sheet');
    el.innerHTML = '<div class="veil"><div class="box" role="dialog" aria-modal="true"><h2></h2><p></p><div class="acts"></div></div></div>';
    el.querySelector('h2').textContent = title;
    el.querySelector('p').textContent = text || '';
    for (const b of buttons) {
      const x = document.createElement('button');
      x.textContent = b.text;
      if (b.style === 'destructive') x.className = 'bad';
      x.onclick = () => { el.innerHTML = ''; b.onPress?.(); setTimeout(draw, 400); };
      el.querySelector('.acts').append(x);
    }
    el.querySelector('button').focus();
  }

  window.PhoneLock = {
    dialog,
    status: () => ({ authorized: mem.auth, items: mem.items.map((name) => ({ name })), unlockedSec: open() ? (mem.until - Date.now()) / 1000 : 0 }),
    authorize: () => new Promise((done) => {
      const answer = (ok) => () => { mem.auth = ok; save(); done(ok); };
      dialog('“もんばん”がスクリーンタイムへのアクセスを求めています', 'iPhoneが最初に出す確認の見本です', [{ text: '許可しない', onPress: answer(false) }, { text: '続ける', onPress: answer(true) }]);
    }),
    pickApps: () => new Promise((done) => {
      const el = $('sheet');
      const on = new Set(mem.items.length ? mem.items : ['Instagram']);
      const paint = () => {
        el.innerHTML = `<div class="veil low"><div class="box" role="dialog" aria-modal="true"><h2>ロックするアプリを選ぶ</h2><p>iPhoneのアプリ選びの見本です</p>${APPS.map(([n]) => `<button class="row" role="checkbox" aria-checked="${on.has(n)}" data-n="${n}">${icon(n)}<span>${n}</span><em></em></button>`).join('')}<button class="big" data-ok ${on.size ? '' : 'disabled'}>${on.size ? `${on.size}個をロックする` : '1つ以上選んでね'}</button><button class="plain" data-no>キャンセル</button></div></div>`;
      };
      paint();
      el.onclick = (e) => {
        const b = e.target.closest('[data-n],[data-ok],[data-no]');
        if (!b) return;
        if (b.dataset.n) { if (!on.delete(b.dataset.n)) on.add(b.dataset.n); paint(); return; }
        el.onclick = null; el.innerHTML = '';
        const ok = 'ok' in b.dataset;
        done(ok ? APPS.map((a) => a[0]).filter((n) => on.has(n)).map((name) => ({ name })) : null);
      };
    }),
    setApps: (items) => {
      const first = !mem.items.length;
      mem.items = items.map((x) => x.name); save(); tick();
      if (first) setTimeout(() => dialog('ロックしました', `ホーム画面で${mem.items[0]}を押すと、もんばんが止めます。ホーム画面には、下の線を押すといつでも行けます。`, [{ text: 'あとで' }, { text: 'ホーム画面へ', onPress: () => go('home') }]), 500);
    },
    relock: () => { mem.until = 0; save(); draw(); },
    stop: () => { mem.items = []; mem.until = 0; save(); draw(); },
    unlock: (minutes) => {
      mem.until = Date.now() + minutes * 60000; save(); tick();
      // iPhone では自分で SNS に戻る。見本では、来た SNS へすぐ戻れるようにする
      if (mem.items.includes(sns)) setTimeout(() => dialog(`${minutes}分使えます`, '', [{ text: 'もんばんにいる' }, { text: `${sns}へ`, onPress: () => openSns(sns) }]), 900);
      return mem.until;
    },
    dress: (urls) => { outfit = urls; if (view === 'shield') draw(); },
    takeRequest: () => { const a = asked; asked = false; return a; },
    onRequest: (f) => { handler = f; return () => { handler = null; }; },
    share: (message) => {
      const box = () => dialog('文字で送る', message, [{ text: 'とじる' }, { text: 'コピー', onPress: () => navigator.clipboard?.writeText(message).catch(() => {}) }]);
      // 使えるスマホでは、本物の共有（LINEなど）を出す
      if (navigator.share) navigator.share({ text: message }).catch((e) => { if (e.name !== 'AbortError') box(); });
      else box();
    },
  };

  // 全画面では、時計のうしろをいまの画面と同じ色にする。iPhone は body と上の帯の色を拾って、時計のまわりをぼかす
  if (navigator.standalone) {
    document.documentElement.classList.add('full');
    // 下げたぶん、アプリに伝える画面の高さも減らす。もんばんの大きさなどが、これで決まる
    const vv = window.visualViewport;
    Object.defineProperty(window, 'visualViewport', { value: {
      get width() { return vv.width; }, get scale() { return vv.scale; },
      get height() { return vv.height - parseFloat(getComputedStyle($('root')).marginTop) / vv.scale; },
      addEventListener: vv.addEventListener.bind(vv), removeEventListener: vv.removeEventListener.bind(vv),
    } });
    let was = '';
    let due = false;
    const paint = () => {
      due = false;
      const box = $('root').getBoundingClientRect();
      // 画面いっぱいに広がっている背景のうち、いちばん手前
      const full = (el) => { const b = el.getBoundingClientRect(); return b.width >= box.width && b.height > box.height * 0.7 && b.top <= box.top + 1; };
      const color = (el) => getComputedStyle(el).backgroundColor;
      const el = view === 'app' ? [...$('root').querySelectorAll('div')].filter((x) => /^rgb\(/.test(color(x)) && full(x)).pop() : document.querySelector('.scr');
      if (!el) return;
      const dim = document.querySelector('.veil') ? 0.47 : 1; // 確認画面が出ている間は、うしろと同じだけ暗く
      const now = `rgb(${color(el).match(/\d+/g).slice(0, 3).map((n) => Math.round(n * dim)).join(',')})`;
      if (now === was) return;
      was = now;
      document.body.style.backgroundColor = $('top').style.backgroundColor = now;
      document.querySelector('meta[name=theme-color]')?.setAttribute('content', now);
    };
    new MutationObserver(() => { if (!due) { due = true; requestAnimationFrame(paint); } })
      .observe($('frame'), { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style'] });
  }

  draw();
  setInterval(() => { expire(); tick(); }, 1000);
}
