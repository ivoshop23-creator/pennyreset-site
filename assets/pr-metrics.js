// Enter the GA4 web stream ID here. Empty = no external tracking.
(() => {
  const id = 'G-S2T867TSWY';
  const debug = ['localhost','127.0.0.1'].includes(location.hostname);
  if (!debug && (location.hostname !== 'pennyreset.pro' || !/^G-[A-Z0-9]+$/.test(id))) return;
  const path = location.pathname.replace(/index\.html$/, '');
  const params = new URLSearchParams(location.search);
  const clean = new URL(path, location.origin);
  for (const key of ['utm_source','utm_medium','utm_campaign','utm_content']) {
    const value = params.get(key);
    if (value && /^[a-z0-9_.-]{1,90}$/i.test(value)) clean.searchParams.set(key,value);
  }
  const ref = document.referrer ? new URL(document.referrer) : null;
  const referrals = ['chatgpt.com','chat.openai.com','perplexity.ai','claude.ai','gemini.google.com','copilot.microsoft.com','pinterest.com','pin.it','bing.com','google.com'];
  const source = clean.searchParams.get('utm_source')?.toLowerCase() ||
    referrals.find(domain => ref && (ref.hostname === domain || ref.hostname.endsWith('.'+domain))) ||
    (ref ? 'other' : 'direct_or_unknown');
  function read(store,key) { try { return window[store].getItem(key); } catch { return null; } }
  function write(store,key,value) { try { window[store].setItem(key,value); } catch {} }
  const choice = 'pr_metrics_v1';
  const session = 'pr_entry_v1';
  let running = false;
  function start() {
    if (running || navigator.globalPrivacyControl) return;
    running = true;
    let entry;
    try { entry = JSON.parse(read('sessionStorage',session)); } catch {}
    if (!entry || Date.now()-entry.time > 1800000 || clean.searchParams.has('utm_source') || (ref && ref.origin!==location.origin)) {
      entry = {pr_source:source,pr_pin:clean.searchParams.get('utm_content') || 'none',pr_landing:path};
    }
    entry.time = Date.now();
    write('sessionStorage',session,JSON.stringify(entry));
    const common = {pr_source:entry.pr_source,pr_pin:entry.pr_pin,pr_landing:entry.pr_landing,
      page_location:clean.href,page_referrer:ref?.origin || ''};
    window.dataLayer = window.dataLayer || [];
    function tag(){window.dataLayer.push(arguments);}
    if (!debug) {
      tag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'granted'});
      tag('js',new Date());
      tag('config',id,{...common,send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false});
      const s = document.createElement('script');
      s.async = true;
      s.src = 'https://www.googletagmanager.com/gtag/js?id='+id;
      document.head.append(s);
    }
    function send(event,extra={}) {
      if (running) tag('event',event,{...common,...extra});
    }
    send('page_view');
    if (path === '/') send('view_offer');
    let used=false;
    function use(){
      if (!used && path.startsWith('/tools/')) {used=true;send('calculator_used');}
    }
    document.addEventListener('input',e=>{if(e.target.matches('input')) use();});
    document.addEventListener('click',e=>{
      if (e.target.closest('.chip')) use();
      const a=e.target.closest('a');
      if(!a) return;
      if(a.hasAttribute('download')) send('pdf_click');
      if(a.hasAttribute('data-offer')) send('offer_click');
      if(a.hostname==='app.lava.top') send('checkout_click',{placement:a.closest('.sticky')?'sticky':a.closest('header')?'hero':a.closest('#pricing')?'pricing':'bottom'});
    });
  }
  if (debug) { start();return; }
  if(navigator.globalPrivacyControl) return;
  const settings=document.createElement('button');
  settings.textContent='Analytics settings';
  settings.style.cssText='background:transparent;color:inherit;border:0;text-decoration:underline;font:inherit;cursor:pointer';
  (document.querySelector('footer')||document.body).append(settings);
  const panel=document.createElement('div');
  panel.setAttribute('aria-label','Optional analytics');
  panel.setAttribute('role','region');
  panel.style.cssText='position:fixed;z-index:9999;max-width:420px;left:12px;right:12px;bottom:12px;background:white;color:#243c30;padding:18px;box-shadow:0 3px 25px #0003;border-radius:12px;font:16px/1.45 system-ui';
  panel.innerHTML='May we use Google Analytics cookies to measure visits, downloads and checkout clicks? <a style="color:inherit" href="/privacy.html">Privacy</a><br>';
  for (const answer of ['Decline','Allow']){
    const button=document.createElement('button');
    button.textContent=answer;
    button.style.cssText='padding:10px 18px;margin:10px 8px 0 0;background:#214833;color:white;border:0;border-radius:8px;font:inherit;cursor:pointer';
    button.onclick=()=>{
      write('localStorage',choice,answer);
      panel.hidden=true;
      if(answer==='Allow') start();
      else if(running) {
        running=false;
        window['ga-disable-'+id]=true;
        write('sessionStorage',session,'');
        location.reload();
      }
    };
    panel.append(button);
  }
  document.body.append(panel);
  settings.onclick=()=>{panel.hidden=false;panel.querySelector('button').focus();};
  const previous=read('localStorage',choice);
  panel.hidden=!!previous;
  if(previous==='Allow') start();
})();