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
function open() {
  remember.checked = readPreference();
  update();
  if (!dialog.open) dialog.showModal();
  clearInterval(timer);
  timer = setInterval(update, 1000);
}
dialog.addEventListener("close",()=>clearInterval(timer));
$("launch-open").addEventListener("click",open);
$("privacy-accept").addEventListener("click",()=>choose(true));
$("privacy-reject").addEventListener("click",()=>choose(false));
$("save-privacy").addEventListener("click",()=>choose(remember.checked));
// Closing without an affirmative choice never grants or revokes an existing preference.
function dismiss() { try { sessionStorage.setItem(SESSION,"1"); } catch {} dialog.close(); }
$("launch-close").addEventListener("click",dismiss);
dialog.addEventListener("cancel",e=>{e.preventDefault();dismiss();});
$("launch-network").addEventListener("click",dismiss);
if (!readPreference() && !acknowledged()) open();
