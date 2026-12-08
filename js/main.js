// Start-up. Without the claude.ai runtime: load saved orders and allow staff mode via ?staff in the URL.
if(!window.claude){S.all=loadLocal();S.staff=/[?&]staff\b/.test(location.search)}
render();botR();
