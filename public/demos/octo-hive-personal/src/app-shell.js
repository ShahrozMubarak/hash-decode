// App installation and static-shell readiness. No data, auth or provider response is cached.
import {installPresentation,installPreferenceKey,requestInstall} from './install-model.mjs';
const status=document.querySelector('[data-app-status]'),install=document.querySelector('[data-app-install]'),help=document.querySelector('[data-app-help]');
let deferred=null,dismissed=false,wasInstalled=false,manualReady=false;
const setStatus=message=>{if(status)status.textContent=message};
const standalone=matchMedia('(display-mode: standalone)'),mobile=matchMedia('(max-width: 720px)');
const installed=()=>wasInstalled||standalone.matches||navigator.standalone===true;
const demo=document.documentElement.dataset.demoOnly==='true'||new URL(location.href).searchParams.get('demo')==='1';
const preference=installPreferenceKey(new URL('./',location.href).pathname,demo);
try{dismissed=localStorage.getItem(preference)==='1'}catch{}
const card=document.createElement('aside');card.className='hive-install-card';card.hidden=true;card.setAttribute('aria-label','Install Octo Hive');
const icon=document.createElement('img');icon.src='./assets/app-icon-192.png';icon.alt='';icon.width=52;icon.height=52;
const body=document.createElement('div');body.className='hive-install-copy';const title=document.createElement('strong');title.textContent='Octo Hive';const detail=document.createElement('p');detail.id='hive-install-description';body.append(title,detail);
const actions=document.createElement('div');actions.className='hive-install-actions';const cta=document.createElement('button');cta.type='button';cta.textContent='Install Octo Hive';cta.hidden=true;cta.setAttribute('aria-describedby',detail.id);
const dismiss=document.createElement('button');dismiss.type='button';dismiss.textContent='Not now';dismiss.setAttribute('aria-label','Dismiss install suggestion');actions.append(cta,dismiss);card.append(icon,body,actions);document.body.append(card);
function closeSuggestion(){dismissed=true;card.hidden=true;try{localStorage.setItem(preference,'1')}catch{}}
dismiss.addEventListener('click',closeSuggestion);
function updateInstall(){
 if(installed()){card.hidden=true;if(install)install.hidden=true;if(help)help.textContent='Opened as an app.';return}
 if(install)install.hidden=!deferred;
 const mode=installPresentation({installed:installed(),dismissed,mobile:mobile.matches,secure:window.isSecureContext&&'serviceWorker'in navigator,native:!!deferred,ua:navigator.userAgent,platform:navigator.platform,touchPoints:navigator.maxTouchPoints});
 if(!document.querySelector('.hive-landing')||mode==='hidden'||(!manualReady&&mode!=='native')){card.hidden=true;return}
 cta.hidden=mode!=='native';detail.textContent=mode==='native'?'Install the app to open your workspace quickly.':mode==='ios'?'In Safari, tap Share, then Add to Home Screen.':'Open Chrome’s menu, then Install app or Add to Home screen, if offered.';card.hidden=false;
}
async function promptInstall(){
 if(!deferred||installed())return;
 const event=deferred;deferred=null;card.hidden=true;if(install)install.hidden=true;
 const outcome=await requestInstall(event);closeSuggestion();
 if(help)help.textContent=outcome==='accepted'?'Installation accepted.':outcome==='dismissed'?'Installation dismissed.':'Use the browser menu to install, if available.';
}
cta.addEventListener('click',promptInstall);install?.addEventListener('click',promptInstall);
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;updateInstall()});
window.addEventListener('appinstalled',()=>{deferred=null;wasInstalled=true;closeSuggestion();updateInstall();if(help)help.textContent='App installed on this device.'});
standalone.addEventListener?.('change',updateInstall);mobile.addEventListener?.('change',updateInstall);updateInstall();setTimeout(()=>{manualReady=true;updateInstall()},2500);
function cacheVerified(){
 const controller=navigator.serviceWorker.controller;if(!controller)return;
 const channel=new MessageChannel();const timeout=setTimeout(()=>{channel.port1.close();setStatus('Offline setup not confirmed. Reload while online.')},4000);
 channel.port1.onmessage=e=>{clearTimeout(timeout);channel.port1.close();setStatus(e.data?.ready?'Offline app shell ready · local data stays on this device.':'Offline setup incomplete. Open while online.')};
 controller.postMessage({type:'HIVE_APP_CACHE_STATUS'},[channel.port2]);
}
if(!window.isSecureContext||!('serviceWorker'in navigator)){setStatus('Offline installation needs HTTPS or localhost and a supported browser.')}
else {
 setStatus('Preparing offline app shell…');
 navigator.serviceWorker.addEventListener('controllerchange',cacheVerified);
 const deadline=setTimeout(()=>setStatus('Offline setup not confirmed. Reload while online.'),9000);
 navigator.serviceWorker.register('./service-worker.js',{scope:'./'}).then(()=>navigator.serviceWorker.ready).then(()=>{clearTimeout(deadline);cacheVerified();if(!navigator.serviceWorker.controller)setStatus('Offline shell prepared. Reload to finish setup.')}).catch(()=>{clearTimeout(deadline);setStatus('Offline setup unavailable in this browser.')});
}

// Real action status only; fixed labels, no task/project content. It never delays navigation.
const pill=document.createElement('div');pill.className='hive-status-pill';pill.setAttribute('role','status');pill.setAttribute('aria-live','polite');pill.setAttribute('aria-atomic','true');
const pillLabel=document.createElement('span');pill.append(pillLabel);document.body.append(pill);
let pillTimer;
const statusMessages=new Set(['Task saved','Workspace updated','Plan saved','Focus timer started','Focus session complete','Progress saved','Tool saved','Opening Focus…','Opening Today…','Opening Tasks…','Opening Break…','Opening Tools…']);
function showPill(label){if(!statusMessages.has(label))return;clearTimeout(pillTimer);pillLabel.textContent=label;pill.classList.add('visible');pillTimer=setTimeout(()=>pill.classList.remove('visible'),1600)}
window.addEventListener('hive-status',e=>showPill(e.detail));
const rootPath=new URL('./',location.href).pathname;const navKey='hive-nav-status:'+rootPath;
try{const pending=JSON.parse(sessionStorage.getItem(navKey)||'null');sessionStorage.removeItem(navKey);if(pending&&pending.path===location.pathname+location.hash&&Date.now()-pending.at<5000&&pending.at<=Date.now())showPill(pending.label)}catch{}
document.addEventListener('click',e=>{if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;const a=e.target.closest('a[href]');if(!a||a.target&&a.target!=='_self'||a.hasAttribute('download'))return;const dest=new URL(a.href);if(dest.origin!==location.origin||!dest.pathname.startsWith(rootPath))return;const name=dest.pathname.slice(rootPath.length);const label=dest.hash==='#focusHeading'?'Opening Focus…':({'plan.html':'Opening Today…','workspace.html':'Opening Tasks…','game.html':'Opening Break…','tools.html':'Opening Tools…'})[name];if(!label)return;showPill(label);if(dest.pathname!==location.pathname||dest.search!==location.search){try{sessionStorage.setItem(navKey,JSON.stringify({path:dest.pathname+dest.hash,at:Date.now(),label}))}catch{}}});
