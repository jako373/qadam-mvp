import { motionConfig } from './lib/motion-config.js';

const INTRO_KEY='qadam.public.intro.v1';
const PREF_KEY='qadam.public.motion';
export function claimIntro(storage) {
  try { if(!storage || storage.getItem(INTRO_KEY))return false;storage.setItem(INTRO_KEY,'seen');return true; } catch { return false; }
}
export function introDuration(config=motionConfig) {
  const value=Number(config.introMs);return Number.isFinite(value)?Math.min(2500,Math.max(0,value)):2000;
}
export function motionAllowed({config=motionConfig,reduced=false,disabled=false,lowPower=false}={}) {
  return config.enabled!==false&&!reduced&&!disabled&&!lowPower;
}

function showIntro(root,language,duration) {
  const overlay=document.createElement('div');overlay.className='qadam-intro';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','QADAM');
  overlay.innerHTML=`<div class="qadam-intro-brand"><span>Q</span><strong>QADAM</strong></div><svg class="qadam-intro-scene" viewBox="0 0 360 160" aria-hidden="true"><path class="intro-stairs" d="M14 140h82v-34h64V72h64V38h64V18h58"/><g class="intro-traveller"><rect x="3" y="0" width="8" height="8" fill="#d8aa3a"/><path d="M1 9h12v8H1zM-3 10h4v4h-4zM13 10h4v4h-4zM2 17h4v8H2zM8 17h4v8H8z" fill="#17625c"/></g><rect x="289" y="2" width="46" height="46" rx="12" fill="#17625c"/><text x="312" y="34" text-anchor="middle" fill="#fff" font-size="30" font-weight="800">Q</text></svg><p>${language==='ru'?'Каждый шаг важен.':'Әр қадам маңызды.'}</p><button type="button" data-intro-skip>${language==='ru'?'Пропустить':'Өткізіп жіберу'} <span aria-hidden="true">→</span></button>`;
  overlay.style.setProperty('--intro-duration',`${duration}ms`);
  const focused=document.activeElement;
  document.body.append(overlay);
  const background=[...document.body.children].filter(element=>element!==overlay).map(element=>[element,element.inert]);
  for(const [element]of background)element.inert=true;
  root.classList.add('public-intro-running');
  let finished=false;
  const finish=()=>{
    if(finished)return;finished=true;clearTimeout(timer);overlay.remove();for(const[element,wasInert]of background)element.inert=wasInert;
    root.classList.remove('public-intro-running');root.classList.add('public-entering');
    if(focused?.isConnected&&focused!==document.body)focused.focus({preventScroll:true});
  };
  const timer=setTimeout(finish,duration);
  overlay.querySelector('[data-intro-skip]').addEventListener('click',finish);
  overlay.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();finish();}if(event.key==='Tab'){event.preventDefault();overlay.querySelector('button').focus();}});
  overlay.querySelector('button').focus({preventScroll:true});
  return finish;
}

export function mountPublicMotion(root,{language='kk',config=motionConfig}={}) {
  if(!root?.matches?.('[data-public-page]'))return()=>{};
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  const lowPower=Boolean(navigator.connection?.saveData||(navigator.deviceMemory&&navigator.deviceMemory<=2));
  let local,session;try{local=window.localStorage;}catch{}try{session=window.sessionStorage;}catch{}
  let disabled=false;try{disabled=local?.getItem(PREF_KEY)==='off';}catch{}
  const firstVisit=claimIntro(session);
  const toggle=root.querySelector('[data-motion-toggle]');
  const effects=[];let firstPaint=true;
  const stopEffects=()=>{while(effects.length)effects.pop()();root.classList.remove('is-motion','public-intro-running','has-card-light');root.querySelectorAll('.is-revealing').forEach(element=>element.classList.remove('is-revealing'));};
  const refresh=()=>{
    stopEffects();
    const enabled=motionAllowed({config,reduced:media.matches,disabled,lowPower});
    if(toggle){toggle.hidden=false;toggle.disabled=config.enabled===false||media.matches||lowPower;toggle.setAttribute('aria-pressed',String(!enabled));toggle.title=media.matches?(language==='ru'?'Анимация отключена настройкой устройства':'Анимация құрылғы баптауында өшірілген'):'';}
    if(!enabled){firstPaint=false;return;}
    root.classList.add('is-motion');
    if(firstPaint&&firstVisit&&config.intro&&introDuration(config)>0)effects.push(showIntro(root,language,introDuration(config)));
    else root.classList.add('public-entering');
    firstPaint=false;
    if(config.reveal&&'IntersectionObserver'in window){
      const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-revealing');observer.unobserve(entry.target);}}),{threshold:.12});
      root.querySelectorAll('[data-reveal]').forEach(element=>observer.observe(element));effects.push(()=>observer.disconnect());
    }
    const track=root.querySelector('[data-marquee-track]');
    if(!config.marquee||!('IntersectionObserver'in window))root.classList.add('no-marquee');else root.classList.remove('no-marquee');
    let marqueeVisible=false;
    const marqueeState=()=>track?.classList.toggle('is-paused',!marqueeVisible||document.hidden);
    if(config.marquee&&track&&'IntersectionObserver'in window){track.classList.add('is-paused');const observer=new IntersectionObserver(entries=>{marqueeVisible=entries[0].isIntersecting;marqueeState();});observer.observe(track.parentElement);effects.push(()=>observer.disconnect());}
    const svg=root.querySelector('[data-dot-word]');
    const animations=[];let dotsVisible=false;
    if(config.dots&&svg&&'IntersectionObserver'in window){
      svg.querySelectorAll('circle').forEach((circle,index)=>{
        for(const [axis,range]of[['cx',24],['cy',16]]){
          const value=Number(circle.getAttribute(axis));const offset=((index*17+(axis==='cx'?7:3))%range)-range/2;
          const animation=document.createElementNS('http://www.w3.org/2000/svg','animate');
          for(const [key,val]of Object.entries({attributeName:axis,values:`${value+offset};${value};${value};${value+offset}`,keyTimes:'0;.32;.72;1',dur:'7s',repeatCount:'indefinite'}))animation.setAttribute(key,val);
          circle.append(animation);animations.push(animation);
        }
      });
      svg.pauseAnimations?.();
      const observer=new IntersectionObserver(entries=>{dotsVisible=entries[0].isIntersecting;if(dotsVisible&&!document.hidden)svg.unpauseAnimations?.();else svg.pauseAnimations?.();});observer.observe(svg);effects.push(()=>observer.disconnect());
      effects.push(()=>{animations.forEach(animation=>animation.remove());svg.unpauseAnimations?.();});
    }
    const pointer=(event)=>{const card=event.target.closest('[data-card-light]');if(!card||!root.contains(card))return;const bounds=card.getBoundingClientRect();card.style.setProperty('--card-x',`${event.clientX-bounds.left}px`);card.style.setProperty('--card-y',`${event.clientY-bounds.top}px`);};
    if(config.cardLight&&window.matchMedia('(hover: hover) and (pointer: fine)').matches){root.classList.add('has-card-light');root.addEventListener('pointermove',pointer);effects.push(()=>root.removeEventListener('pointermove',pointer));}
    const demo=root.querySelector('[data-public-demo]');
    let demoTimer;
    const stopDemo=()=>{clearTimeout(demoTimer);demoTimer=undefined;};
    if(config.demoAutoplay&&demo){demoTimer=setTimeout(()=>{if(!document.hidden)demo.dispatchEvent(new CustomEvent('qadam:demo-step',{detail:{present:true}}));},4500);for(const type of ['pointerdown','keydown','input','focusin'])demo.addEventListener(type,stopDemo,{once:true,capture:true});if('IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)stopDemo();});observer.observe(demo);effects.push(()=>observer.disconnect());}effects.push(()=>{stopDemo();for(const type of ['pointerdown','keydown','input','focusin'])demo.removeEventListener(type,stopDemo,{capture:true});});}
    const visibility=()=>{marqueeState();if(document.hidden){stopDemo();svg?.pauseAnimations?.();}else if(dotsVisible)svg?.unpauseAnimations?.();};
    document.addEventListener('visibilitychange',visibility);effects.push(()=>document.removeEventListener('visibilitychange',visibility));
  };
  const change=()=>refresh();const click=()=>{disabled=!disabled;try{local?.setItem(PREF_KEY,disabled?'off':'on');}catch{}refresh();};
  toggle?.addEventListener('click',click);media.addEventListener('change',change);refresh();
  const action=root.querySelector('[data-context-cta]');let actionObserver;
  if(config.contextAction&&action&&'IntersectionObserver'in window){actionObserver=new IntersectionObserver(entries=>{action.hidden=entries[0].isIntersecting;},{threshold:0});const hero=root.querySelector('[data-public-hero]');if(hero)actionObserver.observe(hero);}
  return()=>{stopEffects();actionObserver?.disconnect();if(action)action.hidden=true;toggle?.removeEventListener('click',click);media.removeEventListener('change',change);root.classList.remove('public-entering','no-marquee');};
}
