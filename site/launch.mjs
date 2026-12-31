const LAUNCH = Date.parse("2027-01-04T12:00:00Z");
const KEY = "ownwerx-launch-preference-v1";
const SESSION = "ownwerx-launch-session-v1";
const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;
const $ = id => document.getElementById(id);
const dialog = $("launch-dialog");
const remember = $("remember-notice");
function readPreference() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return false;
    const saved = JSON.parse(raw);
    if (saved?.remember === true && typeof saved.expires === "number" && saved.expires > Date.now()) return true;
    localStorage.removeItem(KEY);
  } catch {}
  return false;
}
function acknowledged() {
  try { return sessionStorage.getItem(SESSION) === "1"; } catch { return false; }
}
function choose(allow) {
  try {
    if (allow) localStorage.setItem(KEY, JSON.stringify({remember:true, expires:Date.now()+THIRTY_DAYS}));
    else localStorage.removeItem(KEY);
  } catch {}
  try { sessionStorage.setItem(SESSION,"1"); } catch {}
  remember.checked = allow;
  dialog.close();
}
function update() {
  const seconds = Math.max(0, Math.ceil((LAUNCH-Date.now())/1000));
  $("launch-hours").textContent = String(Math.floor(seconds/3600)).padStart(2,"0");
  $("launch-minutes").textContent = String(Math.floor(seconds/60)%60).padStart(2,"0");
  $("launch-seconds").textContent = String(seconds%60).padStart(2,"0");
  $("launch-clock").hidden = seconds === 0;
  $("launch-arrived").hidden = seconds !== 0;
  $("launch-kicker").textContent = seconds ? "GLOBAL TESTNET LAUNCH" : "OWNX TESTNET";
}
let timer;
let initialModal = false;
const landing = !location.hash;
if (landing && "scrollRestoration" in history) history.scrollRestoration = "manual";
function toHero() { if (landing) window.scrollTo({top:0,left:0,behavior:"instant"}); }
function showSettings(settings) {
  dialog.dataset.view = settings ? "settings" : "launch";
  $("privacy-options").hidden = !settings;
  dialog.setAttribute("aria-labelledby",settings ? "settings-title" : "launch-title");
  if (settings) dialog.removeAttribute("aria-describedby");
  else dialog.setAttribute("aria-describedby","launch-date");
  (settings ? $("privacy-back") : $("privacy-open")).focus({preventScroll:true});
}
function open(initial = false) {
  remember.checked = readPreference();
  initialModal = initial === true;
  dialog.dataset.view = "launch";
  $("privacy-options").hidden = true;
  dialog.setAttribute("aria-labelledby","launch-title");
  dialog.setAttribute("aria-describedby","launch-date");
  if(initialModal) toHero();
  update();
  if (!dialog.open) dialog.showModal();
  $("launch-close").focus({preventScroll:true});
  if(initialModal) toHero();
  clearInterval(timer);
  timer = setInterval(update, 1000);
}
dialog.addEventListener("close",()=>{
  clearInterval(timer);
  if(initialModal) { initialModal = false; toHero(); requestAnimationFrame(toHero); }
});
$("privacy-open").addEventListener("click",()=>showSettings(true));
$("privacy-back").addEventListener("click",()=>showSettings(false));
$("privacy-settings-reject").addEventListener("click",()=>choose(false));
$("launch-open").addEventListener("click",()=>open(false));
$("privacy-accept").addEventListener("click",()=>choose(true));
$("privacy-reject").addEventListener("click",()=>choose(false));
$("save-privacy").addEventListener("click",()=>choose(remember.checked));
// Closing without an affirmative choice never grants or revokes an existing preference.
function dismiss() { try { sessionStorage.setItem(SESSION,"1"); } catch {} dialog.close(); }
$("launch-close").addEventListener("click",dismiss);
dialog.addEventListener("cancel",e=>{e.preventDefault();dismiss();});
$("launch-network").addEventListener("click",()=>{initialModal=false;dismiss();});
if (landing) toHero();
if (!readPreference() && !acknowledged()) open(true);
window.addEventListener("pageshow",e=>{if(!e.persisted && landing) toHero();});
