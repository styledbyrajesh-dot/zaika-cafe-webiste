// Optional hook used only on claude.ai (shared database + user roles). Safe to delete elsewhere.
(async()=>{try{if(!window.claude)return;const [u,d]=await Promise.all([window.claude.use('user'),window.claude.use('db')]);S.db=d;S.staff=u?await u.canEdit():false;if(S.db&&S.staff)watch();nav()}catch(e){}})();
