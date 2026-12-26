(function(){
const URL='https://wnlodwouojmitpqkuwjj.supabase.co',KEY='sb_publishable_bpCy0kGfDNYDp75B6Ys8QA_GqNlR3QQ';
const db=window.supabase.createClient(URL,KEY),root=document.getElementById('abs-lms-root');let user=null,profile=null;
const esc=s=>String(s||'').replace(/[&<>\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[c])).replace(/'/g,'&#39;');
const panel=(t,b)=>'<section class="abs-panel"><h2>'+t+'</h2>'+b+'</section>';
const inp=(label,name,type='text')=>'<label class="abs-label">'+label+'<input class="abs-input" name="'+name+'" type="'+type+'"></label>';
const btn=t=>'<button class="abs-btn" type="submit">'+t+'</button>';
function init(){const s=document.createElement('style');s.textContent='#abs-lms-root{padding:25px 0;background:#fff8f2;color:#25223b}#abs-lms-root .abs-wrap{width:min(1050px,calc(100% - 30px));margin:auto}#abs-lms-root .abs-panel{background:white;border:1px solid #eee5e8;border-radius:18px;padding:18px;margin:14px 0}#abs-lms-root .abs-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:15px}#abs-lms-root .abs-input{display:block;width:100%;padding:10px;border:1px solid #e5dce8;border-radius:10px;margin:6px 0 12px}#abs-lms-root .abs-label{display:block;font-size:13px;font-weight:800}#abs-lms-root .abs-btn{background:#6856c9;color:white;border:0;border-radius:11px;padding:10px 14px;font-weight:800;cursor:pointer;margin:4px}#abs-lms-root .abs-item{padding:12px;border:1px solid #eee5e8;border-radius:12px;margin:8px 0}#abs-lms-root .abs-muted{font-size:13px;color:#746f86}#abs-lms-root .abs-message{padding:10px;background:#fff0b8;border-radius:10px}';document.head.appendChild(s);root.innerHTML='<div class="abs-wrap"><h2>ABS Learning Space</h2><p class="abs-muted">Materi dan aktivitas tersimpan di database.</p><div id="abs-message" class="abs-message">Menghubungkan…</div><div id="abs-auth"></div><div id="abs-content"></div></div>';refresh()}
function say(t){document.getElementById('abs-message').textContent=t}
async function refresh(){const {data:{session}}=await db.auth.getSession();user=session&&session.user;profile=null;if(user){const {data}=await db.from('profiles').select('id,full_name,role').eq('id',user.id).maybeSingle();profile=data}render()}
function isAdminRoute(){return new URLSearchParams(window.location.search).get('admin')==='1'}
function render(){const auth=document.getElementById('abs-auth');if(isAdminRoute()){if(!user){auth.innerHTML=panel('Admin Login','<p class="abs-muted">Masuk hanya menggunakan akun Google founder yang telah ditetapkan.</p><button id="google-admin-login" class="abs-btn">Masuk dengan Google</button>');document.getElementById('google-admin-login').onclick=async()=>{const r=await db.auth.signInWithOAuth({provider:'google',options:{redirectTo:window.location.origin+'/?admin=1'}});if(r.error)say('Google OAuth belum aktif atau belum dikonfigurasi: '+r.error.message)}}else if(profile?.role==='admin'){auth.innerHTML=panel('Admin ABS','Masuk sebagai '+esc(profile.full_name||user.email)+' <button id="logout" class="abs-btn">Keluar</button>');document.getElementById('logout').onclick=async()=>{await db.auth.signOut();window.location.href='/?admin=1'}}else{auth.innerHTML=panel('Akses ditolak','Akun Google ini bukan administrator ABS. <button id="logout" class="abs-btn">Keluar</button>');document.getElementById('logout').onclick=async()=>{await db.auth.signOut();refresh()}}}else{auth.innerHTML=''}loadContent()}
async function loadContent(){
 const out=document.getElementById('abs-content');
 try{
  const [m,v,g,q,qa,metrics,videos,sources,pdfs,cheats]=await Promise.all([
   db.from('materials').select('id,title,description,subject,topic,source,pdf_path,youtube_url,video_title,video_source,external_url,is_published,status').eq('is_published',true).order('sort_order').order('created_at',{ascending:false}),
   db.from('vocabulary').select('id,word,meaning,level,example').eq('is_published',true).order('word'),
   db.from('external_games').select('id,title,url,description,platform').eq('is_published',true),
   db.from('quizzes').select('id,title,description,quiz_type,difficulty,material_id').eq('is_published',true),
   db.from('public_qa').select('question,answer,subject,topic,created_at').order('created_at',{ascending:false}),
   db.rpc('get_public_metrics'),
   db.from('material_videos').select('id,material_id,title,youtube_url,video_id,description,channel_name,display_order').order('display_order'),
   db.from('material_sources').select('id,material_id,title,author_organization,publication,source_url,publication_year,description,display_order').order('display_order'),
   db.from('material_pdfs').select('id,material_id,title,description,storage_path,display_order').order('display_order'),
   db.from('cheat_sheets').select('id,title,description,subject,topic,content_md,file_path').eq('status','published').order('sort_order')
  ]);
  const required=[m,v,g,q,qa,metrics,videos,sources,pdfs,cheats];
  const failed=required.find(x=>x.error);
  if(failed)throw failed.error;
  const metric=metrics.data?.[0];
  if(metric){const set=(id,value)=>{const el=document.getElementById(id);if(el)el.textContent=String(value??'—')};set('participantCount',metric.accepted_participants);set('sessionCount',metric.published_materials);set('gainCount',metric.published_quizzes);set('activityCount',metric.completed_activities)}
  const pdfUrl=async path=>{if(!path)return '';const r=await db.storage.from('abs-materials').createSignedUrl(path,3600);return r.data?.signedUrl||''};
  for(const p of (pdfs.data||[]))p.pdf_link=await pdfUrl(p.storage_path);
  for(const x of (m.data||[])){if(x.pdf_path&&!(pdfs.data||[]).some(p=>p.material_id===x.id))x.legacy_pdf_link=await pdfUrl(x.pdf_path);}
  const materialCards=(m.data||[]).map(x=>{
   const mv=(videos.data||[]).filter(y=>y.material_id===x.id);
   if(!mv.length&&x.youtube_url)mv.push({title:x.video_title||x.title,youtube_url:x.youtube_url,channel_name:x.video_source});
   const ms=(sources.data||[]).filter(y=>y.material_id===x.id);
   if(!ms.length&&x.source)ms.push({title:'Sumber materi',source_url:(x.source.startsWith('https://')||x.source.startsWith('http://'))?x.source:null,description:x.source});
   const mp=(pdfs.data||[]).filter(y=>y.material_id===x.id);
   if(!mp.length&&x.pdf_path)mp.push({title:x.title+' — PDF',storage_path:x.pdf_path,pdf_link:x.legacy_pdf_link||''});
   const quiz=(q.data||[]).find(y=>y.material_id===x.id);
   return '<article class="abs-item abs-material"><h3>'+esc(x.title)+'</h3><p>'+esc(x.description||x.topic||'')+'</p>'+
    '<h4>1. Video Learning</h4>'+(mv.length?mv.map((y,i)=>'<div class="abs-video-block"><p><b>Video '+(i+1)+' — '+esc(y.title||x.title)+'</b>'+(y.channel_name?' · '+esc(y.channel_name):'')+'</p>'+youtubeFrame(y.youtube_url,y.title||x.title)+'</div>').join(''):'<p class="abs-muted">Video belum tersedia.</p>')+
    '<h4>2. Sources / References</h4>'+(ms.length?ms.map(y=>'<div class="abs-item"><b>'+esc(y.title||'Referensi')+'</b>'+(y.author_organization?' · '+esc(y.author_organization):'')+(y.publication?' · '+esc(y.publication):'')+(y.publication_year?' ('+esc(y.publication_year)+')':'')+(y.description?'<p>'+esc(y.description)+'</p>':'')+(y.source_url?'<p><a href="'+esc(y.source_url)+'" target="_blank" rel="noopener">Buka sumber ↗</a></p>':'')+'</div>').join(''):'<p class="abs-muted">Referensi belum ditambahkan.</p>')+
    '<h4>3. PDF Material</h4>'+(mp.length?mp.map(y=>'<div class="abs-item"><b>'+esc(y.title||'PDF materi')+'</b>'+(y.description?'<p>'+esc(y.description)+'</p>':'')+(y.storage_path?'<details><summary>Baca PDF di halaman</summary><iframe title="'+esc(y.title||x.title)+'" src="'+esc(y.pdf_link||'')+'" loading="lazy" style="width:100%;height:520px;border:1px solid #eee;border-radius:12px"></iframe></details><a href="'+esc(y.pdf_link||'')+'" target="_blank" rel="noopener">Buka / unduh PDF</a>':'<p class="abs-muted">File PDF belum terhubung.</p>')+'</div>').join(''):'<p class="abs-muted">PDF belum tersedia.</p>')+
    '<h4>4. Quiz</h4>'+(quiz?'<p>'+esc(quiz.description||'Kerjakan kuis setelah mempelajari materi.')+'</p><button class="abs-btn" data-quiz="'+quiz.id+'">Mulai quiz</button>':'<p class="abs-muted">Quiz materi belum dipublikasikan.</p>')+
   '</article>';
  }).join('');
  const otherQuizzes=(q.data||[]).filter(x=>!x.material_id);
  out.innerHTML=
   panel('Pendaftaran peserta','<form id="abs-register">'+inp('Nama lengkap','full_name')+inp('Email wali / peserta (opsional)','email','email')+inp('Kelas','class_name')+inp('Sekolah','school')+inp('Fokus belajar','focus')+'<label><input type="checkbox" name="guardian_consent" required> Saya sudah mendapat izin orang tua/wali.</label>'+btn('Kirim pendaftaran')+'</form>')+
   panel('Learning Materials',materialCards||'Belum ada materi yang dipublikasikan.')+
   panel('Practice Corner & Weekly Challenge',(otherQuizzes.map(x=>'<article class="abs-item"><b>'+esc(x.title)+'</b><p>'+esc(x.description||'')+'</p><small>'+esc(x.quiz_type||'practice')+' · '+esc(x.difficulty||'medium')+'</small><p><button class="abs-btn" data-quiz="'+x.id+'">Mulai</button></p></article>').join('')||'Belum ada latihan yang dipublikasikan.'))+
   panel('Vocabulary','<input id="vsearch" class="abs-input" placeholder="Cari kata…"><div id="vlist">'+(v.data||[]).map(x=>'<article class="abs-item"><b>'+esc(x.word)+'</b> <small>'+esc(x.level)+'</small><p>'+esc(x.meaning)+'</p><small>'+esc(x.example)+'</small></article>').join('')+'</div>')+
   panel('Cheat Sheet',(cheats.data||[]).map(x=>'<article class="abs-item"><b>'+esc(x.title)+'</b><p>'+esc(x.description||x.topic||'')+'</p><div>'+esc(x.content_md||'')+'</div></article>').join('')||'Belum ada cheat sheet.')+
   panel('Games',(g.data||[]).map(x=>'<article class="abs-item"><b>'+esc(x.title)+'</b><p>'+esc(x.description)+'</p><a target="_blank" rel="noopener" href="'+esc(x.url)+'">Buka game</a></article>').join('')||'Belum ada game.')+
   studentForm()+
   panel('Q&A Terjawab',(qa.data||[]).map(x=>'<article class="abs-item"><b>'+esc(x.question)+'</b><p>'+esc(x.answer)+'</p><small>'+esc(x.subject||'')+' · '+new Date(x.created_at).toLocaleDateString('id-ID')+'</small></article>').join('')||'Belum ada Q&A yang dipublikasikan.')+
   (profile?.role==='admin'&&isAdminRoute()?adminForms():'');
  const vs=document.getElementById('vsearch');
  if(vs)vs.oninput=()=>{const t=vs.value.toLowerCase();document.getElementById('vlist').innerHTML=(v.data||[]).filter(x=>(x.word+' '+x.meaning).toLowerCase().includes(t)).map(x=>'<article class="abs-item"><b>'+esc(x.word)+'</b><p>'+esc(x.meaning)+'</p></article>').join('')};
  out.querySelectorAll('[data-quiz]').forEach(b=>b.onclick=()=>playQuiz(b.dataset.quiz));
  const reg=document.getElementById('abs-register');
  if(reg)reg.onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const r=await db.from('registrations').insert({full_name:f.get('full_name'),email:f.get('email')||null,class_name:f.get('class_name'),school:f.get('school'),focus:f.get('focus'),guardian_consent:f.get('guardian_consent')==='on',status:'new'});say(r.error?r.error.message:'Pendaftaran berhasil dikirim.');if(!r.error)e.target.reset()};
  const ask=document.getElementById('ask');if(ask)ask.onsubmit=askQuestion;
  if(profile?.role==='admin'&&isAdminRoute())bindAdmin();
 }catch(e){say('Data belum dapat dimuat: '+e.message)}
}
function youtubeId(url){try{const u=new URL(url);let id='';if(u.hostname==='youtu.be'||u.hostname.endsWith('.youtu.be'))id=u.pathname.split('/').filter(Boolean)[0]||'';else if(u.hostname.includes('youtube.com'))id=u.searchParams.get('v')||u.pathname.split('/').filter(Boolean).pop()||'';return /^[a-zA-Z0-9_-]{11}$/.test(id)?id:null}catch(e){return null}}
function youtubeFrame(url,title){const id=youtubeId(url);if(!id)return '<p class="abs-muted">Video tidak dapat ditampilkan karena URL tidak valid.</p>';return '<div class="abs-video"><iframe title="'+esc(title)+'" width="100%" height="300" loading="lazy" src="https://www.youtube-nocookie.com/embed/'+id+'" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>'}
function studentForm(){return panel('Tanya Tutor — Public Q&A','<form id="ask">'+inp('Nama (opsional)','display_name')+inp('Mata pelajaran','subject')+inp('Topik','topic')+'<label class="abs-label">Pertanyaan<textarea class="abs-input" name="question" minlength="8" maxlength="3000" required></textarea></label><label><input type="checkbox" name="anonymous" checked> Tampilkan sebagai anonim</label>'+btn('Kirim pertanyaan')+'</form><p class="abs-muted">Pertanyaan akan diperiksa admin sebelum ditampilkan. Tidak perlu membuat akun.</p><div id="question-code-result"></div>')}
async function askQuestion(e){e.preventDefault();const f=new FormData(e.target),r=await db.rpc('submit_public_question',{p_display_name:f.get('display_name'),p_subject:f.get('subject'),p_topic:f.get('topic'),p_question:f.get('question'),p_is_anonymous:f.get('anonymous')==='on'});if(r.error)return say(r.error.message);say('Pertanyaan berhasil dikirim dan menunggu moderasi.');const host=document.getElementById('question-code-result');if(host)host.innerHTML='<p><b>Kode pertanyaan: '+esc(r.data)+'</b></p><p class="abs-muted">Simpan kode ini untuk referensi pertanyaanmu.</p>';e.target.reset()}
function adminForms(){return panel('Admin — Content Management','<div class="abs-grid"><form id="addmat"><h3>Materi</h3>'+inp('Judul','title')+inp('Mata pelajaran','subject')+inp('Topik','topic')+inp('Deskripsi','description')+'<label class="abs-label">YouTube URLs (satu URL per baris)<textarea class="abs-input" name="video_urls" rows="4"></textarea></label><label class="abs-label">Sumber (satu per baris: Judul | URL)<textarea class="abs-input" name="sources" rows="4"></textarea></label><label class="abs-label">PDF (bisa pilih beberapa file)<input class="abs-input" type="file" name="pdfs" accept="application/pdf" multiple></label><label><input type="checkbox" name="publish"> Publikasikan</label>'+btn('Simpan materi')+'</form><form id="importvocab"><h3>Impor kosakata CSV</h3><label class="abs-label">File CSV<input class="abs-input" type="file" name="csv" accept=".csv,text/csv" required></label><label><input type="checkbox" name="publish"> Publikasikan setelah impor</label>'+btn('Impor CSV')+'</form><form id="addv"><h3>Kosakata</h3>'+inp('Word','word')+inp('Meaning','meaning')+inp('Level A1–C2','level')+inp('Example','example')+'<label><input type="checkbox" name="publish"> Publikasikan</label>'+btn('Simpan kata')+'</form><form id="addgame"><h3>Game eksternal</h3>'+inp('Judul','title')+inp('URL','url','url')+inp('Deskripsi','description')+inp('Platform','platform')+'<label><input type="checkbox" name="publish"> Publikasikan</label>'+btn('Simpan game')+'</form><form id="addquiz"><h3>Kuis / Challenge</h3>'+inp('Judul','title')+inp('Jenis: diagnostic/practice/weekly_challenge/material','quiz_type')+inp('Kesulitan','difficulty')+inp('Deskripsi','description')+inp('Mata pelajaran','subject')+inp('Tanggal challenge','challenge_date','date')+'<label class="abs-label">Hubungkan ke Material ID (opsional)<input class="abs-input" name="material_id" placeholder="UUID materi"></label><label><input type="checkbox" name="publish"> Publikasikan</label>'+btn('Buat kuis')+'</form><form id="addsheet"><h3>Cheat sheet</h3>'+inp('Judul','title')+inp('Mata pelajaran','subject')+inp('Topik','topic')+'<label class="abs-label">Isi ringkasan<textarea class="abs-input" name="content_md" rows="4"></textarea></label><label><input type="checkbox" name="publish"> Publikasikan</label>'+btn('Simpan cheat sheet')+'</form><form id="addquestion"><h3>Tambah soal ke kuis</h3><label class="abs-label">Pilih kuis<select class="abs-input" name="quiz_id" id="admin-quiz-select"></select></label><label class="abs-label">Pertanyaan<textarea class="abs-input" name="question_text" required></textarea></label>'+inp('Opsi A','a')+inp('Opsi B','b')+inp('Opsi C','c')+inp('Opsi D','d')+inp('Indeks jawaban benar (0=A, 1=B, 2=C, 3=D)','correct_index','number')+inp('Kesulitan','difficulty')+inp('Pembahasan','explanation')+btn('Simpan soal')+'</form></div><div id="admin-overview"></div><div id="admin-registrations"></div><div id="admin-content-list"></div><div id="admin-qa"></div>')}
async function bindAdmin(){const qlist=await db.from('quizzes').select('id,title').order('created_at',{ascending:false});const qs=document.getElementById('admin-quiz-select');if(qs)qs.innerHTML=(qlist.data||[]).map(x=>'<option value="'+x.id+'">'+esc(x.title)+'</option>').join('');document.getElementById('addquestion').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),opts=[f.get('a'),f.get('b'),f.get('c'),f.get('d')].filter(Boolean),idx=Number(f.get('correct_index'));if(idx<0||idx>=opts.length)return say('Indeks jawaban benar tidak sesuai jumlah opsi.');const r=await db.from('questions').insert({quiz_id:f.get('quiz_id'),question_text:f.get('question_text'),options:opts,difficulty:f.get('difficulty')||'medium',created_by:user.id}).select('id').single();if(r.error)return say(r.error.message);const k=await db.from('question_answer_keys').insert({question_id:r.data.id,correct_index:idx,explanation:f.get('explanation')});say(k.error?k.error.message:'Soal dan kunci jawaban berhasil disimpan.');if(!k.error)e.target.reset()};document.getElementById('addsheet').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),r=await db.from('cheat_sheets').insert({title:f.get('title'),subject:f.get('subject'),topic:f.get('topic'),content_md:f.get('content_md'),status:f.get('publish')?'published':'draft',created_by:user.id});say(r.error?r.error.message:'Cheat sheet tersimpan.');if(!r.error)loadContent()};document.getElementById('importvocab').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),file=f.get('csv');if(!file||!file.size)return say('Pilih file CSV terlebih dahulu.');if(file.size>2000000)return say('Ukuran CSV maksimal 2 MB.');const rows=parseCsv(await file.text());if(rows.length<2)return say('CSV harus memiliki header dan minimal satu baris data.');const headers=rows.shift().map(x=>x.toLowerCase().replace(/[^a-z_]/g,''));const col=k=>headers.indexOf(k);if(col('word')<0||col('meaning')<0)return say('Header wajib: word,meaning. Kolom opsional: level,example,part_of_speech,topic.');const parsed=rows.map(row=>({word:row[col('word')]||'',meaning:row[col('meaning')]||'',level:row[col('level')]||null,example:row[col('example')]||null,part_of_speech:row[col('part_of_speech')]||null,topic:row[col('topic')]||null,created_by:user.id,is_published:f.get('publish')==='on'})).filter(x=>x.word&&x.meaning);const existing=await db.from('vocabulary').select('word');if(existing.error)return say(existing.error.message);const seen=new Set((existing.data||[]).map(x=>x.word.toLowerCase()));const unique=parsed.filter(x=>{const k=x.word.toLowerCase();if(seen.has(k))return false;seen.add(k);return true});if(!unique.length)return say('Tidak ada kata baru untuk diimpor. Kata duplikat dilewati.');const result=await db.from('vocabulary').insert(unique);say(result.error?result.error.message:'Impor selesai: '+unique.length+' kata ditambahkan; '+(parsed.length-unique.length)+' duplikat atau baris kosong dilewati.',!result.error);if(!result.error){e.target.reset();loadContent()}};document.getElementById('addmat').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target),rawVideos=String(f.get('video_urls')||'').split(String.fromCharCode(10)).map(x=>x.trim()).filter(Boolean),rawSources=String(f.get('sources')||'').split(String.fromCharCode(10)).map(x=>x.trim()).filter(Boolean),files=Array.from(f.getAll('pdfs')).filter(x=>x&&x.size);
 const parsedVideos=rawVideos.map(url=>({url,id:youtubeId(url)}));
 if(parsedVideos.some(x=>!x.id))return say('Ada URL YouTube yang tidak valid. Periksa setiap baris.');
 const parsedSources=rawSources.map(line=>{const parts=line.split('|');return {title:(parts.shift()||'').trim(),url:parts.join('|').trim()}}).filter(x=>x.title&&(x.url.startsWith('https://')||x.url.startsWith('http://')));
 if(rawSources.length!==parsedSources.length)return say('Sumber harus ditulis satu per baris dengan format Judul | URL.');
 if(files.some(x=>x.type!=='application/pdf'||x.size>10485760))return say('Setiap PDF harus berformat PDF dan maksimal 10 MB.');
 const firstVideo=parsedVideos[0]?.url||null,uploaded=[];
 const r=await db.from('materials').insert({title:f.get('title'),subject:f.get('subject'),topic:f.get('topic'),description:f.get('description'),youtube_url:firstVideo,video_title:firstVideo?'Video 1':null,pdf_path:null,is_published:false,status:'draft',created_by:user.id}).select('id').single();
 if(r.error)return say(r.error.message);const materialId=r.data.id;
 for(let i=0;i<parsedVideos.length;i++){const v=parsedVideos[i],saved=await db.from('material_videos').insert({material_id:materialId,title:'Video '+(i+1),youtube_url:v.url,video_id:v.id,display_order:i});if(saved.error)return say('Materi tersimpan sebagai draft, tetapi video '+(i+1)+' gagal: '+saved.error.message)}
 if(parsedSources.length){const saved=await db.from('material_sources').insert(parsedSources.map((x,i)=>({material_id:materialId,title:x.title,source_url:x.url,display_order:i})));if(saved.error)return say('Materi tersimpan sebagai draft, tetapi referensi gagal: '+saved.error.message)}
 for(let i=0;i<files.length;i++){const file=files[i],path=user.id+'/'+crypto.randomUUID()+'-'+file.name.replace(/[^a-zA-Z0-9._-]/g,'_'),u=await db.storage.from('abs-materials').upload(path,file,{contentType:'application/pdf'});if(u.error)return say('Materi tersimpan sebagai draft, tetapi upload PDF gagal: '+u.error.message);uploaded.push(path);const saved=await db.from('material_pdfs').insert({material_id:materialId,title:file.name,storage_path:path,display_order:i});if(saved.error)return say('PDF terunggah, tetapi metadata gagal disimpan: '+saved.error.message);if(i===0)await db.from('materials').update({pdf_path:path}).eq('id',materialId)}
 if(f.get('publish')==='on'){const pub=await db.from('materials').update({is_published:true,status:'published',updated_at:new Date().toISOString()}).eq('id',materialId);if(pub.error)return say('Konten tersimpan sebagai draft. Publikasi gagal: '+pub.error.message)}
 say('Materi berhasil disimpan'+(f.get('publish')==='on'?' dan dipublikasikan.': ' sebagai draft.'),true);e.target.reset();loadContent()
 };document.getElementById('addv').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),r=await db.from('vocabulary').insert({word:f.get('word'),meaning:f.get('meaning'),level:f.get('level'),example:f.get('example'),is_published:!!f.get('publish'),created_by:user.id});say(r.error?r.error.message:'Kosakata tersimpan.');if(!r.error)loadContent()};document.getElementById('addgame').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),r=await db.from('external_games').insert({title:f.get('title'),url:f.get('url'),description:f.get('description'),platform:f.get('platform'),is_published:!!f.get('publish'),created_by:user.id});say(r.error?r.error.message:'Game tersimpan.');if(!r.error)loadContent()};document.getElementById('addquiz').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);if(f.get('quiz_type')==='weekly_challenge'&&f.get('publish')==='on'){await db.from('quizzes').update({is_published:false,archived_at:new Date().toISOString()}).eq('quiz_type','weekly_challenge').eq('is_published',true)}const r=await db.from('quizzes').insert({title:f.get('title'),quiz_type:f.get('quiz_type'),category:f.get('quiz_type'),difficulty:f.get('difficulty'),description:f.get('description'),subject:f.get('subject'),challenge_date:f.get('challenge_date')||null,week_start:f.get('challenge_date')||null,is_published:false,material_id:f.get('material_id')||null,created_by:user.id}).select('id').single();say(r.error?r.error.message:'Kuis dibuat sebagai draft dengan ID '+r.data.id+'. Tambahkan 10 soal, lalu publikasikan dari daftar konten.');if(!r.error)loadContent()};loadAdminQA();loadAdminRegistrations();loadAdminOverview();loadAdminContent()}

function parseCsv(text){const rows=[];let row=[],cell='',quoted=false;for(let i=0;i<text.length;i++){const ch=text[i];if(ch==='"'&&quoted&&text[i+1]==='"'){cell+='"';i++}else if(ch==='"'){quoted=!quoted}else if(ch===','&&!quoted){row.push(cell.trim());cell=''}else if((ch==='\n'||ch==='\r')&&!quoted){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(cell.trim());if(row.some(v=>v!==''))rows.push(row);row=[];cell=''}else cell+=ch}row.push(cell.trim());if(row.some(v=>v!==''))rows.push(row);return rows}
function exportCsv(filename,rows){if(!rows.length)return say('Belum ada data untuk diekspor.');const keys=Object.keys(rows[0]);const csv=[keys.join(','),...rows.map(r=>keys.map(k=>'"'+String(r[k]??'').replace(/"/g,'""')+'"').join(','))].join('\n');const blob=new Blob([csv],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;a.click();URL.revokeObjectURL(url)}

async function startVocabWord(id){
 const existing=await db.from('student_vocabulary_progress').select('id').eq('student_id',user.id).eq('vocabulary_id',id).maybeSingle();if(existing.error)return say(existing.error.message);if(existing.data)return say('Kata ini sudah ada di daftar belajarmu.');
 const due=new Date(Date.now()+86400000).toISOString();
 const r=await db.from('student_vocabulary_progress').insert({student_id:user.id,vocabulary_id:id,status:'learning',times_seen:1,times_correct:0,next_review_at:due,last_reviewed_at:new Date().toISOString()});
 say(r.error?r.error.message:'Kata baru masuk ke daftar review besok.',!r.error);if(!r.error)loadDailyVocab();
}
async function reviewVocabWord(id,remembered){
 const {data,error}=await db.from('student_vocabulary_progress').select('times_seen,times_correct').eq('student_id',user.id).eq('vocabulary_id',id).single();
 if(error)return say(error.message);
 const seen=(data.times_seen||0)+1,correct=(data.times_correct||0)+(remembered?1:0),mastered=remembered&&correct>=3;
 const days=remembered?(correct>=2?7:3):1;
 const patch={times_seen:seen,times_correct:correct,status:mastered?'mastered':remembered?'review':'learning',next_review_at:mastered?null:new Date(Date.now()+days*86400000).toISOString(),last_reviewed_at:new Date().toISOString(),updated_at:new Date().toISOString()};
 const r=await db.from('student_vocabulary_progress').update(patch).eq('student_id',user.id).eq('vocabulary_id',id);
 say(r.error?r.error.message:mastered?'Kata ditandai mastered.':remembered?'Bagus, kata dijadwalkan untuk review berikutnya.':'Kata dijadwalkan untuk diulang besok.',!r.error);if(!r.error)loadDailyVocab();
}
async function loadDailyVocab(){
 const host=document.getElementById('vocab-daily');if(!host||!user)return;
 const [words,progress]=await Promise.all([
  db.from('vocabulary').select('id,word,meaning,level').eq('is_published',true).order('word').limit(500),
  db.from('student_vocabulary_progress').select('vocabulary_id,status,next_review_at,times_seen,times_correct,created_at').eq('student_id',user.id)
 ]);
 if(words.error||progress.error){host.textContent=words.error?.message||progress.error?.message;return}
 const map=new Map((progress.data||[]).map(p=>[p.vocabulary_id,p])),now=Date.now(),localDay=d=>{const x=new Date(d);x.setMinutes(x.getMinutes()-x.getTimezoneOffset());return x.toISOString().slice(0,10)},today=localDay(new Date());
 const newToday=(progress.data||[]).filter(p=>p.created_at&&localDay(p.created_at)===today).length;
 const fresh=(words.data||[]).filter(w=>!map.has(w.id)).slice(0,Math.max(0,10-newToday));
 const due=(progress.data||[]).filter(p=>p.status!=='mastered'&&p.next_review_at&&new Date(p.next_review_at).getTime()<=now).slice(0,10).map(p=>(words.data||[]).find(w=>w.id===p.vocabulary_id)).filter(Boolean);
 const card=w=>'<article class="abs-item"><b>'+esc(w.word)+'</b> <span class="abs-pill">'+esc(w.level||'')+'</span><p>'+esc(w.meaning)+'</p>';
 host.innerHTML='<h3>Daily Vocabulary</h3><p class="abs-muted">Target harian: hingga 10 kata baru dan 10 kata review. Kata yang sudah tercatat tidak dihitung sebagai kata baru.</p><h4>Kata baru ('+fresh.length+'/10)</h4>'+fresh.map(w=>card(w)+'<button class="abs-btn" data-new-word="'+w.id+'">Mulai belajar</button></article>').join('')+(fresh.length?'':'<p class="abs-muted">Tidak ada kata baru yang tersisa di daftar saat ini.</p>')+'<h4>Review hari ini ('+due.length+'/10)</h4>'+due.map(w=>card(w)+'<button class="abs-btn" data-review-word="'+w.id+'" data-remembered="true">Ingat</button><button class="abs-btn" data-review-word="'+w.id+'" data-remembered="false">Ulangi lagi</button></article>').join('')+(due.length?'':'<p class="abs-muted">Belum ada kata yang jatuh tempo untuk direview.</p>');
 host.querySelectorAll('[data-new-word]').forEach(b=>b.onclick=()=>startVocabWord(b.dataset.newWord));
 host.querySelectorAll('[data-review-word]').forEach(b=>b.onclick=()=>reviewVocabWord(b.dataset.reviewWord,b.dataset.remembered==='true'));
}

async function loadStudentDashboard(){
 const [attempts,progress,questions,vp]=await Promise.all([
  db.from('quiz_attempts').select('id,score,total_questions,correct_answers,attempt_type,created_at').eq('student_id',user.id).order('created_at',{ascending:false}).limit(10),
  db.from('learning_progress').select('id,progress_percent,completed,activity_type,last_opened_at').eq('student_id',user.id).order('last_opened_at',{ascending:false}).limit(15),
  db.rpc('get_my_qa'),
  db.from('student_vocabulary_progress').select('status,is_favorite').eq('student_id',user.id)
 ]);
 const host=document.getElementById('student-history');if(!host)return;
 const pre=(attempts.data||[]).find(a=>a.attempt_type==='pretest'),post=(attempts.data||[]).find(a=>a.attempt_type==='posttest');host.innerHTML='<p><b>'+((attempts.data||[]).length)+'</b> percobaan kuis · <b>'+((progress.data||[]).filter(x=>x.completed).length)+'</b> aktivitas selesai · <b>'+((vp.data||[]).filter(x=>x.status==='mastered').length)+'</b> kata dikuasai</p>'+(pre&&post?'<p>Perubahan pre-test ke post-test: <b>'+(Number(post.score)-Number(pre.score)>0?'+':'')+(Number(post.score)-Number(pre.score)).toFixed(2)+' poin</b>.</p>':'')+((attempts.data||[]).map(a=>'<article class="abs-item">Nilai '+esc(a.score)+'/100 · '+esc(a.correct_answers)+'/'+esc(a.total_questions)+' benar · '+new Date(a.created_at).toLocaleDateString('id-ID')+'</article>').join('')||'<p class="abs-muted">Belum ada riwayat kuis.</p>');
 loadDailyVocab();const qhost=document.getElementById('myq');if(qhost)qhost.innerHTML='<h3>Pertanyaanku</h3>'+((questions.data||[]).map(q=>'<article class="abs-item"><b>'+esc(q.question)+'</b><p class="abs-muted">Status: '+esc(q.status)+'</p>'+(q.answer?'<p>'+esc(q.answer)+'</p>':'')+'</article>').join('')||'<p class="abs-muted">Belum ada pertanyaan.</p>');
}
async function loadAdminOverview(){
 const [regs,users,materials,quizzes,attempts,qa,pre,post]=await Promise.all([
  db.from('registrations').select('id',{count:'exact',head:true}),
  db.from('profiles').select('id',{count:'exact',head:true}),
  db.from('materials').select('id',{count:'exact',head:true}),
  db.from('quizzes').select('id',{count:'exact',head:true}),
  db.from('quiz_attempts').select('id',{count:'exact',head:true}),
  db.from('qa_questions').select('id',{count:'exact',head:true}).eq('status','pending'),
  db.from('quiz_attempts').select('score').eq('attempt_type','pretest').limit(500),
  db.from('quiz_attempts').select('score').eq('attempt_type','posttest').limit(500)
 ]);
 const avg=rows=>rows?.length?rows.reduce((sum,x)=>sum+Number(x.score||0),0)/rows.length:null;const preAvg=avg(pre.data),postAvg=avg(post.data),gain=preAvg!==null&&postAvg!==null?postAvg-preAvg:null;const el=document.getElementById('admin-overview');if(el)el.innerHTML=panel('Ringkasan admin & dampak','<div class="abs-grid">'+[['Pendaftaran',regs.count],['Akun siswa',users.count],['Materi',materials.count],['Kuis',quizzes.count],['Percobaan kuis',attempts.count],['Q&A menunggu',qa.count],['Rata-rata pre-test',preAvg===null?'—':preAvg.toFixed(1)],['Rata-rata post-test',postAvg===null?'—':postAvg.toFixed(1)],['Perubahan rata-rata',gain===null?'Belum cukup data':(gain>0?'+':'')+gain.toFixed(1)+' poin']].map(x=>'<article class="abs-item"><b>'+(x[1]??'—')+'</b><p>'+x[0]+'</p></article>').join('')+'</div><p class="abs-muted">Perbandingan dihitung dari seluruh percobaan pre-test dan post-test yang tersimpan; hasil hanya ditampilkan jika tersedia data.</p>');
}
async function loadAdminContent(){
 const [m,v,g,q,s]=await Promise.all([
  db.from('materials').select('id,title,is_published').order('created_at',{ascending:false}).limit(50),
  db.from('vocabulary').select('id,word,is_published').order('created_at',{ascending:false}).limit(50),
  db.from('external_games').select('id,title,is_published').order('created_at',{ascending:false}).limit(50),
  db.from('quizzes').select('id,title,is_published').order('created_at',{ascending:false}).limit(50),
  db.from('cheat_sheets').select('id,title,status').order('created_at',{ascending:false}).limit(50)
 ]);
 const el=document.getElementById('admin-content-list');if(!el)return;
 const row=(table,x,label,pub)=>'<article class="abs-item"><div class="abs-row"><span>'+esc(label)+'</span><span class="abs-muted">'+(pub?'Published':'Draft')+'</span><button class="abs-btn" data-toggle="'+table+'" data-id="'+x.id+'" data-pub="'+(!pub)+'">'+(pub?'Arsipkan':'Publikasikan')+'</button></div></article>';
 el.innerHTML=panel('Kelola & arsip konten','<h3>Materi</h3>'+((m.data||[]).map(x=>row('materials',x,x.title,x.is_published)).join('')||'Kosong')+'<h3>Kosakata</h3>'+((v.data||[]).map(x=>row('vocabulary',x,x.word,x.is_published)).join('')||'Kosong')+'<h3>Game</h3>'+((g.data||[]).map(x=>row('external_games',x,x.title,x.is_published)).join('')||'Kosong')+'<h3>Kuis</h3>'+((q.data||[]).map(x=>row('quizzes',x,x.title,x.is_published)).join('')||'Kosong')+'<h3>Cheat sheets</h3>'+((s.data||[]).map(x=>row('cheat_sheets',x,x.title,x.status==='published')).join('')||'Kosong'));
 el.querySelectorAll('[data-toggle]').forEach(b=>b.onclick=async()=>{const table=b.dataset.toggle,id=b.dataset.id,pub=b.dataset.pub==='true';const patch=table==='cheat_sheets'?{status:pub?'published':'archived'}:{is_published:pub,...(table==='materials'?{status:pub?'published':'archived'}:{})};const r=await db.from(table).update(patch).eq('id',id);say(r.error?r.error.message:'Status konten diperbarui.');if(!r.error)loadContent()});
}

async function loadAdminRegistrations(){
 const r=await db.from('registrations').select('id,full_name,class_name,school,status,created_at').order('created_at',{ascending:false}).limit(60);
 const el=document.getElementById('admin-registrations');if(!el)return;
 el.innerHTML=panel('Manajemen pendaftaran','<button class="abs-btn" id="export-regs">Ekspor CSV peserta</button>'+((r.data||[]).map(x=>'<article class="abs-item"><b>'+esc(x.full_name)+'</b> · '+esc(x.class_name)+' · '+esc(x.school)+'<select class="abs-input" data-reg="'+x.id+'"><option value="new">new</option><option value="pending">pending</option><option value="accepted">accepted</option><option value="rejected">rejected</option><option value="active">active</option><option value="completed">completed</option></select></article>').join('')||'Belum ada pendaftaran.'));
 const exportBtn=document.getElementById('export-regs');if(exportBtn)exportBtn.onclick=()=>exportCsv('abs-registrations.csv',r.data||[]);
 el.querySelectorAll('[data-reg]').forEach(s=>{s.value=(r.data.find(x=>x.id===s.dataset.reg)||{}).status;s.onchange=async()=>{const u=await db.from('registrations').update({status:s.value,reviewed_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq('id',s.dataset.reg);say(u.error?u.error.message:'Status peserta diperbarui.')}})
}
async function loadAdminQA(){const {data,error}=await db.from('qa_questions').select('id,question,display_name').eq('status','pending').order('created_at',{ascending:true});const el=document.getElementById('admin-qa');if(error||!el)return;el.innerHTML='<h3>Q&A menunggu jawaban</h3>'+(data||[]).map(x=>'<article class="abs-item"><b>'+esc(x.display_name)+'</b><p>'+esc(x.question)+'</p><textarea class="abs-input" id="ans-'+x.id+'" placeholder="Jawaban"></textarea><button class="abs-btn" data-answer="'+x.id+'">Jawab & publikasikan</button></article>').join('');el.querySelectorAll('[data-answer]').forEach(b=>b.onclick=async()=>{const id=b.dataset.answer,answer=document.getElementById('ans-'+id).value.trim();if(!answer)return say('Isi jawaban.');const r=await db.from('qa_questions').update({answer,status:'answered',is_published:true,answered_at:new Date().toISOString()}).eq('id',id);say(r.error?r.error.message:'Jawaban dipublikasikan.');if(!r.error)loadContent()})}
function anonymousSessionId(){let id=sessionStorage.getItem('abs-session-id');if(!id){id=crypto.randomUUID();sessionStorage.setItem('abs-session-id',id)}return id}
async function playQuiz(id){
 const [qz,qs]=await Promise.all([
  db.from('quizzes').select('title').eq('id',id).eq('is_published',true).single(),
  db.rpc('get_public_quiz_questions',{p_quiz_id:id})
 ]);
 if(qz.error||qs.error)return say(qz.error?.message||qs.error?.message);
 const questions=qs.data||[];if(!questions.length)return say('Quiz belum memiliki soal aktif.');
 const host=document.createElement('div');host.className='abs-panel';
 host.innerHTML='<h3>'+esc(qz.data.title)+'</h3><p class="abs-muted">'+questions.length+' soal · tidak perlu login</p>'+
  questions.map((q,i)=>'<div class="abs-item"><b>'+(i+1)+'. '+esc(q.question_text)+'</b>'+(q.options||[]).map((o,j)=>'<label class="abs-label"><input type="radio" name="q'+q.id+'" value="'+j+'"> '+esc(o)+'</label>').join('')+'</div>').join('')+
  '<button id="submit-abs-quiz" class="abs-btn">Kirim jawaban</button><div id="quiz-result"></div>';
 document.getElementById('abs-content').appendChild(host);host.scrollIntoView({behavior:'smooth',block:'start'});
 document.getElementById('submit-abs-quiz').onclick=async()=>{
  const answers={};for(const q of questions){const selected=host.querySelector('input[name="q'+q.id+'"]:checked');if(!selected)return say('Jawab semua soal terlebih dahulu.');answers[q.id]=Number(selected.value)}
  const r=await db.rpc('submit_public_quiz_attempt',{p_quiz_id:id,p_answers:answers,p_session_id:anonymousSessionId(),p_duration_seconds:null});
  if(r.error)return say(r.error.message);
  const a=r.data,review=a.review||[];
  document.getElementById('quiz-result').innerHTML='<h4>Hasil Quiz</h4><p><b>Skor '+esc(a.score)+'/100</b> · Benar '+esc(a.correct_answers)+' dari '+esc(a.total_questions)+'</p>'+
   review.map((x,i)=>'<article class="abs-item"><b>'+(i+1)+'. '+esc(x.question_text)+'</b><p>Jawabanmu: '+esc(x.options?.[x.selected_index]??'—')+'</p><p>Jawaban benar: <b>'+esc(x.options?.[x.correct_index]??'')+'</b></p><p>'+esc(x.explanation||'Tidak ada pembahasan.')+'</p></article>').join('');
  document.getElementById('submit-abs-quiz').disabled=true;
 };
}
db.auth.onAuthStateChange(()=>setTimeout(refresh,0));init();
})();db.auth.onAuthStateChange(()=>setTimeout(refresh,0));init();
})();