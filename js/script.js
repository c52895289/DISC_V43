
const INITIAL_COVER = document.getElementById('pageImage');
let IMG = INITIAL_COVER;
const HOTSPOTS = document.getElementById('hotspots');
const STAGE = document.getElementById('stage');
const LOADING = document.getElementById('loading');

function updateHomeArtwork(){
  STAGE.style.setProperty('--home-art', `url("${IMG.currentSrc || IMG.src}")`);
}
const BGM = document.getElementById('bgm');
const CLICK = document.getElementById('clickSfx');
const BACK_CLICK = document.getElementById('backSfx');
const MUSIC = document.getElementById('musicControl');
const PREPARE_PAGES = document.getElementById('preparePages');
// Keep this name in sync with the artwork cache in sw.js.
const ARTWORK_CACHE = 'disc-v43-images-1';
const preparedImages = new Set();
let preparingPages = false;
let musicOn = false;
let musicStarting = false;

const HOME = '01';
const MOBILE_ARTWORK = matchMedia('(max-width: 600px)').matches;
const REPLACEMENT_ART = new Set(['04', '05', '20']);

function spot(label, x, y, w, h, to){
  return {label, x, y, w, h, to};
}

function page(number, alt, back, spots = []){
  const artwork = REPLACEMENT_ART.has(number) ? `${number}N` : number;
  const variant = MOBILE_ARTWORK && number !== HOME ? '-768' : '';
  const img = `assets/hd/${artwork}${variant}.webp` + (number === '04' || number === '05' ? '?v=73' : '');
  const preview = variant ? `assets/hd/${artwork}-480.webp` : img;
  return {img, preview, alt, back, spots};
}

const PAGES = {
  '01': page('01', 'DISC 增員攻心術首頁選單', null, [
    spot('增員邀約話術', 2.4, 45.8, 47.1, 23.4, '02'),
    spot('四型線索辨識', 50.8, 45.8, 47.1, 23.4, '03/clues'),
    spot('四型地雷', 2.4, 70, 47.1, 23.4, '03/mines'),
    spot('卓越贏家班開班時間', 50.8, 70, 47.1, 23.4, '20')
  ]),
  '02': page('02', '請選擇邀約切入主題', HOME, [
    spot('DISC轉職族群篇', 2, 19.4, 96, 31.4, '03/career'),
    spot('DISC六大面向篇', 2, 52.2, 96, 31.1, '03/aspects')
  ]),
  '20': page('20', '卓越贏家班開班時間', HOME)
};

const DISC_TYPES = [
  {label:'D 型老虎', x:2.1, y:16.4},
  {label:'I 型孔雀', x:50.6, y:16.4},
  {label:'S 型無尾熊', x:2.1, y:51.7},
  {label:'C 型貓頭鷹', x:50.6, y:51.7}
];

const TOPICS = [
  {id:'career', from:'02', title:'DISC轉職族群篇', start:4},
  {id:'aspects', from:'02', title:'DISC六大面向篇', start:8},
  {id:'clues', from:HOME, title:'四型線索辨識', start:12},
  {id:'mines', from:HOME, title:'四型地雷', start:16}
];

for(const {id, from, title, start} of TOPICS){
  const menu = `03/${id}`;
  const choices = DISC_TYPES.map(({label, x, y}, index)=>{
    const number = String(start + index).padStart(2, '0');
    PAGES[number] = page(number, `${title}：${label}`, menu);
    return spot(label, x, y, 47.3, 34.4, number);
  });
  PAGES[menu] = page('03', `${title}：請選擇 DISC 類型`, from, choices);
}

// DISC_V43 沿用正式使用追蹤與六大地區分類。
const TRACKING_ENDPOINT = 'https://script.google.com/macros/s/AKfycbwE56cuQuB6jQen-d9Dhp87f9nGNhxbMbleL9roRd-scPvbfJ1jwij3JxrtOJ_-i58F/exec';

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
    page:trackingPageId === HOME ? '首頁' : PAGES[trackingPageId].alt,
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
let homeIntroSeen = false;
let navToken = 0;

function pct(v){return `${v}%`;}

function addSpot(spot){
  const b=document.createElement('button');
  b.type='button';
  b.className='hotspot';
  b.setAttribute('aria-label',spot.label);
  b.style.left=pct(spot.x);
  b.style.top=pct(spot.y);
  b.style.width=pct(spot.w);
  b.style.height=pct(spot.h);
  b.addEventListener('pointerenter', event=>{ if (event.pointerType === 'mouse') prefetchPage(spot.to); });
  b.addEventListener('focus', ()=>{ if (b.matches(':focus-visible')) prefetchPage(spot.to); });
  b.addEventListener('pointerdown',event=>{
    if (event.isPrimary && event.button === 0) loadImage(PAGES[spot.to].preview).catch(()=>{});
  });
  b.addEventListener('click',()=>go(spot.to));
  HOTSPOTS.appendChild(b);
}

function renderSpots(page){
  HOTSPOTS.innerHTML='';
  if(page.back){
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'hotspot back';
    back.setAttribute('aria-label', '返回上一層');
    const arrow = document.createElement('span');
    arrow.className = 'back-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '‹';
    back.append(arrow, 'BACK');
    back.addEventListener('click', ()=>go(page.back));
    HOTSPOTS.appendChild(back);
  }
  (page.spots||[]).forEach(s=>addSpot(s));
  if(page.back){
    const home = document.createElement('button');
    home.type = 'button';
    home.className = 'hotspot return-home';
    home.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 11 9-8 9 8M6 9v12h4v-6h4v6h4V9"/></svg>回到首頁';
    home.addEventListener('click', ()=>go(HOME));
    HOTSPOTS.appendChild(home);
  }
}

function setLoading(show){
  LOADING.classList.toggle('show',show);
}

// Retain a few decoded pages so returning to a menu can reuse the same image.
const pageImages = new Map();
const MAX_CACHED_IMAGES = 5;

function loadImage(src, priority = 'high'){
  let entry = pageImages.get(src);
  if (entry) {
    if (priority === 'high') entry.image.fetchPriority = 'high';
    pageImages.delete(src);
    pageImages.set(src, entry);
    return entry.ready;
  }

  const image = PAGES[HOME].img === src ? INITIAL_COVER : new Image();
  image.decoding = 'async';
  image.fetchPriority = priority;
  if (image.getAttribute('src') !== src) image.src = src;

  entry = {image, ready: image.decode().then(()=>image)};
  pageImages.set(src, entry);
  entry.ready.catch(()=>{
    if (pageImages.get(src) === entry) pageImages.delete(src);
  });
  if (pageImages.size > MAX_CACHED_IMAGES) pageImages.delete(pageImages.keys().next().value);
  return entry.ready;
}

function prefetchPage(id){
  const connection = navigator.connection;
  if (connection?.saveData || /^(slow-)?2g$|^3g$/.test(connection?.effectiveType ?? '')) return;
  loadImage(PAGES[id].preview, 'low').catch(()=>{});
}

function scheduleNextImages(page, token){
  if (current === HOME || preparingPages) return;
  const connection = navigator.connection;
  if (connection?.saveData || /^(slow-)?2g$/.test(connection?.effectiveType ?? '')) return;

  const candidates = [...new Set(page.spots.map(spot=>PAGES[spot.to].preview))];
  const limit = connection?.effectiveType === '4g' && connection.downlink >= 10 ? candidates.length : 1;
  if (!limit) return;

  setTimeout(async()=>{
    for (const src of candidates.slice(0, limit)) {
      if (token !== navToken || musicStarting || document.hidden) return;
      await loadImage(src, 'low').catch(()=>{});
    }
  }, 350);
}

const CLICK_SFX = 'audio/click.wav?v=43';
const BACK_SFX = 'audio/back.wav?v=43';

// 導航音效預先解碼成 Web Audio Buffer，點擊時直接 start()，避免 HTMLAudio 第一次播放的微小延遲。
let sfxCtx = null;
let clickBuffer = null;
let backBuffer = null;
let sfxDecodePromise = null;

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

MUSIC.addEventListener('click',async(e)=>{
  e.stopPropagation();
  if (musicStarting) return;

  if (BGM.paused) {
    musicStarting = true;
    MUSIC.setAttribute('aria-busy', 'true');
    MUSIC.setAttribute('aria-label', '背景音樂載入中');
    try {
      // Invoke play within the user's click, before awaiting any network work.
      await BGM.play();
      preloadSfx();
    } catch (error) {
      console.warn('背景音樂無法播放', error);
    } finally {
      musicStarting = false;
      MUSIC.removeAttribute('aria-busy');
    }
  } else {
    BGM.pause();
  }

  musicOn = !BGM.paused;
  MUSIC.classList.toggle('off', !musicOn);
  MUSIC.setAttribute('aria-label', musicOn ? '關閉背景音樂' : '開啟背景音樂');
});

function showPageImage(image, alt){
  if (image !== IMG) {
    image.id = IMG.id;
    image.className = IMG.className;
    image.draggable = false;
    image.alt = alt;
    IMG.replaceWith(image);
    IMG = image;
  } else {
    IMG.alt = alt;
  }
}

async function go(id, push = true){
  const token = ++navToken;
  if(id === current){
    setLoading(false);
    return;
  }
  const page = PAGES[id];
  try{
    setLoading(current !== null || id !== HOME);
    const initialHome = current === null && id === HOME;
    const source = pageImages.has(page.img) || preparedImages.has(page.img) ? page.img : page.preview;
    const image = initialHome ? INITIAL_COVER : await loadImage(source).catch(error => {
      if (source === page.img) throw error;
      return loadImage(page.img);
    });
    if (token !== navToken) return;
    const firstPage = current === null;
    endPageTracking();
    showPageImage(image, page.alt);
    STAGE.dataset.route = id;
    STAGE.dataset.page = id.slice(0, 2);
    STAGE.classList.toggle('home-intro', id === HOME && !homeIntroSeen && !initialHome);
    if(id === HOME){
      if (!initialHome) updateHomeArtwork();
      homeIntroSeen = true;
    }
    renderSpots(page);

    STAGE.classList.remove('page-enter');
    if (!firstPage || id !== HOME) {
      void STAGE.offsetWidth;
      STAGE.classList.add('page-enter');
    }

    current = id;
    PREPARE_PAGES.hidden = id !== HOME;
    startPageTracking(id);
    if (firstPage) setTimeout(discResolveRegion, 0);
    if (initialHome) {
      loadImage(page.img).then(() => {
        if (token !== navToken) return;
        updateHomeArtwork();
        STAGE.classList.add('home-intro');
      }).catch(error => console.warn('封面圖片無法載入', error));
    } else if (source !== page.img) {
      // The preview remains usable while the sharper artwork loads.
      loadImage(page.img, 'low').then(sharpImage => {
        if (current === id && IMG === image) showPageImage(sharpImage, page.alt);
      }).catch(() => {}).finally(() => {
        if (token === navToken) scheduleNextImages(page, token);
      });
    } else {
      scheduleNextImages(page, token);
    }
    if(push) history.pushState({page:id}, '', `#${id}`);
  }catch(error){
    if(token === navToken) console.error(error);
  }finally{
    if(token === navToken) setLoading(false);
  }
}

function routeFromHash(){
  const id = location.hash.slice(1);
  // 舊版地雷深連結沿用選擇的 DISC 類型，開啟對應的新頁面。
  const legacyMine = id.match(/^(1[2-5])\/mines$/);
  if (legacyMine) return String(Number(legacyMine[1]) + 4);
  return Object.hasOwn(PAGES, id) ? id : HOME;
}

window.addEventListener('popstate', ()=>go(routeFromHash(), false));

document.addEventListener('keydown', e=>{
  if(e.key === 'Escape' && current && PAGES[current].back) go(PAGES[current].back);
});

go(routeFromHash(), false);

// 導航點擊音效：只播放極短像素音效，不停止、不降低背景音樂。
document.addEventListener('click', (ev)=>{
  const t = ev.target instanceof Element ? ev.target : null;
  if(!t) return;
  const hit = t.closest('#hotspots button');
  if(!hit) return;
  countTrackingClick(hit);

  const label = (hit.getAttribute('aria-label') || hit.textContent || '').trim().toLowerCase();
  const isBack = label.includes('back') || label.includes('返回') || label.includes('上一頁') ||
                 hit.dataset.id === 'back' || hit.classList.contains('back') ||
                 hit.id === 'back' || hit.matches('[data-action="back"]');

  if(isBack) playBackSfx();
  else playClickSfx();
}, true);

window.addEventListener('pagehide', endPageTracking, {capture:true});
window.addEventListener('pageshow', event=>{
  if(event.persisted && current !== null && !trackingPageId) startPageTracking(current);
});

// Register after the current document has finished loading.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(error => {
      console.warn('無法啟用圖片快取', error);
    });
  }, {once: true});
}


PREPARE_PAGES.addEventListener('click', async () => {
  if (preparingPages) return;
  if (!navigator.serviceWorker?.controller || !('caches' in window)) {
    PREPARE_PAGES.textContent = '快取尚未就緒，請再試';
    return;
  }

  preparingPages = true;
  PREPARE_PAGES.disabled = true;
  const artwork = [...new Set(Object.values(PAGES)
    .map(page => page.img)
    .filter(src => src !== PAGES[HOME].img))];
  const total = artwork.length;
  let completed = 0;
  let failed = false;
  function updateProgress(){
    PREPARE_PAGES.textContent = `準備圖片 ${completed}/${total}`;
  }
  updateProgress();

  try {
    const cache = await caches.open(ARTWORK_CACHE);
    // Limit concurrency so the currently selected page retains bandwidth.
    async function prepareArtwork(){
      for (let src = artwork.shift(); src; src = artwork.shift()) {
        try {
          if (!(await cache.match(src))) {
            const response = await fetch(src, {priority: 'low'});
            if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) {
              throw new Error('圖片無法下載');
            }
            await cache.put(src, response);
          }
          preparedImages.add(src);
          completed++;
          updateProgress();
        } catch {
          failed = true;
        }
      }
    }
    await Promise.all([prepareArtwork(), prepareArtwork(), prepareArtwork()]);
    PREPARE_PAGES.textContent = failed ? '準備未完成，點此重試' : '快速翻頁已就緒';
  } catch {
    PREPARE_PAGES.textContent = '無法準備圖片，點此重試';
  } finally {
    preparingPages = false;
    PREPARE_PAGES.disabled = false;
  }
});
