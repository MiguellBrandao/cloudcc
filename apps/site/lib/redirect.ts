import { LANG_KEY, prefixedLocales } from '@/i18n/config';

/**
 * Inline script for the English home page. On a visit to `/` it maps `navigator.languages` to one of the
 * site's languages and redirects there. It never runs for crawlers, and never once the visitor has picked
 * a language by hand (saved by the language switcher under LANG_KEY).
 */
export const redirectScript = `(function(){try{
if(location.pathname!=='/')return;
var ua=navigator.userAgent||'';
if(navigator.webdriver||/bot|crawl|spider|slurp|mediapartners|facebookexternalhit|embedly|preview|lighthouse|headless/i.test(ua))return;
if(localStorage.getItem(${JSON.stringify(LANG_KEY)}))return;
var have=${JSON.stringify(prefixedLocales)};
var langs=navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||'en'];
var pick='en';
for(var i=0;i<langs.length;i++){
var t=String(langs[i]).toLowerCase(),b=t.split('-')[0],c=null;
if(b==='en'){c='en';}
else if(b==='pt'){c=t==='pt-br'?'pt-BR':'pt-PT';}
else if(b==='zh'){c='zh-TW';}
else if(b==='in'||b==='id'){c='id';}
else if(have.indexOf(b)>=0){c=b;}
if(c){pick=c;break;}
}
if(pick!=='en')location.replace('/'+pick+'/'+location.search+location.hash);
}catch(e){}})();`;
