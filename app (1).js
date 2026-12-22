const $=s=>document.querySelector(s);
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{alert('Storage is full or blocked. This chat was not saved.')}};
const esc=s=>s.replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const md=s=>esc(s).split('```').map((p,i)=>i%2?`<pre><button data-a="code">Copy code</button><code>${p.replace(/^\w*\n/,'')}</code></pre>`:p.replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/`([^`]+)`/g,'<code>$1</code>')).join('');
let chats=load('chats',[]),cur=null,timer=null,screen='welcome',draft='';
if(load('light',false))document.documentElement.classList.add('light');
const card=(go,t,d)=>`<button class="card" data-go="${go}"><b>${t}</b><p>${d}</p></button>`;
const chat=()=>chats.find(c=>c.id===cur);

const views={
welcome:()=>`<div class="center"><div class="orb"></div><h1>STORMY AI</h1><p>ONE APP. MANY AI MINDS.</p><p>Demo mode: replies are scripted, not from a real AI.</p><button class="primary" data-go="home">Enter Stormy</button></div>`,
home:()=>`<h2>What shall we do?</h2>${card('new','Start a chat','Try the chat in demo mode')}${card('voice','Talk','Voice input and spoken replies')}${card('files','Images and documents','Preview a file')}${card('tools','AI tools','Translate, write, code')}${card('history','History','Find past chats')}${card('models','Models','See provider status')}`,
chat:()=>{const c=chat();return `<div class="row"><h2 style="flex:1;margin:0">Chat</h2><button data-go="new">New chat</button></div>${c?.m.length?'':'<p>Ask anything to test the demo. Type /error to test the retry button.</p>'}<div id="log">${(c?.m||[]).map(bubble).join('')}</div><div class="row"><textarea id="box" rows="2" placeholder="Message Stormy">${esc(draft)}</textarea>${timer?'<button data-a="stop">Stop</button>':'<button class="primary" data-a="send">Send</button>'}</div>`},
models:()=>`<h2>Models</h2><div class="card"><b>Stormy Demo</b><p>Available. Scripted text only.</p></div>${['OpenAI GPT','Anthropic Claude','Google Gemini'].map(n=>`<div class="card"><b>${n}</b><p>Not connected. Needs the Stage 2 backend.</p></div>`).join('')}`,
voice:()=>`<div class="center"><h2>Voice</h2><button class="orb" id="orb" data-a="listen" aria-label="Start microphone"></button><p id="heard">Tap the orb and speak.</p><button data-a="say">Speak a demo reply</button> <button data-a="quiet">Stop audio</button><p>Uses your browser's speech features. Support varies, and listening usually needs internet.</p></div>`,
files:()=>`<h2>Images and documents</h2><input type="file" id="file" accept="image/*,.pdf,.txt"><div id="preview"><p>Choose a file to preview it. It stays on your phone and is not analyzed in demo mode.</p></div>`,
tools:()=>`<h2>AI tools</h2>${[['Translate','Translate this into French: '],['Write','Help me write: '],['Code','Help me with this code: ']].map(([t,p])=>`<button class="card" data-a="tool" data-v="${p}"><b>${t}</b></button>`).join('')}<p>Image generation needs a connected provider.</p>`,
history:()=>`<h2>History</h2><input id="search" placeholder="Search chats" style="width:100%"><div id="list">${list('')}</div>`,
settings:()=>`<h2>Settings</h2><button class="card" data-a="theme">Switch light or dark theme</button><button class="card" data-a="wipe">Delete all chats</button>${card('about','About and privacy','How your data is handled')}<div class="card"><b>Install on Android</b><p>In Chrome, open the ⋮ menu, then tap "Add to Home screen" or "Install app".</p></div>`,
about:()=>`<h2>About and privacy</h2><p>Chats and theme are saved only in this browser. Clearing site data erases them.</p><p>No API keys are used or stored. Fonts load from Google. Voice input may send audio to your browser maker's speech service.</p><p>Offline, the app opens but real AI replies will not work.</p>`
};
const bubble=(m,i)=>`<div class="msg ${m.r}">${m.r=='ai'?'<small>Stormy Demo</small>':''}<span>${md(m.t)}</span><div><button data-a="copy" data-v="${i}">Copy</button>${m.r=='user'?`<button data-a="edit" data-v="${i}">Edit</button>`:`<button data-a="regen" data-v="${i}">${m.err?'Retry':'Regenerate'}</button>`}</div></div>`;
const list=q=>chats.filter(c=>JSON.stringify(c.m).toLowerCase().includes(q.toLowerCase())).map(c=>`<div class="row"><button class="card" style="margin:0;flex:1" data-a="open" data-v="${c.id}">${esc(c.m[0]?.t.slice(0,50)||'Empty chat')}</button><button data-a="del" data-v="${c.id}">Delete</button></div>`).join('')||'<p>No chats found. Start one from Home.</p>';

function render(){
 $('#view').innerHTML=views[screen]();
 $('#nav').innerHTML=screen=='welcome'?'':['home','chat','voice','history','settings'].map(s=>`<button data-go="${s}" class="${s==screen?'on':''}">${s[0].toUpperCase()+s.slice(1)}</button>`).join('');
}
function stop(){clearInterval(timer);timer=null;save('chats',chats)}
function go(s){
 if(timer)stop();
 speechSynthesis?.cancel();
 if(s=='new'){cur=null;draft='';s='chat'}
 screen=s;render();scrollTo(0,0);
}
function reply(){
 const c=chat(),q=c.m.at(-1).t,fail=q.trim()=='/error';
 const full=fail?'Demo error: the request failed. Tap Retry.':`This is a **demo reply**. No AI model was contacted.\n\nYou wrote: ${q}\n\n\`\`\`js\nconsole.log("Code blocks work");\n\`\`\``;
 const m={r:'ai',t:'',err:fail};c.m.push(m);let n=0;
 timer=setInterval(()=>{m.t=full.slice(0,n+=4);if(n>=full.length)stop();
  const log=$('#log');if(!log)return;
  if(!timer){render()}else log.innerHTML=c.m.map(bubble).join('');
  scrollTo(0,document.body.scrollHeight)},30);
 render();
}
function speak(t){
 if(!window.speechSynthesis)return alert('This browser cannot speak text.');
 const u=new SpeechSynthesisUtterance(t),o=$('#orb');
 u.onstart=()=>o?.classList.add('speaking');u.onend=u.onerror=()=>o?.classList.remove('speaking');
 speechSynthesis.cancel();speechSynthesis.speak(u);
}
const acts={
 send(){const t=$('#box').value.trim();if(!t||timer)return;
  if(!chat()){cur=Date.now();chats.unshift({id:cur,m:[]})}
  chat().m.push({r:'user',t});draft='';save('chats',chats);reply()},
 stop(){stop();render()},
 copy(i){navigator.clipboard?.writeText(chat().m[i].t)},
 code(_,b){navigator.clipboard?.writeText(b.nextElementSibling.textContent);b.textContent='Copied'},
 edit(i){if(timer)stop();draft=chat().m[i].t;chat().m.splice(i);save('chats',chats);render()},
 regen(i){if(timer)stop();chat().m.splice(i);reply()},
 tool(p){go('new');draft=p;render()},
 open(id){cur=+id;go('chat')},
 del(id){if(confirm('Delete this chat?')){chats=chats.filter(c=>c.id!=id);if(cur==id)cur=null;save('chats',chats);render()}},
 wipe(){if(confirm('Delete all chats?')){chats=[];cur=null;save('chats',chats)}},
 theme(){save('light',document.documentElement.classList.toggle('light'))},
 say(){speak('Hello, I am Stormy. This is a demo voice reply.')},
 quiet(){speechSynthesis?.cancel();$('#orb').classList.remove('speaking')},
 listen(){const R=window.SpeechRecognition||window.webkitSpeechRecognition,out=$('#heard'),o=$('#orb');
  if(!R)return out.textContent='Voice input is not supported in this browser. Try Chrome.';
  const r=new R();o.classList.add('listening');out.textContent='Listening…';
  r.onresult=e=>out.textContent='You said: '+e.results[0][0].transcript;
  r.onerror=e=>out.textContent='Microphone problem: '+e.error;
  r.onend=()=>o.classList.remove('listening');r.start()}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-go],[data-a]');if(!b)return;b.dataset.go?go(b.dataset.go):acts[b.dataset.a](b.dataset.v,b)});
document.addEventListener('input',e=>{if(e.target.id=='search')$('#list').innerHTML=list(e.target.value);if(e.target.id=='box')draft=e.target.value});
document.addEventListener('change',e=>{if(e.target.id!='file')return;const f=e.target.files[0];if(!f)return;
 $('#preview').innerHTML=`<div class="card">${f.type.startsWith('image/')?`<img style="max-width:100%" alt="Your selected image" src="${URL.createObjectURL(f)}">`:''}<p>${esc(f.name)}, ${Math.ceil(f.size/1024)} KB. Not uploaded or analyzed.</p></div>`});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
render();
