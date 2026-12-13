/**
 * Inline script for the <head> that keeps visitors on the current version.
 *
 * GitHub Pages lets browsers keep pages, and phones bring back old tabs from their saved copy. Such a page
 * asks for script files a newer deploy has deleted, so nothing on it reacts. It therefore has to be plain
 * code inside the page itself, independent of the app's files.
 *
 * Whenever the page is opened or comes back to the front it asks the server (past the browser's cache) for
 * the newest build and reloads if that one is newer. Builds are numbered by their time, see nuxt.config.ts.
 * - at most one reload a minute, in case the server still hands out the old page right after a deploy
 * - not while a tool or the search is in use: a reload would wipe what was entered; the next return checks again
 */
export const latestVersionScript = (buildId: string, baseURL: string) => `(function(){
var own=${Number(buildId)},url=${JSON.stringify(`${baseURL.replace(/\/*$/, '/')}_nuxt/builds/latest.json`)},key='stammtisch-reload',used=false,busy=false;
function use(){if(/\\/(tools|suche)(\\/|$)/.test(location.pathname))used=true}
addEventListener('pointerdown',use,true);addEventListener('keydown',use,true);
function inUse(){return used&&/\\/(tools|suche)(\\/|$)/.test(location.pathname)}
function check(){
if(busy||document.visibilityState==='hidden')return;
busy=true;
fetch(url+'?'+Date.now(),{cache:'no-store'}).then(function(r){return r.json()}).then(function(b){
if(!(Number(b.id)>own)||inUse())return;
if(Date.now()-Number(sessionStorage.getItem(key)||0)<60000)return;
sessionStorage.setItem(key,String(Date.now()));
location.reload()
}).catch(function(){}).then(function(){busy=false})
}
check();
document.addEventListener('visibilitychange',check);
addEventListener('pageshow',function(e){if(e.persisted)check()})
})()`
