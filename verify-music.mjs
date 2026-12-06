import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const code = fs.readFileSync(new URL('./dist/music.js',import.meta.url),'utf8');
function fixture({protocol='http:',api=true}={}) {
  const nodes = new Map(), timers = new Map(), instances = []; let next=0;
  function element(id='') {
    const attrs = new Map(), listeners = {};
    return {id,hidden:false,textContent:'',classList:{toggle(){}},listeners,
      setAttribute(k,v){attrs.set(k,v);},getAttribute(k){return attrs.get(k);},
      addEventListener(k,fn){listeners[k]=fn;},remove(){nodes.delete('#'+this.id);},
      replaceChildren(el){nodes.set('#'+el.id,el);},pause(){},play(){return Promise.resolve();}};
  }
  ['music-toggle','music-dock','music-status','music','youtube-player-slot','music-source','music-title','music-close','youtube-player'].forEach(id=>nodes.set('#'+id,element(id)));
  const doc={hidden:false,listeners:{},querySelector:s=>nodes.get(s)||null,createElement:()=>element(),head:{append(el){nodes.set('#'+el.id,el);}},addEventListener(k,fn){this.listeners[k]=fn;}};
  class Player {
    constructor(id,options){this.options=options;this.state=-1;this.muted=false;this.plays=0;instances.push(this);}
    getIframe(){return nodes.get('#youtube-player');}getPlayerState(){return this.state;}getVolume(){return 80;}isMuted(){return this.muted;}
    unMute(){this.muted=false;}playVideo(){this.plays++;}pauseVideo(){this.state=2;}seekTo(){}destroy(){}
    ready(){this.options.events.onReady({target:this});}stateEvent(state){this.state=state;this.options.events.onStateChange({data:state});}
  }
  const context={document:doc,location:{protocol,origin:'http://localhost:5173'},setTimeout(fn){timers.set(++next,fn);return next;},clearTimeout(id){timers.delete(id);},addEventListener(){},WEDDING:{youtubeVideoId:'ivrumxRUz_Y',musicTitle:'Wedding Nasheed',musicUrl:''}};
  context.window=context;if(api)context.YT={Player};vm.createContext(context);vm.runInContext(code,context);
  return {nodes,doc,context,instances,Player,start:context.invitationMusic.start,stop:context.invitationMusic.stop};
}
{
  const f=fixture();f.start();const p=f.instances[0];
  assert.equal(p.options.videoId,'ivrumxRUz_Y');assert.equal(p.options.playerVars.origin,'http://localhost:5173');
  assert.equal(f.nodes.get('#music-dock').hidden,false);
  f.stop();p.ready();assert.equal(p.plays,0,'cancelling before player ready prevents late playback');
  f.start();assert.equal(p.plays,1);p.stateEvent(1);
  assert.equal(f.nodes.get('#music-toggle').getAttribute('aria-pressed'),'true');
  f.nodes.get('#music-toggle').onclick();assert.equal(p.state,2);assert.equal(f.nodes.get('#music-dock').hidden,true);
  f.start();p.options.events.onAutoplayBlocked();assert.equal(f.nodes.get('#music-toggle').getAttribute('aria-pressed'),'false');
  assert.match(f.nodes.get('#music-status').textContent,/Ketuk/);
  f.nodes.get('#music-toggle').onclick();p.stateEvent(1);f.nodes.get('#music-close').onclick();assert.equal(p.state,2);
  f.start();p.stateEvent(1);f.doc.hidden=true;f.doc.listeners.visibilitychange();assert.equal(p.state,2);
  f.doc.hidden=false;f.start();p.options.events.onError({data:153});assert.equal(f.nodes.get('#music-toggle').getAttribute('aria-pressed'),'false');
  assert.match(f.nodes.get('#music-status').textContent,/tautan web/);
}
{
  const f=fixture({api:false});f.start();f.stop();f.context.YT={Player:f.Player};f.context.onYouTubeIframeAPIReady();
  const p=f.instances[0];p.ready();assert.equal(p.plays,0);f.start();assert.equal(p.plays,1,'can restart after cancelling script load');
}
{
  const f=fixture({protocol:'file:'});f.start();assert.equal(f.instances.length,0);assert.match(f.nodes.get('#music-status').textContent,/tautan web/);
}
console.log('PASS: video configuration, cancellation during loading, speaker start/stop, close, autoplay block, tab pause, player errors and file preview notice.');
