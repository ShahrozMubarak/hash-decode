// Local UI only. No agents or external services are contacted.
const root = document.documentElement;
const demoOnly = root.dataset.demoOnly === 'true';
const demo = demoOnly || new URL(location.href).searchParams.get('demo') === '1';
const entry = document.getElementById('workspaceEntry');
if (demo && entry) {
  entry.href = './plan.html?demo=1';
  entry.firstChild.textContent = 'Start planning ';
  for(const link of document.querySelectorAll('.hive-skip,.hive-secondary')){const target=new URL(link.href);target.searchParams.set('demo','1');link.href=target.href;}
}
if (navigator.connection?.saveData || (navigator.deviceMemory && navigator.deviceMemory <= 2)) root.dataset.economy = 'true';
function pauseOffscreen() { root.dataset.inactive = String(document.hidden); }
document.addEventListener('visibilitychange', pauseOffscreen);
pauseOffscreen();
