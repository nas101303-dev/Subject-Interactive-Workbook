export interface VideoDiagnostic {
  kind: 'local_file' | 'insecure_http' | 'blob_url' | 'sandboxed_embed' | 'direct_https_video';
  src: string;
  tag: 'video' | 'iframe';
  message: string;
}

export interface CompanionVideoEmbed {
  id: string;
  title: string;
  embedUrl: string;
  provider: 'YouTube' | 'Vimeo' | 'Google Drive';
}

const ALLOWED_EMBED_HOSTS = new Set([
  'www.youtube.com',
  'youtube.com',
  'www.youtube-nocookie.com',
  'youtube-nocookie.com',
  'youtu.be',
  'player.vimeo.com',
  'vimeo.com',
  'drive.google.com',
]);

export function normalizeVideoToEmbedOrDirect(rawInput: string): {
  type: 'embed' | 'video';
  url: string;
  provider?: 'YouTube' | 'Vimeo' | 'Google Drive';
} | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:') return null;

  const host = parsed.hostname.toLowerCase();

  // YouTube watch / short / embed links
  if (host === 'youtu.be') {
    const videoId = parsed.pathname.replace(/^\/+/, '').split('/')[0];
    if (/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
      return {
        type: 'embed',
        url: `https://www.youtube.com/embed/${videoId}`,
        provider: 'YouTube',
      };
    }
  }

  if (
    host === 'www.youtube.com' ||
    host === 'youtube.com' ||
    host === 'www.youtube-nocookie.com' ||
    host === 'youtube-nocookie.com'
  ) {
    if (parsed.pathname.startsWith('/embed/')) {
      const videoId = parsed.pathname.split('/')[2] || '';
      if (/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
        return {
          type: 'embed',
          url: `https://www.youtube.com/embed/${videoId}`,
          provider: 'YouTube',
        };
      }
    }
    const vParam = parsed.searchParams.get('v');
    if (vParam && /^[a-zA-Z0-9_-]{6,20}$/.test(vParam)) {
      return {
        type: 'embed',
        url: `https://www.youtube.com/embed/${vParam}`,
        provider: 'YouTube',
      };
    }
  }

  // Vimeo links
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const match = parsed.pathname.match(/\/(?:video\/)?(\d{5,15})/);
    if (match) {
      return {
        type: 'embed',
        url: `https://player.vimeo.com/video/${match[1]}`,
        provider: 'Vimeo',
      };
    }
  }

  // Google Drive file links (/file/d/ID/view or /preview)
  if (host === 'drive.google.com') {
    const match = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]{10,100})/);
    if (match) {
      return {
        type: 'embed',
        url: `https://drive.google.com/file/d/${match[1]}/preview`,
        provider: 'Google Drive',
      };
    }
  }

  // Direct HTTPS video URL (.mp4, .webm, .ogg, or general CDN stream)
  return {
    type: 'video',
    url: parsed.toString(),
  };
}

export function inspectWorkbookHtmlMedia(htmlContent: string): {
  diagnostics: VideoDiagnostic[];
  companionEmbeds: CompanionVideoEmbed[];
} {
  if (!htmlContent || typeof DOMParser === 'undefined') {
    return { diagnostics: [], companionEmbeds: [] };
  }

  const doc = new DOMParser().parseFromString(htmlContent, 'text/html');
  const diagnostics: VideoDiagnostic[] = [];
  const companionEmbeds: CompanionVideoEmbed[] = [];
  const seenEmbeds = new Set<string>();

  // 1. Inspect <video> and <source> elements
  const videoElements = Array.from(doc.querySelectorAll('video'));
  videoElements.forEach((video) => {
    const sources: string[] = [];
    const directSrc = video.getAttribute('src')?.trim();
    if (directSrc) sources.push(directSrc);
    video.querySelectorAll('source').forEach((s) => {
      const src = s.getAttribute('src')?.trim();
      if (src) sources.push(src);
    });

    if (sources.length === 0) {
      diagnostics.push({
        kind: 'local_file',
        src: '(empty <video>)',
        tag: 'video',
        message: 'A <video> tag has no src or <source> URL.',
      });
      return;
    }

    sources.forEach((src) => {
      const lower = src.toLowerCase();
      if (lower.startsWith('data:video/')) {
        return; // Inline data URI video works inside srcDoc
      }
      if (lower.startsWith('blob:')) {
        diagnostics.push({
          kind: 'blob_url',
          src,
          tag: 'video',
          message: `Temporary browser blob URL ("${src}") cannot load after uploading.`,
        });
        return;
      }
      if (lower.startsWith('http://')) {
        diagnostics.push({
          kind: 'insecure_http',
          src,
          tag: 'video',
          message: `Insecure "http://" video URL ("${src}") is blocked inside an HTTPS app. Use "https://" instead.`,
        });
        return;
      }
      if (!lower.startsWith('https://')) {
        diagnostics.push({
          kind: 'local_file',
          src,
          tag: 'video',
          message: `Local or relative video path ("${src}") is missing because only the HTML file was uploaded.`,
        });
        return;
      }
      diagnostics.push({
        kind: 'direct_https_video',
        src,
        tag: 'video',
        message: `External HTTPS video ("${src}") detected. Ensure the host allows cross-origin playback and uses MP4 (H.264) or WebM.`,
      });
    });
  });

  // 2. Inspect <iframe> elements for YouTube / Vimeo / Google Drive embeds
  const iframeElements = Array.from(doc.querySelectorAll('iframe'));
  iframeElements.forEach((frame, idx) => {
    const src = frame.getAttribute('src')?.trim();
    if (!src) return;
    try {
      const parsed = new URL(src);
      const host = parsed.hostname.toLowerCase();
      if (parsed.protocol === 'http:') {
        diagnostics.push({
          kind: 'insecure_http',
          src,
          tag: 'iframe',
          message: `Insecure "http://" embed ("${src}") is blocked in HTTPS mode.`,
        });
        return;
      }
      if (parsed.protocol === 'https:' && ALLOWED_EMBED_HOSTS.has(host)) {
        const normalized = normalizeVideoToEmbedOrDirect(src);
        if (normalized && normalized.type === 'embed' && normalized.provider) {
          diagnostics.push({
            kind: 'sandboxed_embed',
            src,
            tag: 'iframe',
            message: `${normalized.provider} embed detected inside HTML. Because workbook HTML runs in an isolated sandbox, the player is also opened in the Companion Video Bar above.`,
          });
          if (!seenEmbeds.has(normalized.url)) {
            seenEmbeds.add(normalized.url);
            companionEmbeds.push({
              id: `embed_${idx}`,
              title: frame.getAttribute('title')?.trim() || `${normalized.provider} Video`,
              embedUrl: normalized.url,
              provider: normalized.provider,
            });
          }
        }
      }
    } catch {
      // Relative iframe src
      diagnostics.push({
        kind: 'local_file',
        src,
        tag: 'iframe',
        message: `Relative iframe path ("${src}") cannot load because only the HTML file was uploaded.`,
      });
    }
  });

  return { diagnostics, companionEmbeds };
}

export function replaceLocalVideoInHtml(
  htmlContent: string,
  targetSrc: string,
  replacementRawUrl: string
): string {
  const normalized = normalizeVideoToEmbedOrDirect(replacementRawUrl);
  if (!normalized) {
    throw new Error('Please enter a valid https:// video link (YouTube, Vimeo, Google Drive, or direct .mp4 URL).');
  }

  const doc = new DOMParser().parseFromString(htmlContent, 'text/html');
  let replaced = false;

  const videos = Array.from(doc.querySelectorAll('video'));
  for (const video of videos) {
    const directSrc = video.getAttribute('src')?.trim();
    const matchingSource = Array.from(video.querySelectorAll('source')).find(
      (s) => s.getAttribute('src')?.trim() === targetSrc
    );

    if (directSrc === targetSrc || matchingSource || targetSrc === '(empty <video>)') {
      if (normalized.type === 'embed') {
        const iframe = doc.createElement('iframe');
        iframe.setAttribute('src', normalized.url);
        iframe.setAttribute('title', `${normalized.provider || 'Embedded'} Video`);
        iframe.setAttribute('style', 'width:100%;aspect-ratio:16/9;border:0;border-radius:8px;');
        iframe.setAttribute(
          'allow',
          'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen'
        );
        iframe.setAttribute('allowfullscreen', '');
        video.replaceWith(iframe);
      } else {
        video.setAttribute('controls', '');
        video.setAttribute('playsinline', '');
        video.setAttribute('src', normalized.url);
        video.querySelectorAll('source').forEach((s) => s.remove());
      }
      replaced = true;
      break;
    }
  }

  if (!replaced) {
    const iframes = Array.from(doc.querySelectorAll('iframe'));
    for (const frame of iframes) {
      if (frame.getAttribute('src')?.trim() === targetSrc) {
        frame.setAttribute('src', normalized.url);
        replaced = true;
        break;
      }
    }
  }

  if (!replaced) {
    throw new Error(`Could not find media source "${targetSrc}" in the HTML.`);
  }

  return '<!doctype html>\n' + doc.documentElement.outerHTML;
}

const SANDBOX_SHIM_SCRIPT = `<script>(function(){
try{
var makeStore=function(){var m={};return{getItem:function(k){return Object.prototype.hasOwnProperty.call(m,k)?m[k]:null;},setItem:function(k,v){m[String(k)]=String(v);},removeItem:function(k){delete m[String(k)];},clear:function(){m={};},key:function(i){var keys=Object.keys(m);return i>=0&&i<keys.length?keys[i]:null;},get length(){return Object.keys(m).length;}};};
try{var t=window.localStorage;t.getItem('__t');}catch(e){try{Object.defineProperty(window,'localStorage',{value:makeStore(),configurable:true});}catch(_){}}
try{var s=window.sessionStorage;s.getItem('__t');}catch(e){try{Object.defineProperty(window,'sessionStorage',{value:makeStore(),configurable:true});}catch(_){}}
var virtualHash='';
var setHashSafely=function(rawHash){
  if(!rawHash||rawHash[0]!=='#')return;
  var prev=virtualHash||window.location.hash||'';
  virtualHash=rawHash;
  var updated=false;
  try{
    if(window.location.hash!==rawHash){window.location.hash=rawHash;}
    updated=(window.location.hash===rawHash);
  }catch(_){}
  if(!updated){
    try{
      var base=String(window.location.href||'about:srcdoc').split('#')[0];
      var ev=typeof HashChangeEvent==='function'
        ?new HashChangeEvent('hashchange',{oldURL:base+prev,newURL:base+rawHash})
        :new Event('hashchange');
      window.dispatchEvent(ev);
    }catch(_){}
  }
};
var scrollToHash=function(rawHash){
  if(!rawHash||rawHash==='#'||rawHash==='#top'){
    try{window.scrollTo({top:0,behavior:'smooth'});}catch(_){try{window.scrollTo(0,0);}catch(__){}}
    return;
  }
  var id=rawHash.slice(1);
  try{id=decodeURIComponent(id);}catch(_){}
  var el=document.getElementById(id)||(document.getElementsByName?document.getElementsByName(id)[0]:null);
  if(el&&el.scrollIntoView){try{el.scrollIntoView({behavior:'smooth',block:'start'});}catch(_){el.scrollIntoView();}}
};
try{
  if(window.history){
    var origR=window.history.replaceState,origP=window.history.pushState;
    var wrapHistory=function(orig,isPush){
      return function(state,title,url){
        try{return orig.apply(this,arguments);}catch(_){
          if(typeof url==='string'){
            var hashIdx=url.indexOf('#');
            if(hashIdx>=0){setHashSafely(url.slice(hashIdx));}
            if(isPush){try{window.dispatchEvent(new PopStateEvent('popstate',{state:state}));}catch(__){}}
          }
        }
      };
    };
    window.history.replaceState=wrapHistory(origR,false);
    window.history.pushState=wrapHistory(origP,true);
  }
}catch(_){}
window.addEventListener('click',function(ev){
  if(!ev||ev.defaultPrevented||ev.button!==0||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return;
  var node=(ev.composedPath&&ev.composedPath()[0])||ev.target;
  var a=node&&node.closest?node.closest('a[href]'):null;
  if(!a)return;
  var target=a.getAttribute('target');
  if(target&&target!=='_self')return;
  var raw=a.getAttribute('href');
  if(!raw)return;
  if(raw[0]==='#'){
    ev.preventDefault();
    setHashSafely(raw);
    scrollToHash(raw);
    return;
  }
  if(raw[0]==='/'&&raw[1]!=='/'){
    ev.preventDefault();
    var hashIdx=raw.indexOf('#');
    if(hashIdx>=0){
      var h=raw.slice(hashIdx);
      setHashSafely(h);
      scrollToHash(h);
    }else{
      try{window.dispatchEvent(new PopStateEvent('popstate',{state:null}));}catch(_){}
    }
  }
},false);
var report=function(msg){try{window.parent.postMessage({type:'__workbook_runtime_error',message:String(msg||'Runtime error').slice(0,300)},'*');}catch(_){}};
window.addEventListener('error',function(ev){if(ev&&ev.message){report(ev.message+(ev.lineno?' (line '+ev.lineno+')':''));}});
window.addEventListener('unhandledrejection',function(ev){var r=ev&&ev.reason;report(r&&r.message?r.message:String(r||'Unhandled promise rejection'));});
}catch(_){}
})();</script>`;

const COMMON_CDN_HOSTS = new Set([
  'cdn.jsdelivr.net',
  'unpkg.com',
  'cdnjs.cloudflare.com',
  'esm.sh',
  'cdn.skypack.dev',
  'cdn.tailwindcss.com',
  'ga.jspm.io',
]);

export function detectExternalModuleOrigin(htmlContent: string): string | null {
  if (!htmlContent || typeof DOMParser === 'undefined') return null;
  try {
    const doc = new DOMParser().parseFromString(htmlContent, 'text/html');
    const scripts = Array.from(doc.querySelectorAll('script[type="module"][src]'));
    for (const s of scripts) {
      const raw = s.getAttribute('src')?.trim();
      if (!raw) continue;
      try {
        const parsed = new URL(raw);
        if (parsed.protocol === 'https:' && !COMMON_CDN_HOSTS.has(parsed.hostname.toLowerCase())) {
          return parsed.origin;
        }
      } catch {
        // ignore relative paths
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function prepareWorkbookSrcDoc(htmlContent: string): string {
  if (!htmlContent) return '';
  // Remove crossorigin from stylesheet links so opaque-origin srcDoc doesn't fail CSS loads unnecessarily
  const cleaned = htmlContent.replace(
    /<link\b([^>]*?)\s+crossorigin(?:=(?:"[^"]*"|'[^']*'|[^\s>]+))?([^>]*)>/gi,
    (full, before: string, after: string) => {
      if (/rel\s*=\s*["']?stylesheet["']?/i.test(full)) {
        return `<link${before}${after}>`;
      }
      return full;
    }
  );
  if (/<head[^>]*>/i.test(cleaned)) {
    return cleaned.replace(/<head[^>]*>/i, (match) => `${match}\n${SANDBOX_SHIM_SCRIPT}`);
  }
  if (/<html[^>]*>/i.test(cleaned)) {
    return cleaned.replace(/<html[^>]*>/i, (match) => `${match}\n<head>${SANDBOX_SHIM_SCRIPT}</head>`);
  }
  return `<!doctype html><html><head><meta charset="UTF-8">${SANDBOX_SHIM_SCRIPT}</head><body>${cleaned}</body></html>`;
}

