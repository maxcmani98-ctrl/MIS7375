/*
Program name: remember.js
Author: Max Mani
Date created: 12/17/2026
Date last edited: 12/17/2026
Version: 4.0
Description: Fetch state options, cookie identity, consent-based local drafts and viewport protection.
*/
'use strict';
// The cookie and storage key are isolated from other coursework on the same origin.
const COOKIE = 'harborline_hw4_first_name';
const DRAFT_KEY = 'harborline.hw4.draft.v1';
const TTL = 48 * 60 * 60 * 1000;
const COOKIE_PATH = location.pathname.slice(0, location.pathname.lastIndexOf('/') + 1);
const safeFields = ['first_name','middle_initial','last_name','email','phone','address1','address2','city','state','zip','user_id'];
const remember = $('remember-me');
let pending = false, activeName = '', ready = false;
const storageStatus = text => $('storage-status').textContent = text;
const secure = location.protocol === 'https:' ? '; Secure' : '';
function readNameCookie() {
  try {
    const item = document.cookie.split(';').map(s=>s.trim()).find(s=>s.startsWith(COOKIE+'='));
    return item ? decodeURIComponent(item.slice(COOKIE.length+1)) : '';
  } catch { return ''; }
}
function writeNameCookie(name) {
  document.cookie = `${COOKIE}=${encodeURIComponent(name)}; Max-Age=${TTL/1000}; Path=${COOKIE_PATH}; SameSite=Lax${secure}`;
}
function deleteDraft() {
  try {document.cookie = `${COOKIE}=; Max-Age=0; Path=${COOKIE_PATH}; SameSite=Lax${secure}`;} catch {}
  try {localStorage.removeItem(DRAFT_KEY);} catch {return false;}
  return !readNameCookie();
}
function getDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!d || typeof d.firstName !== 'string' || !d.fields || typeof d.fields !== 'object' || !Number.isFinite(d.expires) || d.expires <= Date.now() || d.expires > Date.now()+TTL) return null;
    return d;
  } catch {return null;}
}
function validName(name) { return typeof name==='string' && /^[A-Za-z'-]{1,30}$/.test(name) && /[A-Za-z]/.test(name); }
function greeting(name='',returning=false) {
  $('welcome-message').textContent = name ? `${returning?'Welcome back':'Hello'}, ${name}!` : 'Welcome, new user!';
  $('new-user-text').textContent = name ? `Not ${name}? Click here to start as a new user.` : 'Start as a new user.';
  $('new-user-label').hidden = !name;
  $('new-user').checked = false;
  $('returning-choice').hidden = !pending;
  $('restore-draft').disabled = !ready;
}
// Fetch uses an external JSON file, validates its shape, and supplies a code-only fallback.
async function loadStates() {
  const select=$('state'); select.disabled=true;
  try {
    const response=await fetch('states.json',{cache:'no-cache'});
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const options=await response.json();
    if (!Array.isArray(options)||options.length!==states.size||new Set(options.map(o=>o.code)).size!==states.size||options.some(o=>!states.has(o.code)||typeof o.name!=='string'||!o.name)) throw new Error('Invalid state list');
    options.forEach(o=>select.add(new Option(o.name,o.code)));
    $('state-load-status').textContent='52 state and territory options loaded from states.json via Fetch API.';
  } catch (err) {
    console.warn('State fetch failed:',err);
    [...states].sort().forEach(code=>select.add(new Option(code,code)));
    $('state-load-status').textContent='External state list unavailable; using built-in state codes. Reload to retry.';
  } finally {
    select.disabled=false;ready=true;$('restore-draft').disabled=false;
  }
}
// Never store the DOM/form as a whole: only this explicit allowlist is persisted.
function saveDraft() {
  if (!remember.checked || pending || !ready) return;
  const name=val('first_name');
  if (!validName(name)) {
    deleteDraft();activeName='';greeting();storageStatus('Enter a valid first name to remember this draft.');return;
  }
  const fields={};
  for (const id of safeFields) {
    if (!check(id)) fields[id]=val(id);
  }
  try {
    writeNameCookie(name);
    if (readNameCookie()!==name) throw new Error('Cookies blocked');
    localStorage.setItem(DRAFT_KEY,JSON.stringify({firstName:name,expires:Date.now()+TTL,fields}));
    activeName=name;greeting(name);
    storageStatus('Remembered on this browser for up to 48 hours. Sensitive and medical fields are excluded.');
  } catch {
    deleteDraft();activeName='';greeting();storageStatus('Browser storage is unavailable. You can still register without remembering data.');
  }
}
function startNew() {
  pending=false;activeName='';const cleared=deleteDraft();
  const preference=remember.checked;
  form.reset();remember.checked=preference;
  greeting();storageStatus(cleared?'Saved name and draft cleared. Enter new fictional details to begin.':'Could not fully clear browser storage; check browser privacy settings.');
  $('first_name').focus();
}
function restoreDraft() {
  if (!pending || !ready) return;
  const d=getDraft(), name=readNameCookie();
  if (!d || d.firstName!==name || !validName(name)) {startNew();return;}
  pending=false;
  // Validate restored values against the same rules before they remain in the form.
  for (const id of safeFields) {
    const v=d.fields[id];
    if (typeof v==='string') {$(id).value=v;normalize(id);if(check(id))$(id).value='';showError(id,'');errors.delete(id);}
  }
  $('first_name').value=name;activeName=name;
  invalidate();greeting(name,true);
  storageStatus('Saved non-medical details restored. Re-enter your date of birth, SSN, medical answers and passwords.');
}
// Match both cookie and draft, prefill first name, and wait for explicit confirmation.
function initializeRemember() {
  const name=readNameCookie(), d=getDraft();
  if (validName(name) && d && d.firstName===name && d.fields.first_name===name) {
    pending=true;activeName=name;$('first_name').value=name;greeting(name,true);
    storageStatus('A remembered visitor was found. Confirm your identity or start a new form.');
  } else {
    deleteDraft();greeting();storageStatus('Remember me is enabled. Only selected non-medical demo fields will be saved.');
  }
}
$('restore-draft').addEventListener('click',restoreDraft);
$('start-new').addEventListener('click',startNew);
$('new-user').addEventListener('change',e=>{if(e.target.checked)startNew();});
remember.addEventListener('change',()=>{
  if (!remember.checked) {
    const wasPending=pending;pending=false;activeName='';const cleared=deleteDraft();
    if (wasPending) {$('first_name').value='';hideSubmit();}
    greeting();storageStatus(cleared?'Remember me is off. Saved name and local draft have been deleted.':'Browser prevented complete storage cleanup.');
  } else {saveDraft();}
});
// Save after safe fields are edited/left. While confirmation is pending, do not overwrite a draft.
form.addEventListener('focusout',e=>{if(safeFields.includes(e.target.id))saveDraft();});
form.addEventListener('change',e=>{if(safeFields.includes(e.target.id))saveDraft();});
form.addEventListener('input',e=>{if(pending && e.target.id==='first_name' && val('first_name')!==activeName){pending=false;deleteDraft();activeName='';greeting();storageStatus('Different first name entered. Previous saved draft cleared.');}});
form.addEventListener('reset',()=>{const preference=remember.checked;pending=false;activeName='';deleteDraft();greeting();storageStatus('Form and saved draft cleared.');setTimeout(()=>{remember.checked=preference;},0);});
$('validate-button').addEventListener('click',saveDraft);
$('review-validate').addEventListener('click',saveDraft);
form.addEventListener('submit',()=>{if(validated)saveDraft();});
// Expiry is enforced whenever the page opens and periodically while it stays open.
setInterval(()=>{if(activeName && (!readNameCookie() || !getDraft())){pending=false;activeName='';deleteDraft();greeting();storageStatus('Saved draft expired or was removed.');}},60000);
// Keep the protected regions from obscuring content at any viewport size.
function measureProtectedRegions(){
  const root=document.documentElement;
  root.style.setProperty('--header-height',`${$('banner').offsetHeight+12}px`);
  root.style.setProperty('--footer-height',`${$('footer').offsetHeight+12}px`);
  root.classList.add('registration-scroll');
}
measureProtectedRegions();window.addEventListener('resize',measureProtectedRegions);
if ('ResizeObserver' in window) {const observer=new ResizeObserver(measureProtectedRegions);observer.observe($('banner'));observer.observe($('footer'));}
initializeRemember();loadStates();
/* End of remember.js */
