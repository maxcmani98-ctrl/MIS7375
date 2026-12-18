/* Program name: date.js | Author: Max Mani | Date: 12/17/2026 | Version: 4.0
Description: Live client-side clock for supporting pages. */
'use strict';
function updateClock(){document.getElementById('current-date').textContent=new Date().toLocaleString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit',second:'2-digit'});}
updateClock();setInterval(updateClock,1000);
/* End of date.js */
