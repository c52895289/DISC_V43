
const IMG = document.getElementById('pageImage');
const HOTSPOTS = document.getElementById('hotspots');
const STAGE = document.getElementById('stage');
const LOADING = document.getElementById('loading');
const MENU_FINGERS = document.getElementById('menuFingerOverlays');
const MINE_LAMPS = document.getElementById('mineLampOverlays');
const BGM = document.getElementById('bgm');
const CLICK = document.getElementById('clickSfx');
const BACK_CLICK = document.getElementById('backSfx');
const MUSIC = document.getElementById('musicControl');
let audioReady = false;
let musicOn = false;
let musicManuallyOff = false;

const PAGES = {
  home:{
    img:'assets/home.webp?v=43',
    alt:'DISC 增員攻心術首頁',
    spots:[
      {label:'進入 D 型老虎攻略',x:3.5,y:45.2,w:45.8,h:21.5,to:'tigerMenu'},
      {label:'進入 I 型孔雀攻略',x:50.8,y:45.2,w:45.8,h:21.5,to:'peacockMenu'},
      {label:'進入 S 型無尾熊攻略',x:3.5,y:67.5,w:45.8,h:21.5,to:'koalaMenu'},
      {label:'進入 C 型貓頭鷹攻略',x:50.8,y:67.5,w:45.8,h:21.5,to:'owlMenu'}
    ]
  },
  tigerMenu:{
    img:'assets/tiger_menu.webp?v=43',alt:'D 型老虎攻略',back:'home',
    spots:[
      {label:'老虎任務解鎖',x:2,y:29.0,w:96,h:22.5,to:'tigerMission'},
      {label:'老虎線索辨識',x:2,y:51.8,w:96,h:21.5,to:'tigerClues'},
      {label:'老虎地雷區',x:2,y:74.0,w:96,h:22.0,to:'tigerMines'}
    ]
  },
  tigerClues:{img:'assets/tiger_clues.webp?v=43',alt:'D 型老虎線索辨識',back:'tigerMenu'},
  tigerMines:{img:'assets/tiger_mines.webp?v=43',alt:'D 型老虎地雷區',back:'tigerMenu'},
  tigerMission:{img:'assets/tiger_mission.webp?v=43',alt:'D 型老虎任務解鎖',back:'tigerMenu'},

  peacockMenu:{
    img:'assets/peacock_menu.webp?v=43',alt:'I 型孔雀攻略',back:'home',
    spots:[
      {label:'孔雀任務解鎖',x:2,y:29.0,w:96,h:22.5,to:'peacockMission'},
      {label:'孔雀線索辨識',x:2,y:51.8,w:96,h:21.5,to:'peacockClues'},
      {label:'孔雀地雷區',x:2,y:74.0,w:96,h:22.0,to:'peacockMines'}
    ]
  },
  peacockClues:{img:'assets/peacock_clues.webp?v=43',alt:'I 型孔雀線索辨識',back:'peacockMenu'},
  peacockMines:{img:'assets/peacock_mines.webp?v=43',alt:'I 型孔雀地雷區',back:'peacockMenu'},
  peacockMission:{img:'assets/peacock_mission.webp?v=43',alt:'I 型孔雀任務解鎖',back:'peacockMenu'},

  koalaMenu:{
    img:'assets/koala_menu.webp?v=43',alt:'S 型無尾熊攻略',back:'home',
    spots:[
      {label:'無尾熊任務解鎖',x:2,y:29.0,w:96,h:22.5,to:'koalaMission'},
      {label:'無尾熊線索辨識',x:2,y:51.8,w:96,h:21.5,to:'koalaClues'},
      {label:'無尾熊地雷區',x:2,y:74.0,w:96,h:22.0,to:'koalaMines'}
    ]
  },
  koalaClues:{img:'assets/koala_clues.webp?v=43',alt:'S 型無尾熊線索辨識',back:'koalaMenu'},
  koalaMines:{img:'assets/koala_mines.webp?v=43',alt:'S 型無尾熊地雷區',back:'koalaMenu'},
  koalaMission:{img:'assets/koala_mission.webp?v=43',alt:'S 型無尾熊任務解鎖',back:'koalaMenu'},

  owlMenu:{
    img:'assets/owl_menu.webp?v=43',alt:'C 型貓頭鷹攻略',back:'home',
    spots:[
      {label:'貓頭鷹任務解鎖',x:2,y:29.0,w:96,h:22.5,to:'owlMission'},
      {label:'貓頭鷹線索辨識',x:2,y:51.8,w:96,h:21.5,to:'owlClues'},
      {label:'貓頭鷹地雷區',x:2,y:74.0,w:96,h:22.0,to:'owlMines'}
    ]
  },
  owlClues:{img:'assets/owl_clues.webp?v=43',alt:'C 型貓頭鷹線索辨識',back:'owlMenu'},
  owlMines:{img:'assets/owl_mines.webp?v=43',alt:'C 型貓頭鷹地雷區',back:'owlMenu'},
  owlMission:{img:'assets/owl_mission.webp?v=43',alt:'C 型貓頭鷹任務解鎖',back:'owlMenu'}
};

/* =========================
   V43 自訂網站使用追蹤
   V43 → Google Apps Script → Google Sheets
   ========================= */
const TRACKING_ENDPOINT = 'https://script.google.com/macros/s/AKfycbwE56cuQuB6jQen-d9Dhp87f9nGNhxbMbleL9roRd-scPvbfJ1jwij3JxrtOJ_-i58F/exec';

const TRACKING_PAGE_NAMES = {
  home:'首頁',
  tigerMenu:'D型攻略',
  peacockMenu:'I型攻略',
  koalaMenu:'S型攻略',
  owlMenu:'C型攻略',
  tigerMission:'D型引導增員邀約',
  tigerClues:'D型線索辨識',
  tigerMines:'D型地雷區',
  peacockMission:'I型引導增員邀約',
  peacockClues:'I型線索辨識',
  peacockMines:'I型地雷區',
  koalaMission:'S型引導增員邀約',
  koalaClues:'S型線索辨識',
  koalaMines:'S型地雷區',
  owlMission:'C型引導增員邀約',
  owlClues:'C型線索辨識',
  owlMines:'C型地雷區'
};

const TRACKING_STORAGE_KEY = 'DISC_V43_ANONYMOUS_DEVICE_ID';

function getAnonymousDeviceId(){
  try{
    let id = localStorage.getItem(TRACKING_STORAGE_KEY);
    if(!id){
      const raw = (crypto && crypto.randomUUID)
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
      id = `V43-${raw}`;
      localStorage.setItem(TRACKING_STORAGE_KEY,id);
    }
    return id;
  }catch(e){
    // 無法使用 localStorage 時仍提供匿名識別碼；不寫入任何個人資料。
    return `V43-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
}

const TRACKING_DEVICE_ID = getAnonymousDeviceId();

/* 背景 IP 縣市推估：不請求 GPS、不顯示視窗、不儲存完整 IP。
   第三方 ipwho.is 會接收訪客的公開 IP；服務失敗時保留「無法辨識」。 */
let trackingRegion = '無法辨識';
let trackingCity = '';

function discMapTaiwanRegion(city, subdivision){
  const raw = `${city || ''} ${subdivision || ''}`.toLowerCase()
    .replace(/[臺]/g, '台').replace(/[-_]/g, ' ');
  const groups = [
    ['台北', /台北|新北|基隆|宜蘭|花蓮|taipei|new taipei|keelung|yilan|ilan|hualien/],
    ['桃竹', /桃園|新竹|taoyuan|hsinchu/],
    ['中嘉', /台中|嘉義|苗栗|彰化|南投|雲林|taichung|chiayi|miaoli|changhua|nantou|yunlin/],
    ['台南', /台南|tainan/],
    ['高屏', /高雄|屏東|台東|kaohsiung|pingtung|taitung/],
    ['離島', /澎湖|金門|連江|馬祖|penghu|kinmen|lienchiang|matsu/]
  ];
  for(const [name, pattern] of groups){
    if(pattern.test(raw)) return name;
  }
  return '無法辨識';
}

async function discResolveRegion(){
  if(typeof fetch !== 'function') return;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeout = controller ? setTimeout(()=>controller.abort(), 3500) : null;
  try{
    const response = await fetch('https://ipwho.is/', {
      method:'GET',
      cache:'no-store',
      ...(controller ? {signal:controller.signal} : {})
    });
    if(!response.ok) return;
    const info = await response.json();
    if(info.success === false || String(info.country_code || '').toUpperCase() !== 'TW') return;
    const region = discMapTaiwanRegion(info.city, info.region);
    trackingRegion = region;
    trackingCity = String(info.city || info.region || '').slice(0,80);
  }catch(e){
    // 地理位置查詢失敗不影響網站互動或原本使用追蹤。
  }finally{
    if(timeout !== null) clearTimeout(timeout);
  }
}
// 非同步執行，不阻擋首頁、音效、動畫或按鈕。
discResolveRegion();


function getDeviceType(){
  const ua = navigator.userAgent || '';
  const isTablet =
    /iPad/i.test(ua) ||
    (/Android/i.test(ua) && !/Mobile/i.test(ua)) ||
    (navigator.maxTouchPoints > 1 && Math.min(screen.width,screen.height) >= 600);
  if(isTablet) return '平板';
  if(/Mobi|Android|iPhone|iPod|Windows Phone/i.test(ua)) return '手機';
  return '電腦';
}

function getTaiwanParts(date = new Date()){
  const parts = new Intl.DateTimeFormat('zh-TW',{
    timeZone:'Asia/Taipei',
    year:'numeric',month:'2-digit',day:'2-digit',
    hour:'2-digit',minute:'2-digit',second:'2-digit',
    hourCycle:'h23'
  }).formatToParts(date);
  const out={};
  parts.forEach(p=>{if(p.type!=='literal') out[p.type]=p.value;});
  return out;
}

function getReportDate(){
  const p = getTaiwanParts();
  const d = new Date(Date.UTC(Number(p.year),Number(p.month)-1,Number(p.day)));
  return `${d.getUTCFullYear()}/${String(d.getUTCMonth()+1).padStart(2,'0')}/${String(d.getUTCDate()).padStart(2,'0')}`;
}

function getLoadTime(){
  const p=getTaiwanParts();
  return `${p.hour}:${p.minute}`;
}

function formatDuration(ms){
  const totalSeconds=Math.max(0,Math.floor(ms/1000));
  const minutes=Math.floor(totalSeconds/60);
  const seconds=totalSeconds%60;
  return `${String(minutes).padStart(2,'0')}:${String(seconds).padStart(2,'0')}`;
}

let trackingPageId = null;
let trackingStartedAt = 0;
let trackingClicks = 0;
let trackingSent = false;

function startPageTracking(id){
  trackingPageId=id;
  trackingStartedAt=Date.now();
  trackingClicks=0;
  trackingSent=false;
}

function sendTrackingData(){
  if(!trackingPageId || trackingSent) return;
  trackingSent=true;

  const payload = new URLSearchParams({
    reportDate:getReportDate(),
    page:TRACKING_PAGE_NAMES[trackingPageId] || trackingPageId,
    userName:'',
    device:getDeviceType(),
    clicks:String(trackingClicks),
    loadTime:getLoadTime(),
    duration:formatDuration(Date.now()-trackingStartedAt),
    deviceId:TRACKING_DEVICE_ID,
    region:trackingRegion,
    // Apps Script 優先解析 city；此處傳六區標準名稱，避免英文縣市名稱造成辨識失敗。
    city:trackingRegion === '無法辨識' ? '' : trackingRegion
  });

  try{
    if(navigator.sendBeacon){
      const blob = new Blob([payload.toString()],{
        type:'application/x-www-form-urlencoded;charset=UTF-8'
      });
      const accepted=navigator.sendBeacon(TRACKING_ENDPOINT,blob);
      if(accepted) return;
    }
  }catch(e){}

  // Beacon 不可用時的備援；keepalive 讓離開頁面時仍有機會送出。
  try{
    fetch(TRACKING_ENDPOINT,{
      method:'POST',
      mode:'no-cors',
      headers:{'Content-Type':'application/x-www-form-urlencoded;charset=UTF-8'},
      body:payload.toString(),
      keepalive:true
    }).catch(()=>{});
  }catch(e){}
}

function endPageTracking(){
  sendTrackingData();
  trackingPageId=null;
}

function countTrackingClick(target){
  if(!trackingPageId) return;
  if(target && target.closest && target.closest('#musicControl')) return;
  if(target && target.closest && target.closest('#hotspots .hotspot')){
    trackingClicks++;
  }
}


let current = null;
let navToken = 0;
let firstLoadWaveShown = false;

function pct(v){return `${v}%`;}

function addSpot(spot, isBack=false){
  const b=document.createElement('button');
  b.type='button';
  b.className='hotspot'+(isBack?' back':'');
  b.setAttribute('aria-label',spot.label);
  b.style.left=pct(spot.x);
  b.style.top=pct(spot.y);
  b.style.width=pct(spot.w);
  b.style.height=pct(spot.h);
  b.addEventListener('click',()=>go(spot.to));
  HOTSPOTS.appendChild(b);
}

function renderSpots(page){
  HOTSPOTS.innerHTML='';
  if(page.back){
    addSpot({label:'返回上一層',x:1.5,y:.8,w:20,h:6.8,to:page.back},true);
  }
  (page.spots||[]).forEach(s=>addSpot(s));
}

function setLoading(show){
  LOADING.classList.toggle('show',show);
}

function loadImage(src, token){
  return new Promise((resolve,reject)=>{
    const im=new Image();
    im.decoding='async';
    im.onload=()=>{ if(token===navToken) resolve(); else reject(new Error('stale')); };
    im.onerror=reject;
    im.src=src;
  });
}


const MUSIC_SRC = 'audio/bgm.mp3?v=43';

const CLICK_SFX = 'audio/click.wav?v=43';
const BACK_SFX = 'audio/back.wav?v=43';

// 導航音效預先解碼成 Web Audio Buffer，點擊時直接 start()，避免 HTMLAudio 第一次播放的微小延遲。
let sfxCtx = null;
let clickBuffer = null;
let backBuffer = null;
let sfxDecodePromise = null;

function showMusicControl(){
  MUSIC.hidden=false;
}

function getSfxContext(){
  if(sfxCtx) return sfxCtx;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if(!Ctx) return null;
  try{
    sfxCtx = new Ctx();
    return sfxCtx;
  }catch(e){
    return null;
  }
}

function preloadSfx(){
  const ctx = getSfxContext();
  if(!ctx || sfxDecodePromise) return;
  sfxDecodePromise = Promise.all([
    fetch(CLICK_SFX).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)),
    fetch(BACK_SFX).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b))
  ]).then(([click, back])=>{
    clickBuffer = click;
    backBuffer = back;
  }).catch(()=>{});
}

function playBufferedSfx(buffer, fallback){
  if(!musicOn) return;
  const ctx = getSfxContext();
  if(ctx && buffer){
    try{
      if(ctx.state === 'suspended') ctx.resume().catch(()=>{});
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = buffer;
      gain.gain.value = 0.68;
      source.connect(gain);
      gain.connect(ctx.destination);
      source.start(0);
      return;
    }catch(e){}
  }
  // 若瀏覽器尚未完成 Web Audio 解碼，保留原音效作為 fallback。
  if(fallback){
    try{
      fallback.currentTime = 0;
      fallback.volume = 0.68;
      const p = fallback.play();
      if(p && typeof p.catch === 'function') p.catch(()=>{});
    }catch(e){}
  }
}

function playClickSfx(){
  playBufferedSfx(clickBuffer, CLICK);
}

function playBackSfx(){
  playBufferedSfx(backBuffer, BACK_CLICK);
}

function scheduleSfxPreload(){
  const run = ()=>preloadSfx();
  if('requestIdleCallback' in window) requestIdleCallback(run,{timeout:2400});
  else setTimeout(run,1200);
}
scheduleSfxPreload();

async function ensureMusic(autoplay=true){
  showMusicControl();
  if(!BGM.src){
    BGM.volume = 0.18;
    BGM.preload = 'none';
    BGM.autoplay = true;
    BGM.src = MUSIC_SRC;
    BGM.load();
  }
  if(autoplay){
    try{
      await BGM.play();
      audioReady=true;
      musicOn=true;
      musicManuallyOff=false;
      MUSIC.classList.remove('off');
      MUSIC.setAttribute('aria-label','關閉背景音樂');
    }catch(e){
      // 瀏覽器若封鎖有聲自動播放，不把它誤判成「使用者關閉音樂」。
      audioReady = BGM.readyState >= 2;
      if(!musicManuallyOff){
        MUSIC.classList.remove('off');
        MUSIC.setAttribute('aria-label','播放背景音樂');
      }
    }
  }
}

MUSIC.addEventListener('click',async(e)=>{
  e.stopPropagation();
  showMusicControl();
  if(BGM.paused){
    await ensureMusic(true);
  }else{
    BGM.pause();
    musicOn=false;
    musicManuallyOff=true;
    MUSIC.classList.add('off');
    MUSIC.setAttribute('aria-label','開啟背景音樂');
  }
});

// 首頁載入立即顯示音符並嘗試自動播放。
// 注意：Chrome/手機瀏覽器若禁止「有聲自動播放」，瀏覽器本身會擋住 play()；
// 此時第一次點擊頁面或音符即可立即補播。
showMusicControl();
BGM.autoplay = true;
const startMusicAfterFirstPaint = ()=>{
  window.setTimeout(()=>ensureMusic(true), 1000);
};
if('requestIdleCallback' in window) requestIdleCallback(startMusicAfterFirstPaint,{timeout:1400});
else requestAnimationFrame(startMusicAfterFirstPaint);

document.addEventListener('pointerdown',()=>{
  if(BGM.paused) ensureMusic(true);
},{once:true,passive:true});


async function go(id, push=true){
  if(!PAGES[id] || id===current) return;
  // 離開上一頁時先結算該頁的點擊與停留時間。
  if(current !== null) endPageTracking();
  const token=++navToken;
  const page=PAGES[id];
  const firstRender = current === null;

  // 先切換頁面 class 與特效，再等待大圖；如此手指／流光／警鈴在該頁開始載入時就立刻啟動。
  [...STAGE.classList].filter(c=>c.startsWith('page-')).forEach(c=>STAGE.classList.remove(c));
  STAGE.classList.remove('home-motion','home-pop-once','page-enter');
  STAGE.classList.add(`page-${id}`);
  STAGE.classList.toggle('sparkle-on',true);

  const menuMatch = id.match(/^(tiger|peacock|koala|owl)Menu$/);
  const mineMatch = id.match(/^(tiger|peacock|koala|owl)Mines$/);

  // 攻略頁手指：先指定 src、先顯示，再等主頁圖，避免動畫晚一拍。
  MENU_FINGERS.classList.toggle('show', !!menuMatch);
  if(menuMatch){
    const fingers = MENU_FINGERS.querySelectorAll('.menu-finger');
    fingers.forEach((el, i)=>{
      el.src = `assets/menu_hand_clean_${i+1}.webp?v=43`;
    });
    const heartOverlay = document.getElementById('menuHeartOverlays');
    if(heartOverlay){
      heartOverlay.querySelectorAll('.menu-heart[data-src]').forEach(el=>{
        el.setAttribute('src', el.dataset.src);
      });
    }
  }

  // 四個地雷區：主圖載入同時先把左右警鈴 overlay 放好，動畫從頁面切換瞬間開始。
  MINE_LAMPS.classList.toggle('show', !!mineMatch);
  if(mineMatch){
    const key=mineMatch[1];
    const left=MINE_LAMPS.querySelector('.mine-lamp-left');
    const right=MINE_LAMPS.querySelector('.mine-lamp-right');
    left.src=`assets/${key}_mines_left_lamp.webp?v=43`;
    right.src=`assets/${key}_mines_right_lamp.webp?v=43`;
  }

  if(id === 'home'){
    STAGE.classList.add('home-motion');
    STAGE.classList.remove('home-pop-once');
    void STAGE.offsetWidth;
    STAGE.classList.add('home-pop-once');
  }

  if(!firstRender) setLoading(true);
  try{
    if(!firstRender){
      IMG.src=page.img;
      IMG.alt=page.alt;
      await loadImage(page.img,token);
      if(token!==navToken)return;
    }else{
      IMG.src=page.img;
      IMG.alt=page.alt;
      if(!(IMG.complete && IMG.naturalWidth)) loadImage(page.img,token).catch(()=>{});
    }

    renderSpots(page);

    // 重新觸發一次頁面進場，但不重新等待 overlay 素材。
    STAGE.classList.remove('page-enter');
    void STAGE.offsetWidth;
    STAGE.classList.add('page-enter');

    if(firstRender && id === 'home' && !firstLoadWaveShown){
      firstLoadWaveShown = true;
      STAGE.classList.add('first-home-wave');
      const wave = document.getElementById('firstLoadDiscWave');
      if(wave){
        wave.classList.remove('done');
        const finish=()=>{
          wave.classList.add('done');
          STAGE.classList.remove('first-home-wave');
        };
        window.setTimeout(finish,1650);
      }
    }

    current=id;
    // 主圖與互動區建立完成後，開始計算新頁面的停留時間。
    startPageTracking(id);
    if(push) history.pushState({page:id},'',`#${id}`);
    setLoading(false);
  }catch(e){
    if(token===navToken) setLoading(false);
    console.error(e);
  }
}
window.addEventListener('popstate',()=>{
  const id=location.hash.slice(1)||'home';
  go(PAGES[id]?id:'home',false);
});

document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && current && PAGES[current]?.back) go(PAGES[current].back);
});

const first=location.hash.slice(1);
// 首屏優先：先只載入首頁；使用者第一次互動後才暖快取攻略頁素材。
const warmAssets = ()=>{
  const assets = [
    'assets/tiger_menu.webp?v=43','assets/peacock_menu.webp?v=43','assets/koala_menu.webp?v=43','assets/owl_menu.webp?v=43',
    'assets/menu_hand_clean_1.webp?v=43','assets/menu_hand_clean_2.webp?v=43','assets/menu_hand_clean_3.webp?v=43',
    'assets/menu_heart_left_glow.webp?v=43','assets/menu_heart_right_glow.webp?v=43',
    'assets/tiger_mines_left_lamp.webp?v=43','assets/tiger_mines_right_lamp.webp?v=43',
    'assets/peacock_mines_left_lamp.webp?v=43','assets/peacock_mines_right_lamp.webp?v=43',
    'assets/koala_mines_left_lamp.webp?v=43','assets/koala_mines_right_lamp.webp?v=43',
    'assets/owl_mines_left_lamp.webp?v=43','assets/owl_mines_right_lamp.webp?v=43'
  ];
  assets.forEach(src=>{ const im=new Image(); im.decoding='async'; im.src=src; });
};
const warmOnce = ()=>{
  if(window.__discWarmDone) return;
  window.__discWarmDone=true;
  if('requestIdleCallback' in window) requestIdleCallback(warmAssets,{timeout:2500});
  else setTimeout(warmAssets,1200);
};
document.addEventListener('pointerdown',warmOnce,{once:true,passive:true});
go(PAGES[first]?first:'home',false);


// 導航點擊音效：只播放極短像素音效，不停止、不降低背景音樂。
document.addEventListener('click', (ev)=>{
  const t = ev.target instanceof Element ? ev.target : null;
  if(!t) return;
  const hit = t.closest('#hotspots [data-id], #hotspots button, #hotspots a, .menu-finger-overlays [data-id], .menu-finger-overlays button, .menu-finger-overlays a');
  if(!hit) return;

  const label = (hit.getAttribute('aria-label') || hit.textContent || '').trim().toLowerCase();
  const isBack = label.includes('back') || label.includes('返回') || label.includes('上一頁') ||
                 hit.dataset.id === 'back' || hit.classList.contains('back') ||
                 hit.id === 'back' || hit.matches('[data-action="back"]');

  countTrackingClick(hit);
  if(isBack) playBackSfx();
  else playClickSfx();
}, true);


// 使用者關閉分頁、重新整理或離開網站時，送出目前頁面的最後一筆資料。
// pagehide 比 beforeunload 更適合手機瀏覽器。
window.addEventListener('pagehide',()=>{
  endPageTracking();
},{capture:true});
