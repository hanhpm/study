// This site must not be shown inside another page, where a stranger could lay hidden buttons over it.
if (window.top !== window.self) { document.documentElement.style.display = 'none'; try { window.top.location = window.self.location.href; } catch (e) { /* stays hidden */ } }
