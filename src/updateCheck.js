// Browsers can keep an old copy of the page after a new version is deployed. This asks the server which script the
// newest page uses; if it is not the one running now, the page reloads itself so nobody works on an old version.
const running = () => document.querySelector('script[type="module"][src*="/assets/index-"]')?.getAttribute('src') || null;

async function newest() {
  const res = await fetch(`/index.html?v=${Date.now()}`, { cache: 'no-store' });
  if (!res.ok) return null;
  return (await res.text()).match(/\/assets\/index-[\w-]+\.js/)?.[0] || null;
}

export function watchForNewVersion() {
  const mine = running();
  if (!mine) return; // development server: nothing to compare
  const check = async () => {
    try {
      const latest = await newest();
      if (latest && !mine.endsWith(latest)) window.location.reload();
    } catch { /* offline: try again later */ }
  };
  check();
  setInterval(check, 5 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
}
