// Runs before the first paint so that dark mode does not flash.
window.applyTheme = (t) => { document.documentElement.dataset.theme = t === 'light' || t === 'dark' ? t : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; };
try { const s = JSON.parse(localStorage.getItem('dtg:session')), d = JSON.parse(localStorage.getItem('dtg:data:' + (s ? s.uid : 'guest'))); applyTheme(d && d.settings && d.settings.theme); } catch (e) { applyTheme(); }
