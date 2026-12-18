/*
Program name: script.js
Author: Max Mani
Date created: 12/17/2026
Date last edited: 12/17/2026
Version: 4.0
Description: Independent live JavaScript validation, formatting, review, and submission gate.
*/
'use strict';
const $ = id => document.getElementById(id);
const form = $('patient-form');
const ids = ['first_name','middle_initial','last_name','dob','ssn','email','phone','address1','address2','city','state','zip','gender','vaccinated','insured','history','symptoms','health_rating','user_id','password','confirm_password'];
const radioValues = {gender:['male','female','other','prefer_not_to_say'],vaccinated:['yes','no','unknown'],insured:['yes','no']};
const history = [['asthma','Asthma'],['diabetes','Diabetes'],['hypertension','High blood pressure'],['allergies','Allergies'],['heart_disease','Heart disease'],['arthritis','Arthritis']];
const labels = {first_name:'First name',middle_initial:'Middle initial',last_name:'Last name',dob:'Date of birth',ssn:'Social Security number',email:'Email address',phone:'Phone number',address1:'Address line 1',address2:'Address line 2',city:'City',state:'State / territory',zip:'ZIP code',gender:'Gender',vaccinated:'Vaccinated',insured:'Health insurance',health_rating:'Health rating',symptoms:'Symptoms / reason for visit',user_id:'Desired user ID',password:'Password',confirm_password:'Re-enter password'};
const states = new Set('AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA PR RI SC SD TN TX UT VT VA WA WV WI WY'.split(' '));
const allowedSpecial = '!@#%^&*()-_+=/<>.,`~';
const errors = new Map();
const touched = new Set();
let validated = false;
let reviewActive = false;
const localISO = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const now = new Date();
const earliest = new Date(now.getFullYear()-120,now.getMonth(),1);
earliest.setDate(Math.min(now.getDate(),new Date(earliest.getFullYear(),earliest.getMonth()+1,0).getDate()));
const minDate = localISO(earliest), maxDate = localISO(now);
function updateClock(){ $('current-date').textContent=new Date().toLocaleString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit',second:'2-digit'}); }
updateClock();setInterval(updateClock,1000);
$('dob').min = minDate; $('dob').max = maxDate;
const val = id => $(id).value;
function controls(id) {
  if (id in radioValues) return [...form.querySelectorAll(`input[name="${id}"]`)];
  if (id==='history') return history.map(([name])=>form.elements[name]);
  return [$(id)];
}
function groupValue(id) {return controls(id).find(e=>e.checked)?.value || '';}
// Normalize case and whitespace. SSN formatting is performed on each input event.
function formatSSN(deleting=false) {
  const el=$('ssn'), raw=el.value;
  if (!/^[0-9-]*$/.test(raw)) return; // Keep invalid characters visible to the validator.
  const digits=raw.replace(/-/g,'');
  if(digits.length>9) return;
  let formatted=digits.slice(0,3);
  if(digits.length>3||(digits.length===3&&!deleting)) formatted+='-'+digits.slice(3,5);
  if(digits.length>5||(digits.length===5&&!deleting)) formatted+='-'+digits.slice(5);
  if(raw!==formatted) el.value=formatted;
}
function normalize(id) {
  if (id==='email'||id==='user_id') $(id).value=val(id).toLowerCase();
  if (id==='middle_initial') $(id).value=val(id).toUpperCase();
  if (['address1','address2','city'].includes(id)) $(id).value=val(id).trim();
  if (id==='ssn') formatSSN();
}
function passwordError(p) {
  if(p.length<8||p.length>30) return 'Use 8 to 30 characters.';
  if([...p].some(c=>!/[A-Za-z0-9]/.test(c)&&!allowedSpecial.includes(c))) return 'No spaces, quotes or unsupported symbols.';
  if(!/[A-Z]/.test(p)||!/[a-z]/.test(p)||!/[0-9]/.test(p)||![...p].some(c=>allowedSpecial.includes(c))) return 'Include uppercase, lowercase, a digit and punctuation.';
  const lower=p.toLowerCase();
  const identity=[val('first_name'),val('last_name'),val('user_id')].flatMap(s=>[s.toLowerCase(),...s.toLowerCase().split(/[^a-z0-9]+/)]).filter(Boolean);
  if(lower===val('user_id').toLowerCase()||identity.some(s=>s.length<3?lower.includes(s):Array.from({length:s.length-2},(_,i)=>s.slice(i,i+3)).some(fragment=>lower.includes(fragment)))) return 'Do not use your name, user ID or identifying fragments.';
  return '';
}
// Every rule below is evaluated in JavaScript, independently of HTML pattern/length constraints.
function check(id) {
  if(id in radioValues) return radioValues[id].includes(groupValue(id))?'':'Choose a valid option.';
  if(id==='history') return controls(id).every(e=>e&&e.type==='checkbox'&&e.value==='true')?'':'Choose only the listed medical history options.';
  const v=val(id);
  switch(id) {
    case 'first_name': case 'last_name': return /^[A-Za-z'-]{1,30}$/.test(v)&&/[A-Za-z]/.test(v)?'':'Use 1–30 characters: letters, apostrophes or hyphens.';
    case 'middle_initial': return !v||/^[A-Za-z]$/.test(v)?'':'Enter one letter or leave blank.';
    case 'dob': {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return 'Enter a complete birth date.';
      const [y,m,d]=v.split('-').map(Number), date=new Date(0);date.setFullYear(y,m-1,d);date.setHours(12,0,0,0);
      if(date.getFullYear()!==y||date.getMonth()!==m-1||date.getDate()!==d) return 'Enter a real calendar date.';
      return v>=minDate&&v<=maxDate?'':'Birth date must be within the last 120 years, not in the future.';
    }
    case 'ssn': return /^\d{3}-\d{2}-\d{4}$/.test(v)?'':'Enter exactly 9 digits (dashes added automatically).';
    case 'email': return v.length<=254&&/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)*\.[A-Za-z]{2,}$/.test(v)&&!v.split('@')[0].startsWith('.')&&!v.split('@')[0].endsWith('.')&&!v.split('@')[0].includes('..')?'':'Use a valid email such as name@example.com.';
    case 'phone': return /^\d{3}-\d{3}-\d{4}$/.test(v)?'':'Use 000-000-0000 format.';
    case 'address1': case 'address2': case 'city': {
      const t=v.trim();if(id==='address2'&&!t) return '';
      const pattern=id==='city'?/^[A-Za-z .'-]+$/:/^[A-Za-z0-9 .,#/'-]+$/;
      return t.length>=2&&t.length<=30&&pattern.test(t)&&/[A-Za-z0-9]/.test(t)?'':'Use 2–30 characters with ordinary address punctuation.';
    }
    case 'state': return states.has(v)?'':'Select a state or territory.';
    case 'zip': return /^\d{5}$/.test(v)?'':'Enter exactly 5 digits.';
    case 'symptoms': return v.length<=1000&&!/[<>\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(v)?'':'Use up to 1000 characters; no HTML brackets or control characters.';
    case 'health_rating': return /^([1-9]|10)$/.test(v)?'':'Choose a rating from 1 to 10.';
    case 'user_id': return /^[A-Za-z_-][A-Za-z0-9_-]{4,19}$/.test(v)?'':'Use 5–20 letters, digits, _ or -; no leading digit or spaces.';
    case 'password': return passwordError(v);
    case 'confirm_password': return !v?'Re-enter your password.':v!==val('password')?'Passwords do not match.':passwordError(v)?'Correct the original password first.':'';
    default: return 'Unexpected field.';
  }
}
function showError(id,error) {
  errors.set(id,error);
  $('error-'+id).textContent=error;
  controls(id).forEach(e=>{if(error)e.setAttribute('aria-invalid','true');else e.removeAttribute('aria-invalid');});
}
function validateOne(id) {const error=check(id);showError(id,error);return error;}
function hideSubmit(){validated=false;$('submit-button').hidden=true;$('submit-button').disabled=true;}
function status(text,ok=false){$('validation-status').textContent=text;$('validation-status').className='validation-status '+(ok?'review-pass':'');}
function focusError(){const id=ids.find(id=>errors.get(id));if(id)controls(id)[0].focus();}
// Validate ALL fields. Only a successful explicit Validate action reveals Submit.
function validateAll(unlock=false,focus=false) {
  ids.forEach(normalize); 
  ids.forEach(id=>{touched.add(id);validateOne(id);});
  const count=ids.filter(id=>errors.get(id)).length;
  if(unlock){
    if(count){hideSubmit();status(`${count} field(s) need correction. Correct the warnings, then select Validate again.`);if(focus)focusError();}
    else {validated=true;$('submit-button').hidden=false;$('submit-button').disabled=false;status('All fields passed. Submit registration is now available.',true);}
  } else if(count){hideSubmit();status(`${count} field(s) need correction. Correct the warnings, then select Validate.`);}
  return count===0;
}
function fieldId(e){return history.some(([n])=>n===e.name)?'history':e.id||e.name;}
function invalidate(){hideSubmit();if(reviewActive){$('review-summary').textContent='Information changed. Select Review again to refresh the table.';$('review-summary').className='';}}
function live(e){
  const id=fieldId(e.target);if(!ids.includes(id))return;
  invalidate();touched.add(id);
  if(id==='ssn') formatSSN((e.inputType||'').startsWith('delete'));
  else if(['email','user_id','middle_initial'].includes(id))normalize(id);
  if(id==='health_rating')$('rating-value').value=val(id);
  validateOne(id);
  if(['first_name','last_name','user_id','password'].includes(id)){
    if(touched.has('password')||val('password'))validateOne('password');
    if(touched.has('confirm_password')||val('confirm_password'))validateOne('confirm_password');
  }
  const count=ids.filter(k=>errors.get(k)).length;
  status(count?`${count} field(s) currently have warnings. Correct them before Validate.`:'No warnings in checked fields. Select Validate to check the entire form.');
}
form.addEventListener('input',live);form.addEventListener('change',live);
form.addEventListener('focusout',e=>{const id=fieldId(e.target);if(ids.includes(id)){normalize(id);touched.add(id);validateOne(id);if(errors.get(id)){hideSubmit();const count=ids.filter(k=>errors.get(k)).length;status(`${count} field(s) currently have warnings. Correct them before Validate.`);}}});
// Same-page review uses textContent and masks sensitive values.
function display(id){
  if(id in radioValues){const n=controls(id).find(e=>e.checked);return n?n.parentElement.textContent.trim():'Not selected';}
  const v=val(id);if(['ssn','password','confirm_password'].includes(id))return v?'•••••••• (masked)':'Not entered';
  if(id==='dob'&&v){const [y,m,d]=v.split('-');return `${m}/${d}/${y}`;}
  if(id==='health_rating')return `${v}/10`;return v||'Not entered';
}
function addRow(label,value,error){const tr=document.createElement('tr');[label,value,error?'ERROR: '+error:'Pass'].forEach((v,i)=>{const td=document.createElement('td');td.textContent=v;if(i===2)td.className=error?'review-fail':'review-pass';tr.append(td);});$('review-rows').append(tr);}
function review(){
  const ok=validateAll();$('review-rows').replaceChildren();
  ids.forEach(id=>{if(id==='history'){history.forEach(([name,label])=>addRow(label,form.elements[name].checked?'Yes':'No',errors.get(id)));}else addRow(labels[id],display(id),errors.get(id));});
  $('review-summary').textContent=ok?'All fields passed. Select Validate before submitting.':`${ids.filter(id=>errors.get(id)).length} field(s) need correction.`;
  $('review-summary').className=ok?'review-pass':'review-fail';$('review-panel').hidden=false;reviewActive=true;$('review-panel').focus();
}
$('review-button').addEventListener('click',review);
$('validate-button').addEventListener('click',()=>validateAll(true,true));
$('review-validate').addEventListener('click',()=>{if(validateAll(true,true))$('submit-button').focus();});
$('edit-button').addEventListener('click',()=>$('first_name').focus());
form.addEventListener('reset',()=>{hideSubmit();reviewActive=false;touched.clear();ids.forEach(id=>showError(id,''));errors.clear();$('review-panel').hidden=true;$('review-rows').replaceChildren();status('Select Validate after completing all fields. Submit remains hidden until all entries pass.');setTimeout(()=>$('rating-value').value=val('health_rating'),0);});
// Final independent check prevents stale validation or Enter-key bypass.
form.addEventListener('submit',e=>{e.preventDefault();if(!validated){status('Select Validate before submitting.');return;}if(validateAll(true,true))window.location.assign(form.getAttribute('action'));});
form.noValidate=true; // HTML attributes remain as backup; JS is the primary validator.
$('review-button').disabled=false;$('validate-button').disabled=false;hideSubmit();
/* End of script.js */
