/*
Program name: date.js
Author: Max Mani
Date created: 12/17/2026
Date last edited: 12/17/2026
Version: 3.0
Description: Display the current client date on supporting pages.
*/
document.getElementById('current-date').textContent = new Date().toLocaleDateString('en-US', {weekday:'long',month:'long',day:'numeric',year:'numeric'});
/* End of date.js */
