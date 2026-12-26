// Real local navigation; public showcase never leaves its demo namespace.
const demo=document.documentElement.dataset.demoOnly==='true'||new URL(location.href).searchParams.get('demo')==='1';
const pages={plan:['./plan.html',''],tasks:['./workspace.html','#tasks'],focus:['./workspace.html','#focusHeading'],break:['./game.html','']};
for(const a of document.querySelectorAll('[data-hive-tab]')){const [path,hash]=pages[a.dataset.hiveTab];a.href=path+(demo?'?demo=1':'')+hash}
function current(){const selected=location.pathname.endsWith('/plan.html')?'plan':location.pathname.endsWith('/game.html')?'break':location.hash==='#focusHeading'?'focus':'tasks';for(const a of document.querySelectorAll('[data-hive-tab]')){if(a.dataset.hiveTab===selected)a.setAttribute('aria-current',selected==='plan'||selected==='break'?'page':'location');else a.removeAttribute('aria-current')}}
window.addEventListener('hashchange',current);current();
