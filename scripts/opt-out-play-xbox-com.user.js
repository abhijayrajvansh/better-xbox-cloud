// ==UserScript==
// @name         Opt-out play.xbox.com
// @namespace    https://github.com/redphx
// @version      2026-12-09
// @description  Send play.xbox.com back to xbox.com/play without a redirect loop
// @author       redphx
// @match        https://play.xbox.com/*
// @exclude      https://play.xbox.com/migration/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

// Do not match /migration/clear and do not call window.stop().
// That page 302s to xbox.com/play and clears the preview cookie.
// Stopping it, or matching it, makes the tab bounce between the two sites.
if (window.location.hostname === 'play.xbox.com' && !window.location.pathname.startsWith('/migration')) {
    window.location.replace('https://play.xbox.com/migration/clear?=returnUrl=https://www.xbox.com/play');
}
