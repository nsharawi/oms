/* ===== Core: public pages behind a secret link (#f/<prefix>.<token>) =====
   For forms a person outside the organization fills without signing in (Funeral family form today; Dawah visits and
   school applications can use it later). The module owns the data and its PUBLIC operations; the core only routes,
   makes tokens and hashes them. Tokens: "<prefix>." + 22 characters of a random 128-bit value (base64url). Only the
   SHA-256 hash ever leaves the browser for storage; the plain token is shown once to staff and lives in the link.
   Module API:
     MH.pub.route(prefix, {view(token) => html, title?})   register a page for links of this prefix
     MH.pub.newToken(prefix)  → token      MH.pub.hash(token) → Promise<64-hex SHA-256>
     MH.pub.url(token)        → full link  MH.pub.current() → {prefix, token} | null */
Object.assign(T.en,{pub_bad:'This link is not valid',pub_badSub:'Check that the whole link was copied, or ask the organization for a new one.',pub_note:'You do not need an account for this page.'});
Object.assign(T.ar,{pub_bad:'هذا الرابط غير صالح',pub_badSub:'تأكد من نسخ الرابط كاملًا، أو اطلب رابطًا جديدًا من المؤسسة.',pub_note:'لا تحتاج إلى حساب لهذه الصفحة.'});
const PUB={routes:{}};
function pubCurrent(){const m=/^#f\/([a-z]{2,10})\.([A-Za-z0-9_-]{20,64})$/.exec(location.hash||'');return m?{prefix:m[1],token:m[1]+'.'+m[2]}:null}
function pubNewToken(prefix){const a=new Uint8Array(16);crypto.getRandomValues(a);return prefix+'.'+btoa(String.fromCharCode(...a)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
async function pubHash(token){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(String(token)));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const pubUrl=token=>location.origin+location.pathname+'#f/'+token;
const viewHTMLApp=viewHTML;
viewHTML=function(){const p=pubCurrent();if(!p&&!/^#f\//.test(location.hash||''))return viewHTMLApp();
 if(!SESSION.ready)return loadingView();const r=p&&PUB.routes[p.prefix];
 if(!r)return `<div class="pub-page">${emptyView('link_off',t('pub_bad'),t('pub_badSub'))}</div>`;
 return `<div class="pub-page">${safe(()=>r.view(p.token),'')}<p class="t-body-s muted pub-note">${ms('lock','sm')} ${t('pub_note')}</p></div>`};
window.addEventListener('hashchange',()=>{if(/^#f\//.test(location.hash||'')||document.querySelector('#main .pub-page'))render()});
document.head.insertAdjacentHTML('beforeend',`<style>.pub-page{max-width:720px;margin:0 auto;padding:16px;display:grid;gap:16px}.pub-note{display:flex;gap:6px;align-items:center;justify-content:center}</style>`);
window.MH.pub={route:(prefix,spec)=>{PUB.routes[prefix]=spec},newToken:pubNewToken,hash:pubHash,url:pubUrl,current:pubCurrent};
