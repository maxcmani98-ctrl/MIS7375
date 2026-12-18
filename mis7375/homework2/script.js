/*
Program name: script.js
Author: Max Mani
Date created: 12/17/2026
Date last edited: 12/17/2026
Version: 2.0
Description: Client-side validation, normalization, same-page review and safe navigation.
*/
'use strict';
const byId = id => document.getElementById(id);
const form = byId('patient-form');
const field = id => byId(id);
const panel = byId('review-panel');
const fields = ['first_name','middle_initial','last_name','dob','ssn','email','phone','address1','address2','city','state','zip','gender','vaccinated','insured','health_rating','symptoms','user_id','password','confirm_password'];
const history = [['asthma','Asthma'],['diabetes','Diabetes'],['hypertension','High blood pressure'],['allergies','Allergies'],['heart_disease','Heart disease'],['arthritis','Arthritis']];
const labels = {first_name:'First name',middle_initial:'Middle initial',last_name:'Last name',dob:'Date of birth',ssn:'Social Security number',email:'Email address',phone:'Phone number',address1:'Address line 1',address2:'Address line 2',city:'City',state:'State / territory',zip:'ZIP code',gender:'Gender',vaccinated:'Vaccinated',insured:'Health insurance',health_rating:'Health rating',symptoms:'Symptoms / reason for visit',user_id:'Desired user ID',password:'Password',confirm_password:'Re-enter password'};
const radioNames = ['gender','vaccinated','insured'];
const allowedSpecial = '!@#%^&*()-_+=/<>.,`~';
let reviewActive = false;
const localISO = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
// Establish the client's current date and a rolling 120-year DOB window.
const now = new Date();
byId('current-date').textContent = now.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'});
const earliest = new Date(now.getFullYear()-120,now.getMonth(),1);
earliest.setDate(Math.min(now.getDate(),new Date(earliest.getFullYear(),earliest.getMonth()+1,0).getDate()));
field('dob').min = localISO(earliest); field('dob').max = localISO(now);
const val = id => field(id).value;
function controls(id) { return radioNames.includes(id) ? [...form.querySelectorAll(`input[name="${id}"]`)] : [field(id)]; }
function message(id, text) {
    const nodes=controls(id);
    nodes.forEach(n=>{ if(text) n.setAttribute('aria-invalid','true'); else n.removeAttribute('aria-invalid'); });
    byId('error-'+id).textContent=text;
}
// Normalize only valid ZIP+4 strings; preserve invalid text so it can be corrected.
function normalize() {
    ['address1','address2','city'].forEach(id=>field(id).value=val(id).trim());
    field('middle_initial').value=val('middle_initial').toUpperCase();
    field('user_id').value=val('user_id').toLowerCase();
    if (/^\d{5}-\d{4}$/.test(val('zip'))) field('zip').value=val('zip').slice(0,5);
}
// Detect any identifying fragment of at least three characters (or an entire shorter name).
function includesIdentity(password) {
    const lower = password.toLowerCase();
    const sources = [val('first_name'),val('last_name'),val('user_id')].flatMap(s=>[s.toLowerCase(),...s.toLowerCase().split(/[^a-z0-9]+/)]).filter(Boolean);
    return sources.some(s=>s.length<3 ? lower.includes(s) : [...Array(s.length-2)].some((_,i)=>lower.includes(s.slice(i,i+3))));
}
function passwordError() {
    const p=val('password');
    if(!p) return 'Enter a password.';
    if(p.length<8 || p.length>30) return 'Use 8 to 30 characters.';
    if([...p].some(c=>!/[A-Za-z0-9]/.test(c) && !allowedSpecial.includes(c))) return 'Use only letters, digits and approved punctuation (no spaces or quotes).';
    if(!/[A-Z]/.test(p)||!/[a-z]/.test(p)||!/[0-9]/.test(p)||![...p].some(c=>allowedSpecial.includes(c))) return 'Include uppercase, lowercase, a digit and a special character.';
    if(p.toLowerCase()===val('user_id').toLowerCase()||includesIdentity(p)) return 'Password cannot contain your name, user ID or identifying fragments (3 or more characters).';
    return '';
}
function validate(id) {
    const nodes=controls(id), el=nodes[0];
    nodes.forEach(n=>n.setCustomValidity(''));
    let error='';
    if(radioNames.includes(id)) { if(!nodes.some(n=>n.checked)) error='Choose an option.'; }
    else if(id==='password') error=passwordError();
    else if(id==='confirm_password') { if(!el.value) error='Re-enter your password.'; else if(el.value!==val('password')) error='Passwords do not match.'; else if(passwordError()) error='Correct the original password first.'; }
    else if(id==='dob' && el.validity.badInput) error='Enter a complete, valid birth date.';
    else if(el.validity.valueMissing) error='This field is required.';
    else if(id==='dob' && el.value && (el.value<el.min||el.value>el.max)) error='Birth date must be today or within the past 120 years.';
    else if(['address1','address2','city'].includes(id) && el.value && el.value.trim().length<2) error='Enter at least 2 characters.';
    else if(id==='user_id' && el.value && !/^[A-Za-z_-][A-Za-z0-9_-]{4,29}$/.test(el.value)) error=el.title;
    else if(el.validity.patternMismatch||el.validity.typeMismatch||el.validity.tooShort||el.validity.tooLong) error=el.title;
    else if(!el.validity.valid) error=el.validationMessage;
    if(error) el.setCustomValidity(error);
    message(id,error); return error;
}
function display(id) {
    if(radioNames.includes(id)) { const selected=controls(id).find(n=>n.checked);return selected ? selected.parentElement.textContent.trim() : 'Not selected'; }
    const value=val(id);
    if(['ssn','password','confirm_password'].includes(id)) return value?'•••••••• (masked)':'Not entered';
    if(id==='dob' && value) {const [y,m,d]=value.split('-');return `${m}/${d}/${y}`;}
    if(id==='health_rating') return `${value}/10`;
    return value||'Not entered';
}
// Create review cells using textContent so user-supplied markup is displayed as text.
function addRow(label,value,error) {
    const tr=document.createElement('tr');
    [label,value,error?'ERROR: '+error:'Pass'].forEach((text,i)=>{const td=document.createElement('td');td.textContent=text;if(i===2)td.className=error?'review-fail':'review-pass';tr.append(td);});
    byId('review-rows').append(tr);
}
function review(focusPanel=false) {
    normalize();
    const errors=Object.fromEntries(fields.map(id=>[id,validate(id)]));
    byId('review-rows').replaceChildren();
    fields.forEach(id=>{
        if(id==='health_rating') history.forEach(([name,label])=>addRow(label,form.elements[name].checked?'Yes':'No',''));
        addRow(labels[id],display(id),errors[id]);
    });
    const count=Object.values(errors).filter(Boolean).length;
    byId('review-summary').textContent=count?`${count} field(s) need correction before submission.`:'All fields passed validation. Your information is ready to submit.';
    byId('review-summary').className=count?'review-fail':'review-pass';
    panel.hidden=false;reviewActive=true;
    if(focusPanel) {panel.focus();panel.scrollIntoView({behavior:'smooth',block:'start'});}
    return count===0;
}
function markStale(){if(reviewActive){byId('review-summary').textContent='Information changed. Select Review again to refresh the displayed values and validation.';byId('review-summary').className='';}}
// Dynamic events update password feedback, field warnings and the slider value.
form.addEventListener('input',event=>{
    const id=event.target.id||event.target.name;
    if(id==='health_rating') byId('rating-value').value=val(id);
    if(fields.includes(id)) validate(id);
    if(['first_name','last_name','user_id','password'].includes(id)){
        if(val('password')) validate('password');
        if(val('confirm_password')) validate('confirm_password');
    }
    markStale();
});
form.addEventListener('change',event=>{const id=event.target.id||event.target.name;if(fields.includes(id))validate(id);markStale();});
form.addEventListener('reset',()=>{
    fields.forEach(id=>{controls(id).forEach(n=>n.setCustomValidity(''));message(id,'');});
    reviewActive=false;panel.hidden=true;byId('review-rows').replaceChildren();byId('review-summary').textContent='';
    // Browser restores input defaults after the reset event.
    setTimeout(()=>{byId('rating-value').value=val('health_rating');},0);
});
byId('review-button').addEventListener('click',()=>review(true));
byId('edit-button').addEventListener('click',()=>{field('first_name').focus();form.scrollIntoView({behavior:'smooth'});});
byId('review-submit').addEventListener('click',()=>form.requestSubmit());
form.addEventListener('submit',event=>{
    event.preventDefault();
    if(review(false) && form.checkValidity()) window.location.assign(form.getAttribute('action'));
    else {const invalid=form.querySelector('[aria-invalid="true"]');if(invalid){invalid.focus();invalid.scrollIntoView({behavior:'smooth',block:'center'});}}
});
// Run HTML constraint checks ourselves, allowing Review to show even invalid data.
form.noValidate=true;
byId('review-button').disabled=false;byId('submit-button').disabled=false;
/* End of script.js */
