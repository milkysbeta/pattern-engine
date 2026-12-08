/* ============================== MIDI · external control ==============================
   Web MIDI → any slider / toggle / select in the panel, plus a few actions.
   LEARN: click a control, then move a knob/fader (or hit a pad) to bind it.
   LEARN MIX: move faders one after another → bound to the PATTERN MIX weights in order.
   Mappings persist in localStorage. Also exposes window.monoControl so other inputs
   (gesture, OSC bridge, …) can drive the same parameters. */
(function(){
"use strict";
if(typeof EMBED!=="undefined"&&EMBED)return;

const MKEY="mono.midi.map";
const MIX_KEYS=SECTIONS.find(s=>s.id==="mix").params.map(p=>p.k);
const ACTIONS={
  "@next":  {l:"next look", run:()=>nextLook()},
  "@random":{l:"random all",run:()=>{tweenTo(randomAll(),morphDur());toast("RANDOM · ALL");}},
  "@png":   {l:"save png",  run:()=>exportPNG()},
};

let map=load();          /* "cc:ch:num" | "note:ch:num"  →  param key or @action */
let access=null, learnOn=false, learnTarget=null, mixQueue=null;
const lastVal={};        /* for relative/toggle edges */

function load(){try{return JSON.parse(localStorage.getItem(MKEY))||{};}catch{return {};}}
function save(){localStorage.setItem(MKEY,JSON.stringify(map));renderBadges();renderList();}
const label=t=>t[0]==="@"?ACTIONS[t].l:(defs[t]?defs[t].l:t);
const srcName=id=>{const [ty,ch,n]=id.split(":");return (ty==="cc"?"CC":"NOTE")+n+(ch!=="0"?" ·ch"+(+ch+1):"");};

/* ---------- applying values ---------- */
const dirty=new Set();let syncQueued=false;
function queueSync(k){
  dirty.add(k);
  if(syncQueued)return;syncQueued=true;
  requestAnimationFrame(()=>{syncQueued=false;syncUI([...dirty]);dirty.clear();saveState();});
}
/* set a parameter from a normalised 0..1 value */
function setNorm(k,u){
  const p=defs[k];if(!p)return;
  u=Math.min(1,Math.max(0,u));
  if(p.type==="toggle"){state[k]=u>=0.5?1:0;delete tweens[k];}
  else if(p.type==="select"){
    const o=p.options;const v=parseFloat(o[Math.min(o.length-1,Math.floor(u*o.length))][0]);
    if(v===state[k])return;
    state[k]=v;
    if(k==="renderScale")resize(true);
    if(k==="rdSeed")rdSeed();
  }else{
    let v=p.min+(p.max-p.min)*u;
    if(p.step>=1)v=Math.round(v/p.step)*p.step;
    tweenTo({[k]:v},0.07);   /* tiny glide hides 7-bit stepping */
    lastVal[k]=v;
  }
  queueSync(k);
}

/* ---------- MIDI input ---------- */
function onMsg(e){
  const [st,d1,d2=0]=e.data;const type=st&0xf0,ch=st&0x0f;
  let id,u,press=false;
  if(type===0xb0){id="cc:"+ch+":"+d1;u=d2/127;press=d2>63;}
  else if(type===0x90&&d2>0){id="note:"+ch+":"+d1;u=1;press=true;}
  else if(type===0x80||(type===0x90&&d2===0)){id="note:"+ch+":"+d1;u=0;}
  else return;
  flash(srcName(id));

  if(mixQueue&&id.startsWith("cc")){
    if(map[id])return setFrom(id,u,press);           /* already used → just play it */
    const k=mixQueue.shift();map[id]=k;save();
    toast("MIX · "+label(k)+" ← "+srcName(id));
    if(!mixQueue.length){mixQueue=null;setLearn(false);toast("MIX · ALL "+MIX_KEYS.length+" MAPPED");}
    else status("move the fader for: "+label(mixQueue[0]));
    return;
  }
  if(learnOn&&learnTarget){
    if(id.startsWith("note")&&u===0)return;          /* bind on the press, not release */
    for(const s in map)if(map[s]===learnTarget)delete map[s];
    map[id]=learnTarget;save();
    toast("MIDI · "+label(learnTarget)+" ← "+srcName(id));
    pick(null);return;
  }
  setFrom(id,u,press);
}
function setFrom(id,u,press){
  const t=map[id];if(!t)return;
  if(t[0]==="@"){if(press&&!lastVal[id])ACTIONS[t].run();lastVal[id]=press;return;}
  const p=defs[t];
  /* pads on a toggle flip it instead of momentary on/off */
  if(p.type==="toggle"&&id.startsWith("note")){if(u>0)setNorm(t,state[t]>0.5?0:1);return;}
  setNorm(t,u);
}

function bindInputs(){
  if(!access)return;
  const names=[];
  access.inputs.forEach(i=>{i.onmidimessage=onMsg;names.push(i.name);});
  $("midiDev").textContent=names.length?"● "+names.join(" · "):"no MIDI devices — plug one in";
  $("midiDev").classList.toggle("on",names.length>0);
}
async function enable(){
  if(!navigator.requestMIDIAccess){status("this browser has no Web MIDI — use Chrome, Edge or Brave");return;}
  try{
    access=await navigator.requestMIDIAccess();
    access.onstatechange=bindInputs;bindInputs();
    $("midiOn").classList.add("active");$("midiOn").textContent="MIDI ON";
    localStorage.setItem(MKEY+".auto","1");
  }catch(err){status("MIDI blocked: "+(err.message||err.name));}
}

/* ---------- learn UI ---------- */
function setLearn(on){
  learnOn=on;document.body.classList.toggle("midiLearn",on);
  $("midiLearn").classList.toggle("active",on);
  if(!on){pick(null);mixQueue=null;status("");}
  else if(!access)enable();
  if(on&&!mixQueue)status("click a control, then move a knob / fader or hit a pad");
}
function pick(k){
  document.querySelectorAll(".midiPick").forEach(e=>e.classList.remove("midiPick"));
  learnTarget=k;
  if(!k)return;
  const row=rowOf(k);if(row)row.classList.add("midiPick");
  status("waiting for MIDI → "+label(k));
}
function rowOf(k){
  if(k[0]==="@")return document.querySelector('[data-midi-act="'+k+'"]');
  const el=inputs[k];if(!el)return null;
  return (el.sl||el).closest(".ctl");
}
function status(t){$("midiStatus").textContent=t;}
let flashT=null;
function flash(t){const el=$("midiAct");el.textContent=t;el.classList.add("hit");clearTimeout(flashT);flashT=setTimeout(()=>el.classList.remove("hit"),140);}

/* click-to-pick, captured before the slider itself reacts */
document.addEventListener("pointerdown",e=>{
  if(!learnOn||mixQueue)return;
  const act=e.target.closest("[data-midi-act]");
  const row=e.target.closest("#controls .ctl");
  let k=null;
  if(act)k=act.dataset.midiAct;
  else if(row){for(const key in inputs){const el=inputs[key];if((el.sl||el).closest(".ctl")===row){k=key;break;}}}
  if(!k)return;
  e.preventDefault();e.stopPropagation();pick(k);
},true);
document.addEventListener("click",e=>{if(learnOn&&!mixQueue&&e.target.closest("[data-midi-act],#controls .ctl")){e.preventDefault();e.stopPropagation();}},true);

function renderBadges(){
  document.querySelectorAll(".midiBadge").forEach(b=>b.remove());
  for(const id in map){
    const row=rowOf(map[id]);if(!row)continue;
    const b=document.createElement("span");b.className="midiBadge";b.textContent=srcName(id);
    (row.querySelector("label")||row).appendChild(b);
  }
}
function renderList(){
  const host=$("midiList");host.innerHTML="";
  const ids=Object.keys(map).sort((a,b)=>label(map[a]).localeCompare(label(map[b])));
  if(!ids.length){host.innerHTML='<div class="hint">no mappings yet</div>';return;}
  ids.forEach(id=>{
    const r=document.createElement("div");r.className="midiMap";
    r.innerHTML="<span>"+srcName(id)+"</span><span>"+label(map[id])+"</span>";
    const x=document.createElement("button");x.textContent="×";x.title="remove";
    x.onclick=()=>{delete map[id];save();};
    r.appendChild(x);host.appendChild(r);
  });
}

/* ---------- panel section ---------- */
const sec=document.createElement("div");sec.className="section";sec.id="midiSec";
sec.innerHTML=`
  <div class="secTitle">MIDI · external control</div>
  <div class="btnRow">
    <button id="midiOn" style="flex:1">ENABLE MIDI</button>
    <button id="midiLearn" style="flex:1">LEARN</button>
    <button id="midiMix" style="flex:1" title="move faders one by one → mix weights in order">LEARN MIX</button>
  </div>
  <div class="btnRow" style="margin-top:6px">
    ${Object.keys(ACTIONS).map(a=>`<button class="midiActBtn" data-midi-act="${a}" style="flex:1">${ACTIONS[a].l.toUpperCase()}</button>`).join("")}
  </div>
  <div class="midiInfo"><span id="midiDev">MIDI off</span><span id="midiAct"></span></div>
  <div class="hint" id="midiStatus"></div>
  <div id="midiList"></div>
  <div class="btnRow" style="margin-top:6px"><button id="midiClear" style="flex:1">CLEAR ALL MAPPINGS</button></div>`;
const presetSec=$("presetName").closest(".section");
presetSec.parentNode.insertBefore(sec,presetSec);

$("midiOn").onclick=()=>{if(!access)enable();};
$("midiLearn").onclick=()=>setLearn(!learnOn);
$("midiMix").onclick=()=>{
  if(mixQueue){setLearn(false);return;}
  setLearn(true);mixQueue=MIX_KEYS.filter(k=>!Object.values(map).includes(k));
  if(!mixQueue.length){mixQueue=null;setLearn(false);toast("MIX · already fully mapped");return;}
  status("move the fader for: "+label(mixQueue[0])+"  (LEARN to stop)");
};
document.querySelectorAll(".midiActBtn").forEach(b=>b.onclick=()=>{if(!learnOn)ACTIONS[b.dataset.midiAct].run();});
$("midiClear").onclick=()=>{if(confirm("Remove all MIDI mappings?")){map={};save();}};
window.addEventListener("keydown",e=>{if(e.key==="Escape"&&learnOn)setLearn(false);});

renderBadges();renderList();
if(localStorage.getItem(MKEY+".auto")==="1")enable();

/* ---------- generic control API (gesture / OSC / scripts) ---------- */
window.monoControl={
  keys:()=>Object.keys(defs),
  mixKeys:()=>MIX_KEYS.slice(),
  get:k=>state[k],
  set:(k,v)=>{const p=defs[k];if(!p)return;if(p.type||p.max===undefined){state[k]=v;queueSync(k);}else setNorm(k,(v-p.min)/(p.max-p.min));},
  setNorm,
  action:a=>ACTIONS["@"+a]&&ACTIONS["@"+a].run(),
  /* feed raw MIDI bytes, e.g. from a WebSocket bridge */
  midi:bytes=>onMsg({data:bytes}),
};
})();
