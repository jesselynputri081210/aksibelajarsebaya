(function(){
'use strict';
const SUPABASE_URL='https://wnlodwouojmitpqkuwjj.supabase.co';
const SUPABASE_KEY='sb_publishable_bpCy0kGfDNYDp75B6Ys8QA_GqNlR3QQ';
const db=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
let currentUser=null;
const $=id=>document.getElementById(id);
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const card=(title,body,meta='')=>'<article class="abs-db-card"><h3>'+esc(title)+'</h3>'+(meta?'<div class="abs-db-meta">'+esc(meta)+'</div>':'')+body+'</article>';
const notice=(id,msg)=>{const el=$(id);if(el)el.innerHTML='<div class="abs-db-notice" role="status">'+esc(msg)+'</div>'};
function yt(url,title){try{const u=new URL(url);let id=u.hostname.includes('youtu.be')?u.pathname.split('/').filter(Boolean)[0]:u.searchParams.get('v');if(!id&&u.hostname.includes('youtube.com'))id=u.pathname.split('/').filter(Boolean).pop();if(!/^[\w-]{11}$/.test(id||''))return '<a href="'+esc(url)+'" target="_blank" rel="noopener">Tonton video</a>';return '<iframe loading="lazy" title="'+esc(title)+'" src="https://www.youtube-nocookie.com/embed/'+id+'" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>'}catch{return '<a href="'+esc(url)+'" target="_blank" rel="noopener">Tonton video</a>'}}
const roomMaterials={indo:[],english:[]};
function youtubeEmbed(url,title){
 try{
  const u=new URL(url);let id=u.hostname.includes('youtu.be')?u.pathname.split('/').filter(Boolean)[0]:u.searchParams.get('v');
  if(!id&&u.hostname.includes('youtube.com'))id=u.pathname.split('/').filter(Boolean).pop();
  if(!/^[\w-]{11}$/.test(id||''))return '<p><a href="'+esc(url)+'" target="_blank" rel="noopener">Tonton video di YouTube ↗</a></p>';
  return '<div style="position:relative;width:100%;padding-top:56.25%;overflow:hidden;border-radius:14px;background:#17131e"><iframe loading="lazy" title="'+esc(title)+'" src="https://www.youtube-nocookie.com/embed/'+id+'" style="position:absolute;inset:0;width:100%;height:100%;border:0" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>';
 }catch{return '<p><a href="'+esc(url)+'" target="_blank" rel="noopener">Tonton video di YouTube ↗</a></p>'}
}
function roomKey(subject){return subject==='Bahasa Indonesia'?'indo':subject==='Bahasa Inggris'?'english':null}
function renderRoomCards(lang){
 const host=$(lang==='indo'?'indoSubList':'englishSubList');
 const search=$(lang==='indo'?'indoSearch':'englishSearch');
 const count=$(lang==='indo'?'indoCount':'englishCount');
 if(!host)return;
 const groups=roomMaterials[lang]||[];
 const term=(search?.value||'').trim().toLowerCase();
 const visible=groups.filter(g=>(g.topic+' '+g.items.map(x=>x.title+' '+(x.description||'')).join(' ')).toLowerCase().includes(term));
 host.innerHTML=visible.length?visible.map((g,i)=>'<article class="card"><span class="tag">SUBMATERI '+(i+1)+'</span><h3>'+esc(g.topic)+'</h3><p>'+esc(g.description||'Video dan PDF pembelajaran tersedia di submateri ini.')+'</p><button class="btn small" type="button" data-open-room="'+esc(lang)+'" data-open-index="'+groups.indexOf(g)+'">Buka submateri →</button></article>').join(''):'<article class="card"><h3>Belum ada submateri</h3><p>Submateri akan muncul di sini setelah pengelola ABS menambahkan dan memublikasikannya dari dashboard admin.</p></article>';
 host.querySelectorAll('[data-open-room]').forEach(btn=>btn.addEventListener('click',()=>openRoomLesson(btn.dataset.openRoom,Number(btn.dataset.openIndex))));
 if(count)count.textContent=groups.length?(visible.length+' submateri tersedia.'):'Belum ada submateri yang dipublikasikan.';
}
async function openRoomLesson(lang,index){
 const group=roomMaterials[lang]?.[index],panel=$(lang==='indo'?'indoLesson':'englishLesson');
 if(!group||!panel)return;
 panel.style.display='block';
 panel.innerHTML='<span class="tag">ABS • SUBMATERI</span><h1>'+esc(group.topic)+'</h1>'+(group.description?'<p class="lead">'+esc(group.description)+'</p>':'');
 const videos=group.items.filter(x=>x.youtube_url);
 const pdfs=group.items.filter(x=>x.pdf_path);
 if(videos.length){
  panel.innerHTML+='<div class="subject" style="margin-top:14px"><h2>🎬 Video pembelajaran</h2>'+videos.map(x=>'<div style="margin:16px 0"><h3>'+esc(x.video_title||x.title)+'</h3>'+youtubeEmbed(x.youtube_url,x.video_title||x.title)+(x.description?'<p>'+esc(x.description)+'</p>':'')+'</div>').join('')+'</div>';
 }
 if(pdfs.length){
  const links=[];
  for(const x of pdfs){
   const signed=await db.storage.from('abs-materials').createSignedUrl(x.pdf_path,3600);
   if(!signed.error&&signed.data?.signedUrl)links.push('<p style="margin:10px 0"><a class="btn small" href="'+esc(signed.data.signedUrl)+'" target="_blank" rel="noopener">📄 Buka PDF: '+esc(x.title)+' ↗</a></p>');
  }
  panel.innerHTML+='<div class="subject" style="margin-top:14px"><h2>📄 Akses materi PDF</h2><p>PDF dibuka sebagai file tersendiri agar halaman belajar tetap ringkas.</p>'+(links.join('')||'<p>File PDF belum dapat diakses. Coba muat ulang halaman.</p>')+'</div>';
 }
 if(!videos.length&&!pdfs.length)panel.innerHTML+='<p>Konten untuk submateri ini belum tersedia.</p>';
 const source=group.items.map(x=>(x.source||'').trim()).find(Boolean);
 if(source)panel.innerHTML+='<p class="smallnote" style="margin-top:16px"><b>Sumber:</b> '+esc(source)+'</p>';
 const quizHost=document.createElement('div');quizHost.id='subtopic-quizzes';panel.appendChild(quizHost);
 const quizRows=await db.from('quizzes').select('id,title,description,difficulty').eq('is_published',true).eq('quiz_type','material_quiz').in('material_id',group.ids);
 if(!quizRows.error&&quizRows.data?.length){quizHost.innerHTML='<div class="subject" style="margin-top:16px"><h2>📝 Kuis Submateri</h2>'+quizRows.data.map(q=>'<article class="card" style="margin:10px 0;padding:14px"><h3>'+esc(q.title)+'</h3>'+(q.description?'<p>'+esc(q.description)+'</p>':'')+'<button class="btn small" type="button" data-subtopic-quiz="'+q.id+'">Kerjakan kuis →</button></article>').join('')+'</div>';quizHost.querySelectorAll('[data-subtopic-quiz]').forEach(btn=>btn.onclick=async()=>{await openQuiz(btn.dataset.subtopicQuiz,quizHost);const back=document.createElement('button');back.className='btn light small';back.type='button';back.textContent='← Kembali ke submateri';back.onclick=()=>openRoomLesson(lang,index);quizHost.prepend(back);});}
 panel.innerHTML+='<button class="btn light small" type="button" data-close-room>← Kembali ke daftar submateri</button>';
 panel.querySelector('[data-close-room]').addEventListener('click',()=>{panel.style.display='none';});
 panel.scrollIntoView({behavior:'smooth',block:'start'});
}
async function loadMaterials(){
 const r=await db.from('materials').select('id,title,description,subject,topic,pdf_path,youtube_url,video_title,source,created_at').eq('is_published',true).order('created_at',{ascending:true});
 if(r.error){['indoSubList','englishSubList'].forEach(id=>notice(id,'Materi belum dapat dimuat. Coba beberapa saat lagi.'));return}
 roomMaterials.indo=[];roomMaterials.english=[];
 const grouped={indo:new Map(),english:new Map()};
 for(const x of (r.data||[])){
  const lang=roomKey(x.subject);if(!lang)continue;
  const topic=(x.topic||x.title||'Submateri').trim();
  if(!grouped[lang].has(topic))grouped[lang].set(topic,{topic,description:x.description||'',items:[],ids:[]});
  const g=grouped[lang].get(topic);g.items.push(x);g.ids.push(x.id);if(!g.description&&x.description)g.description=x.description;
 }
 for(const lang of ['indo','english'])roomMaterials[lang]=Array.from(grouped[lang].values());
 renderRoomCards('indo');renderRoomCards('english');
}
['indoSearch','englishSearch'].forEach((id,i)=>{const el=$(id);if(el)el.addEventListener('input',()=>renderRoomCards(i===0?'indo':'english'))});
async function loadVocabulary(){
 const body=$('vocabRows'),search=$('vocabSearch'),note=$('vocabLevelNote'),host=$('abs-published-vocabulary');
 if(!body)return;
 const r=await db.from('vocabulary').select('word,meaning,level,example,topic').eq('is_published',true).order('word').limit(500);
 if(r.error){body.innerHTML='<tr><td colspan="3">Kosakata belum dapat dimuat.</td></tr>';return}
 const words=r.data||[];
 if(host)host.innerHTML='';
 let level=document.querySelector('[data-vlevel].active')?.dataset.vlevel||'A1';
 let term='';
 const draw=()=>{
  const rows=words.filter(x=>(!level||String(x.level||'A1').toUpperCase()===level)&&((x.word+' '+x.meaning+' '+(x.topic||'')+' '+(x.example||'')).toLowerCase().includes(term)));
  body.innerHTML=rows.map((x,i)=>'<tr><td>'+(i+1)+'</td><td><b>'+esc(x.word)+'</b>'+(x.example?'<br><small>'+esc(x.example)+'</small>':'')+'</td><td>'+esc(x.meaning)+'</td></tr>').join('')||'<tr><td colspan="3">Belum ada kosakata terpublikasi untuk filter ini.</td></tr>';
  if(note)note.textContent=level+' · '+rows.length+' kosakata tersedia dari pengelola ABS.';
 };
 if(search){search.oninput=()=>{term=search.value.trim().toLowerCase();draw()}}
 document.querySelectorAll('[data-vlevel]').forEach(button=>button.onclick=()=>{level=button.dataset.vlevel;document.querySelectorAll('[data-vlevel]').forEach(x=>x.classList.toggle('active',x===button));draw()});
 draw();
}
async function loadCheatsheets(){
 const host=$('abs-published-cheatsheets');if(!host)return;
 const r=await db.from('cheat_sheets').select('title,description,subject,topic,content_md,file_path,source_reference').eq('status','published').order('sort_order').order('created_at',{ascending:false});
 if(r.error||!r.data?.length){host.innerHTML='';return}
 host.innerHTML='<h2>Ringkasan tambahan dari pengelola</h2>'+r.data.map(x=>card(x.title,(x.description?'<p>'+esc(x.description)+'</p>':'')+(x.content_md?'<div>'+esc(x.content_md).replace(/\n/g,'<br>')+'</div>':'')+(x.source_reference?'<p><small>Sumber: '+esc(x.source_reference)+'</small></p>':''),[x.subject,x.topic].filter(Boolean).join(' · '))).join('');
}
async function loadAnswers(){
 const host=$('abs-published-answers');if(!host)return;
 const r=await db.from('qa_questions').select('question,answer,subject,topic,answered_at').eq('status','answered').eq('is_published',true).not('answer','is',null).order('answered_at',{ascending:false}).limit(30);
 if(r.error||!r.data?.length){host.innerHTML='';return}
 host.innerHTML='<h2>Jawaban tutor yang sudah dipublikasikan</h2>'+r.data.map(x=>card(x.subject||x.topic||'Pertanyaan siswa','<p><b>Pertanyaan:</b> '+esc(x.question)+'</p><p><b>Jawaban ABS:</b> '+esc(x.answer)+'</p>','Dijawab '+(x.answered_at?new Date(x.answered_at).toLocaleDateString('id-ID'):'') )).join('');
}
function authPanel(){
 if(currentUser)return '<p class="abs-db-meta">Login sebagai '+esc(currentUser.email)+' · nilai kuis akan tersimpan di dashboard admin.</p>';
 return '<details class="abs-db-card"><summary>Masuk / daftar agar nilai kuis tersimpan</summary><form id="abs-student-auth"><label>Email<input class="abs-db-input" name="email" type="email" required></label><label>Kata sandi<input class="abs-db-input" name="password" type="password" minlength="8" required></label><label>Nama (untuk daftar baru)<input class="abs-db-input" name="full_name"></label><button class="abs-db-btn" name="mode" value="login">Masuk</button><button class="abs-db-btn" name="mode" value="signup">Daftar</button><p id="abs-auth-status" class="abs-db-meta"></p></form></details>';
}
async function ensureAuth(){
 if(currentUser)return true;
 const el=$('abs-auth-status');if(el)el.textContent='Silakan masuk atau daftar terlebih dahulu untuk menyimpan hasil kuis.';
 return false;
}
async function loadQuizGroup(hostId,types,title){
 const host=$(hostId);if(!host)return;
 const r=await db.from('quizzes').select('id,title,description,quiz_type,difficulty,challenge_date').eq('is_published',true).in('quiz_type',types).order('challenge_date',{ascending:false}).order('created_at',{ascending:false});
 if(r.error){host.innerHTML='<p class="smallnote">'+esc(title)+' belum dapat dimuat. Coba muat ulang halaman.</p>';return}
 if(!r.data?.length){host.innerHTML='<p class="smallnote">Belum ada '+esc(title.toLowerCase())+' yang dipublikasikan.</p>';return}
 host.innerHTML='<h2>'+title+'</h2>'+r.data.map(q=>card(q.title,'<p>'+esc(q.description||'')+'</p><p><span class="abs-db-meta">'+esc(q.quiz_type)+' · '+esc(q.difficulty)+(q.challenge_date?' · '+q.challenge_date:'')+'</span></p><button class="abs-db-btn" data-open-quiz="'+q.id+'">Mulai kuis</button>')).join('');
 host.querySelectorAll('[data-open-quiz]').forEach(b=>b.onclick=()=>openQuiz(b.dataset.openQuiz,host));
}
async function openQuiz(id,host){
 const qz=await db.from('quizzes').select('id,title,quiz_type').eq('id',id).eq('is_published',true).single();if(qz.error)return alert('Kuis belum tersedia.');
 const q=await db.rpc('get_published_quiz_questions',{p_quiz_id:id});if(q.error)return alert('Soal belum dapat dimuat: '+q.error.message);
 if(!q.data?.length)return alert('Kuis ini belum memiliki soal.');
 const questions=q.data,isDiagnostic=qz.data.quiz_type==='diagnostic';
 host.innerHTML='<div class="abs-db-card"><h2>'+esc(qz.data.title)+'</h2>'+(isDiagnostic?'':authPanel())+'<form id="abs-quiz-form">'+questions.map((x,i)=>'<fieldset class="abs-db-card"><legend><b>'+(i+1)+'. '+esc(x.question_text)+'</b></legend>'+(x.options||[]).map((op,k)=>'<label style="display:block;margin:8px 0"><input type="radio" name="q_'+x.id+'" value="'+k+'" required> '+esc(op)+'</label>').join('')+'</fieldset>').join('')+'<button class="abs-db-btn">Kirim jawaban</button><p id="abs-quiz-status" role="status" aria-live="polite"></p></form></div>';
 const af=$('abs-student-auth');if(af)af.onsubmit=async e=>{e.preventDefault();const f=new FormData(af),mode=e.submitter?.value||'login',email=f.get('email'),password=f.get('password');let res;if(mode==='signup')res=await db.auth.signUp({email,password,options:{data:{full_name:f.get('full_name')||''}}});else res=await db.auth.signInWithPassword({email,password});$('abs-auth-status').textContent=res.error?res.error.message:'Berhasil. Jika email perlu diverifikasi, cek kotak masuk lalu masuk kembali.';if(!res.error){const s=await db.auth.getSession();currentUser=s.data.session?.user||null;openQuiz(id,host)}};
 $('abs-quiz-form').onsubmit=async e=>{
  e.preventDefault();const f=new FormData(e.target),status=$('abs-quiz-status');let res,result;
  if(isDiagnostic){
   const answers=Object.fromEntries(questions.map(x=>[x.id,Number(f.get('q_'+x.id))]));
   res=await db.rpc('submit_public_quiz_attempt',{p_quiz_id:id,p_answers:answers,p_session_id:crypto.randomUUID(),p_duration_seconds:null});
   result=res.data;
  }else{
   if(!await ensureAuth())return;
   const answers=questions.map(x=>({question_id:x.id,selected_index:Number(f.get('q_'+x.id))}));
   res=await db.rpc('submit_quiz_attempt',{p_quiz_id:id,p_answers:answers,p_duration_seconds:null});
   result=res.data?.[0];
  }
  if(res.error){status.textContent='Nilai belum tersimpan: '+res.error.message;return}
  status.textContent='Hasil tersimpan · '+result.score+'/100 · '+result.correct_answers+'/'+result.total_questions+' jawaban benar.';
  e.target.querySelector('button').disabled=true;
 };
}

async function loadCmsBlocks(){
 const sectionsResult=await db.from('cms_sections').select('id,title,slug,description,parent_id,status,is_visible').eq('status','published').eq('is_visible',true).is('parent_id',null).order('created_at');
 if(sectionsResult.error){console.warn('ABS CMS sections:',sectionsResult.error.message);return}
 const sections=sectionsResult.data||[];
 const nav=document.getElementById('navlinks');
 if(nav){
  nav.querySelectorAll('[data-abs-cms-nav]').forEach(a=>a.remove());
  sections.forEach(section=>{
   const anchor='abs-cms-'+String(section.slug||section.id).toLowerCase().replace(/[^a-z0-9-]+/g,'-');
   const link=document.createElement('a');link.href='#'+anchor;link.textContent=section.title;link.dataset.absCmsNav='true';nav.appendChild(link);
  });
 }
 let host=document.getElementById('abs-dynamic-cms');
 if(!host){
  host=document.createElement('div');host.id='abs-dynamic-cms';
  const hero=document.querySelector('main#home > header.hero');const home=document.getElementById('home');
  if(hero)hero.insertAdjacentElement('beforebegin',host);else if(home)home.insertBefore(host,home.firstChild);else document.body.appendChild(host);
  host.style.cssText='display:block;width:100%;margin:0;padding:0;background:linear-gradient(115deg,#fff8e8 0%,#f4efff 55%,#fff2f7 100%)';
  if(!document.getElementById('abs-cms-layout-style')){const style=document.createElement('style');style.id='abs-cms-layout-style';style.textContent='#abs-dynamic-cms .section{padding:34px 0 42px}#abs-dynamic-cms .wrap{width:min(1100px,calc(100% - 36px));margin:0 auto}#abs-dynamic-cms .sectionhead{margin-bottom:24px}#abs-dynamic-cms .cards{grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:18px;margin-top:22px}#abs-dynamic-cms .card{min-height:150px;padding:24px;border-radius:24px}#abs-dynamic-cms .section h2{font-size:clamp(30px,4vw,42px)}@media(max-width:540px){#abs-dynamic-cms .section{padding:26px 0 34px}#abs-dynamic-cms .cards{grid-template-columns:1fr}}';document.head.appendChild(style)}
 }
 if(!sections.length){host.innerHTML='';return}
 const now=new Date().toISOString();
 const blocksResult=await db.from('cms_content_blocks').select('id,title,block_type,body,sort_order,section_id').or('status.eq.published,and(status.eq.scheduled,publish_at.lte.'+now+')').eq('is_visible',true).order('sort_order');
 if(blocksResult.error)console.warn('ABS CMS content:',blocksResult.error.message);
 const blocks=blocksResult.data||[];
 const renderBlock=x=>{
  const body=x.body||{};let detail='';
  if(x.block_type==='youtube'&&body.url){
   const u=(()=>{try{return new URL(body.url)}catch{return null}})();
   const id=u?(u.hostname.includes('youtu.be')?u.pathname.split('/').filter(Boolean)[0]:u.searchParams.get('v')):null;
   detail=id&&/^[\\w-]{11}$/.test(id)?'<iframe loading="lazy" title="'+esc(x.title)+'" src="https://www.youtube-nocookie.com/embed/'+id+'" allowfullscreen></iframe>':'<a class="cardlink" href="'+esc(body.url)+'" target="_blank" rel="noopener">Buka video ↗</a>';
  }else if(['pdf','external_link','external_game','download','slides','embed','quiz'].includes(x.block_type)){
   detail=body.url?'<a class="cardlink" href="'+esc(body.url)+'" target="_blank" rel="noopener">Buka konten ↗</a>':'';
  }else if(x.block_type==='image'){
   detail=body.url?'<img loading="lazy" alt="'+esc(x.title)+'" src="'+esc(body.url)+'" style="width:100%;height:auto;border-radius:14px">':'';
  }else if(x.block_type==='text'){
   detail='<p>'+esc(body.text||'').replace(/\\n/g,'<br>')+'</p>';
  }else if(x.block_type!=='divider'&&body.text){detail='<p>'+esc(body.text)+'</p>'}
  return '<article class="card"><h3>'+esc(x.title)+'</h3>'+detail+'</article>';
 };
 host.innerHTML=sections.map(section=>{
  const anchor='abs-cms-'+String(section.slug||section.id).toLowerCase().replace(/[^a-z0-9-]+/g,'-');
  const items=blocks.filter(x=>x.section_id===section.id).map(renderBlock).join('');
  return '<section class="section" id="'+esc(anchor)+'"><div class="wrap"><div class="sectionhead"><span class="tag">SECTION BARU</span><h2>'+esc(section.title)+'</h2>'+(section.description&&String(section.description).trim()&&String(section.description).trim()!=='\\n'?'<p class="lead">'+esc(section.description)+'</p>':'')+'</div><div class="cards">'+(items||'<div class="library-empty">Konten untuk bagian ini akan segera ditambahkan.</div>')+'</div></div></section>';
 }).join('');
}

async function loadDynamic(){
 await Promise.all([loadMaterials(),loadVocabulary(),loadCheatsheets(),loadAnswers(),loadCmsBlocks()]);
 await Promise.all([
  loadQuizGroup('abs-published-diagnostic',['diagnostic'],'Diagnostic Quiz dari pengelola'),
  loadQuizGroup('abs-published-practice',['practice'],'Paket Practice Corner dari pengelola'),
  loadQuizGroup('abs-published-weekly',['weekly_challenge'],'Weekly Challenge dari pengelola')
 ]);
}
async function bindRegistration(){
 const button=$('registerBtn');if(!button)return;
 button.onclick=async()=>{
  const name=$('regname')?.value.trim(),cl=$('regclass')?.value.trim(),school=$('regschool')?.value.trim(),focus=$('regfocus')?.value||null,email=$('regemail')?.value.trim()||null,guardian=$('parentConsent')?.checked===true,reminders=$('emailConsent')?.checked===true,status=$('registerStatus');
  if(!name||!cl||!school){if(status)status.textContent='Lengkapi nama, kelas, dan sekolah.';return}
  if(!guardian){if(status)status.textContent='Persetujuan orang tua/wali wajib untuk pendaftaran program.';return}
  if(reminders&&!email){if(status)status.textContent='Isi email jika ingin menerima pengingat.';return}
  button.disabled=true;button.textContent='Mengirim…';
  const r=await db.from('registrations').insert({full_name:name,email,class_name:cl,school,focus,guardian_consent:true,email_reminders_consent:reminders,status:'new'});
  button.disabled=false;button.textContent='Kirim minat →';
  if(r.error){if(status)status.textContent='Pendaftaran belum terkirim: '+r.error.message;return}
  if(status)status.textContent='Pendaftaran berhasil masuk ke dashboard admin ABS. Terima kasih!';
  ['regname','regclass','regschool','regemail'].forEach(id=>{if($(id))$(id).value=''});
  if($('parentConsent'))$('parentConsent').checked=false;if($('emailConsent'))$('emailConsent').checked=false;
 };
}
function ensureQuestionStatusChecker(){
 const send=$('qnaSend'),answers=$('abs-published-answers');
 if(!send||$('qna-status-check'))return;
 const wrap=document.createElement('div');wrap.className='abs-db-card';wrap.id='qna-status-check';
 wrap.innerHTML='<h3>Cek status pertanyaan</h3><p>Masukkan kode yang kamu simpan saat mengirim pertanyaan.</p><label for="qna-status-code">Kode pertanyaan</label><input class="abs-db-input" id="qna-status-code" autocomplete="off" placeholder="Masukkan kode pertanyaan"><button type="button" class="abs-db-btn" id="qna-status-button">Cek status</button><p id="qna-status-result" role="status" aria-live="polite"></p>';
 (answers?.parentNode||send.parentNode).insertBefore(wrap,answers||send.nextSibling);
 $('qna-status-button').onclick=async()=>{
  const code=$('qna-status-code').value.trim(),result=$('qna-status-result');
  if(!code){result.textContent='Masukkan kode pertanyaan terlebih dahulu.';return}
  const button=$('qna-status-button');button.disabled=true;result.textContent='Memeriksa…';
  const z=await db.rpc('get_public_question_status',{p_question_code:code});
  button.disabled=false;
  if(z.error||!z.data?.found){result.textContent='Kode tidak ditemukan. Periksa kembali kode yang kamu simpan.';return}
  const item=z.data;
  result.textContent=item.status==='published'?'Sudah dijawab: '+(item.answer||'Jawaban sedang diproses untuk ditampilkan.'):'Masih menunggu ditinjau pengelola.';
 };
}
async function bindQna(){
 const send=$('qnaSend');if(!send)return;
 ensureQuestionStatusChecker();
 send.onclick=async()=>{
  const question=$('questionText')?.value.trim(),status=$('qnaStatus');
  if(!question){if(status)status.textContent='Tulis pertanyaan terlebih dahulu.';return}
  if(question.length<10||question.length>1500){if(status)status.textContent='Pertanyaan harus 10–1.500 karakter.';return}
  send.disabled=true;send.textContent='Mengirim…';
  const r=await db.rpc('submit_anonymous_question',{p_question:question,p_subject:'Umum'});
  send.disabled=false;send.textContent='Kirim pertanyaan';
  if(r.error){if(status)status.textContent='Pertanyaan belum terkirim: '+r.error.message;return}
  const code=r.data?.[0]?.question_code;
  if(status)status.innerHTML='Pertanyaan berhasil dikirim secara anonim. Simpan kode ini untuk mengecek status: <b>'+esc(code||'')+'</b>';
  if($('questionText'))$('questionText').value='';
  if($('qna-status-code'))$('qna-status-code').value=code||'';
 };
}
async function boot(){
 const {data}=await db.auth.getSession();currentUser=data.session?.user||null;
 db.auth.onAuthStateChange((_event,session)=>{currentUser=session?.user||null});
 await Promise.all([bindRegistration(),bindQna()]);
 await loadDynamic();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();