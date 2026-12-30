"use strict";
// Ôn thi lý thuyết lái xe. Dữ liệu nằm trong du-lieu/, trang này chỉ hiển thị và chấm bài.
const KEY="onthilaixe";      // khóa localStorage riêng của trang này
const KEEP=10;               // số bài thi gần nhất được giữ lại
const BANK=window.NGAN_HANG,RULES=window.QUY_CHE,WHY=window.GIAI_THICH||{},NOTES=window.GHI_CHU||{};

const $=id=>document.getElementById(id);
const app=$("app"),over=$("over");
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const obj=x=>x&&typeof x==="object"?x:{};
const int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
const sum=a=>a.reduce((x,y)=>x+y,0);
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const two=n=>String(n).padStart(2,"0");
const mmss=s=>two(Math.floor(s/60))+":"+two(s%60);
const words=s=>{const m=Math.floor(s/60),r=s%60;return (m?m+" phút":"")+(m&&r?" ":"")+(r||!m?r+" giây":"")};
const day=iso=>iso.split("-").reverse().join("/");
const when=t=>{const d=new Date(t);return two(d.getHours())+":"+two(d.getMinutes())+" ngày "+two(d.getDate())+"/"+two(d.getMonth()+1)+"/"+d.getFullYear()};

// ===== BỘ CÂU HỎI VÀ QUY CHẾ THEO HẠNG =====
const Q={},CLASS={},TOPIC={};
if(BANK&&RULES){
  BANK.cauHoi.forEach(q=>{Q[q.so]=q});
  RULES.hang.forEach(h=>{CLASS[h.ma]=h});
  BANK.chuDe.forEach(t=>{TOPIC[t.so]=t});
}
const inClass=h=>BANK.cauHoi.filter(q=>q.bo.includes(h.bo));
const inTopic=(h,t)=>inClass(h).filter(q=>q.chuDe===t);
const topicsOf=h=>BANK.chuDe.filter(t=>inTopic(h,t.so).length);
const partName=p=>p.tu.map(t=>TOPIC[t].ten).join("; ");
// Một đề: mỗi phần lấy ngẫu nhiên đúng số câu trong bộ của hạng, không lặp, các phần theo thứ tự chủ đề.
function makePaper(h){
  const paper=[];
  h.phanBo.forEach(p=>{
    const pool=inClass(h).filter(q=>p.tu.includes(q.chuDe));
    if(pool.length<p.cau)throw new Error("Không đủ câu cho phần "+p.tu);
    paper.push(...shuffle(pool).slice(0,p.cau).map(q=>q.so));
  });
  return paper;
}
const isRight=(so,chosen)=>chosen===Q[so].dung;
const countRight=r=>r.de.filter((so,i)=>isRight(so,r.tl[i])).length;
const passed=r=>countRight(r)>=r.dat;

// ===== LƯU TRỮ: thiếu, hỏng, đầy hoặc bị chặn thì trang vẫn chạy =====
let saveFailed=false;
let seen="";                // bản đã lưu mà màn hình đang dựa vào, xem sync()
const read=()=>{try{return localStorage.getItem(KEY)}catch(e){saveFailed=true;return null}};
function cleanPaper(r){
  r=obj(r);
  const ok=int(r.id,1,1e15)&&CLASS[r.hang]&&int(r.phut,1,600)&&Array.isArray(r.de)&&r.de.length>0&&r.de.length<=600&&int(r.dat,1,r.de.length)&&
    r.de.every(so=>Number.isInteger(so)&&Q[so])&&new Set(r.de).size===r.de.length&&
    Array.isArray(r.tl)&&r.tl.length===r.de.length&&r.tl.every((a,i)=>int(a,0,Q[r.de[i]].y.length));
  return ok?{id:r.id,hang:r.hang,phut:r.phut,dat:r.dat,de:r.de,tl:r.tl}:null;
}
function load(){
  const s={bo:BANK.phienBan,hang:null,tour:{},hoc:{},lai:{},vt:{},bai:null,kq:[]};
  let raw={};
  try{raw=obj(JSON.parse(read()))}catch(e){}
  if(typeof raw.hang==="string"&&Object.keys(CLASS).includes(raw.hang))s.hang=raw.hang;
  if(raw.bo!==s.bo)return s; // tiến độ của một bộ câu hỏi khác: số câu không còn chỉ cùng nội dung
  Object.keys(CLASS).forEach(h=>{if(obj(raw.tour)[h]===true)s.tour[h]=true});
  Object.keys(obj(raw.hoc)).forEach(so=>{if(Q[so]&&int(raw.hoc[so],1,Q[so].y.length))s.hoc[so]=raw.hoc[so]});
  Object.keys(obj(raw.lai)).forEach(so=>{if(Q[so]&&raw.lai[so]===true&&!s.hoc[so])s.lai[so]=true}); // câu sai đã xóa để làm lại, chưa trả lời lại
  Object.keys(TOPIC).forEach(t=>{const so=obj(raw.vt)[t];if(Number.isInteger(so)&&Q[so]&&Q[so].chuDe===+t)s.vt[t]=so});
  const run=cleanPaper(raw.bai);
  if(run)s.bai=Object.assign(run,{o:int(raw.bai.o,0,run.de.length-1)?raw.bai.o:0});
  if(Array.isArray(raw.kq))s.kq=raw.kq.map(r=>{const c=cleanPaper(r);return c&&int(r.giay,0,c.phut*60)?Object.assign(c,{giay:r.giay,het:r.het===true}):null}).filter(Boolean).slice(0,KEEP);
  return s;
}
let store=BANK&&RULES?load():null;
if(store)seen=read();
// Đọc lại bản mới nhất trước khi sửa, để hai thẻ cùng mở không ghi đè lên nhau.
function change(fn){
  const same=saveFailed||read()===seen;
  if(!saveFailed){const fresh=load();if(!saveFailed)store=fresh}
  fn(store);
  try{const text=JSON.stringify(store);localStorage.setItem(KEY,text);saveFailed=false;seen=same?text:""}catch(e){saveFailed=true} // "": lần sync() tới sẽ vẽ lại
  showSaveNote();
}
// Hai thẻ cùng mở: trang chỉ làm việc với dữ liệu mà nó đang hiện. Hàm này chạy trước mỗi lần bấm, mỗi phím, mỗi nhịp đồng hồ
// và khi thẻ khác vừa lưu. Nếu bản đã lưu khác bản đang hiện thì vẽ lại và trả về true: thao tác đó bỏ qua, người dùng bấm lại trên màn hình mới.
function sync(){
  if(saveFailed)return false;
  const text=read();if(saveFailed||text===seen)return false;
  const hang=store.hang;store=load();seen=text;
  if(page==="ket-qua"||(page==="huong-dan"||page==="nguon")&&store.hang===hang){showClass();return false} // không hiện gì có thể đã đổi
  if(page==="dang-thi"){if(!store.bai||store.bai.id!==testId){swap(after(testId));return true}}
  else if(page!=="cau"||store.hang!==hang){quiet=true;route();quiet=false;return true}
  if($("askT"))closeOver(true); // câu hỏi trong hộp dựa trên số liệu cũ
  showClass();refresh();return true;
}
function showSaveNote(){
  const old=$("nosave");
  if(saveFailed&&!old)app.insertAdjacentHTML("afterbegin",'<p class="note" id="nosave" role="status" style="margin-bottom:14px">Trình duyệt này không lưu được dữ liệu. Vẫn học và thi được, nhưng tải lại hoặc đóng trang thì mất tiến độ và bài đang làm.</p>');
  else if(!saveFailed&&old)old.remove();
}

// ===== CHUYỂN TRANG bằng phần # của địa chỉ, nên nút Quay lại của trình duyệt dùng được =====
// refresh: vẽ lại câu đang mở; testId: bài thi đang hiện; quiet: vẽ lại mà không cuộn và không đổi ô đang chọn
let page="",started=false,refresh=null,testId=0,quiet=false;
function showClass(){const b=$("cls");b.hidden=!store.hang;if(store.hang)b.innerHTML="Hạng <b>"+esc(store.hang)+"</b><span class=\"sr\">, bấm để đổi hạng</span>"}
const goTo=h=>{if(location.hash.slice(1)===h)route();else location.hash=h};
const swap=h=>{if(location.hash.slice(1)===h)route();else location.replace("#"+h)};
const cls=()=>CLASS[store.hang];
function route(){
  const h=location.hash.slice(1);let m;
  closeOver(true);
  if(!store.hang&&h!=="nguon"&&h!=="hang"){page="hang";viewClasses()}
  else if(h==="hang"){page=h;viewClasses()}
  else if(m=/^huong-dan(?:-(\d))?$/.exec(h)){page="huong-dan";viewTour(+(m[1]||1))}
  else if(h==="hoc"){page=h;viewLearn()}
  else if((m=/^chu-de-(\d)$/.exec(h))&&inTopic(cls(),+m[1]).length){const list=inTopic(cls(),+m[1]),last=store.vt[m[1]];swap("cau-"+(list.some(q=>q.so===last)?last:list[0].so));return}
  else if((m=/^cau-(\d+)$/.exec(h))&&Q[m[1]]&&Q[m[1]].bo.includes(cls().bo)){page="cau";viewStudy(Q[m[1]])}
  else if(h==="thi"){page=h;viewExam()}
  else if(h==="dang-thi"){if(!store.bai){swap("thi");return}page=h;viewTest();}
  else if((m=/^ket-qua-(\d+)$/.exec(h))&&store.kq.some(r=>r.id===+m[1])){page="ket-qua";viewResult(store.kq.find(r=>r.id===+m[1]))}
  else if(h==="nguon"){page=h;viewSource()}
  else if(h){swap("");return}
  else {page="";viewHome()}
  showClass();
  showSaveNote();
  if(!quiet)scrollTo(0,0);
  const t=app.querySelector("h1");
  document.title=(page&&t?(page==="cau"?"Câu "+h.slice(4):page==="dang-thi"?"Đang thi":t.textContent)+" · ":"")+"Ôn thi lý thuyết lái xe";
  if(started&&t&&!quiet)t.focus({preventScroll:true});
  started=true;
}

// ===== HỘP HỎI LẠI và HÌNH PHÓNG TO =====
let closeOver=()=>{};
function openOver(html,cancel){
  const back=document.activeElement;
  over.innerHTML=html;$("page").setAttribute("aria-hidden","true");document.documentElement.style.overflow="hidden";
  closeOver=silent=>{
    if(!over.innerHTML)return;
    over.innerHTML="";$("page").removeAttribute("aria-hidden");document.documentElement.style.overflow="";
    if(!silent&&back&&document.contains(back))back.focus({preventScroll:true});
  };
  over.onclick=e=>{if(e.target===over.firstElementChild)cancel()};
  over.onkeydown=e=>{
    if(e.key==="Escape"){e.preventDefault();cancel()}
    if(e.key==="Tab"){
      const all=over.querySelectorAll("button"),a=all[0],z=all[all.length-1];
      if(e.shiftKey&&(document.activeElement===a||!over.contains(document.activeElement))){e.preventDefault();z.focus()}
      else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}
    }
  };
}
function ask(title,text,stay,go,done){
  openOver(`<div class="veil"><div class="box stack" role="dialog" aria-modal="true" aria-labelledby="askT" aria-describedby="askP"><h2 id="askT">${title}</h2><p id="askP">${text}</p><div class="row"><button class="pri" id="stay">${stay}</button><button id="go">${go}</button></div></div></div>`,()=>closeOver());
  $("stay").onclick=()=>closeOver();$("go").onclick=()=>{closeOver(true);done()};$("stay").focus();
}
function zoom(q){
  const [w,h]=q.hinh,shown=(app.querySelector(".pic")||{}).clientWidth||0;
  openOver(`<div class="zoom" role="dialog" aria-modal="true" aria-label="Hình của câu ${q.so}, phóng to"><div class="pan" tabindex="0"><img alt="Hình của câu ${q.so}" src="${src(q)}"></div><div class="row"><button id="less">Nhỏ hơn</button><button id="more">Lớn hơn</button><button class="pri" id="shut">Đóng</button></div></div>`,()=>closeOver());
  const pan=over.querySelector(".pan"),img=pan.firstElementChild,fit=()=>Math.min(pan.clientWidth,pan.clientHeight*w/h);
  let k=1;while(k<4&&fit()*k<shown*1.4)k+=.5;
  const show=()=>{const W=Math.round(fit()*k);img.style.width=W+"px";img.style.height=Math.round(W*h/w)+"px";$("less").setAttribute("aria-disabled",k<=1);$("more").setAttribute("aria-disabled",k>=4);
    pan.scrollLeft=(pan.scrollWidth-pan.clientWidth)/2;pan.scrollTop=(pan.scrollHeight-pan.clientHeight)/2};
  $("less").onclick=()=>{if(k>1){k-=.5;show()}};$("more").onclick=()=>{if(k<4){k+=.5;show()}};$("shut").onclick=()=>closeOver();
  show();$("shut").focus();
}

// ===== MỘT CÂU HỎI: dùng chung cho phần học, bài thi và kết quả =====
const src=q=>"hinh/q"+String(q.so).padStart(3,"0")+".webp";
// Khung giữ sẵn tỉ lệ của hình nên trang không nhảy khi hình tải xong.
const picture=q=>q.hinh?`<button class="pic" data-zoom="${q.so}" style="max-width:${Math.round(Math.min(q.hinh[0]*1.35,q.hinh[0]/q.hinh[1]*440))}px" aria-label="Hình của câu ${q.so}. Bấm để phóng to"><span style="padding-top:${(q.hinh[1]/q.hinh[0]*100).toFixed(3)}%"><img alt="" src="${src(q)}"></span></button><p class="hint">Bấm vào hình để phóng to</p>`:"";
document.addEventListener("error",e=>{ // hình không tải được: nói rõ và cho thử lại
  const b=e.target.closest&&e.target.closest(".pic");if(!b)return;
  const q=Q[b.dataset.zoom],p=document.createElement("div");p.className="note";p.style.marginTop="14px";
  p.innerHTML='<p>Không tải được hình của câu này. Hãy kiểm tra mạng.</p><button style="margin-top:8px">Tải lại hình</button>';
  if(b.nextElementSibling)b.nextElementSibling.remove();b.replaceWith(p);
  p.querySelector("button").onclick=()=>{p.insertAdjacentHTML("afterend",picture(q));p.remove()};
},true);
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-zoom]");if(b)zoom(Q[b.dataset.zoom])});
// mode: "ask" chưa chấm, "done" đã chấm nhưng còn là nút, "show" chỉ để xem
function options(q,chosen,mode){
  return `<ol class="opts">${q.y.map((text,i)=>{
    const n=i+1,right=mode!=="ask"&&n===q.dung,wrong=mode!=="ask"&&n===chosen&&!right;
    const label=right?(n===chosen?"✓ Bạn chọn, đúng":"✓ Đáp án đúng"):wrong?"✗ Bạn chọn, sai":"";
    const inner=`<span class="mk">${n}</span><span class="tx">${esc(text)}</span>${label?`<span class="lb">${label}</span>`:""}`;
    const c="opt"+(right?" right":wrong?" wrong":mode==="ask"&&n===chosen?" sel":"");
    return `<li>${mode==="show"?`<div class="${c}">${inner}</div>`:`<button class="${c}" data-n="${n}" ${mode==="ask"?`aria-pressed="${n===chosen}"`:'aria-disabled="true"'}>${inner}</button>`}</li>`;
  }).join("")}</ol>`;
}
function why(q,chosen,later){
  const g=obj(WHY[q.so]),out=[];
  if(chosen&&chosen!==q.dung&&obj(g.sai)[chosen])out.push(`<h3>Vì sao ý ${chosen} sai</h3><p>${esc(g.sai[chosen])}</p>`);
  if(g.dung)out.push(`<h3>Vì sao ý ${q.dung} đúng</h3><p>${esc(g.dung)}</p>`);
  if(g.nho)out.push(`<h3>Cách nhớ</h3><p>${esc(g.nho)}</p>`);
  if(g.canCu)out.push(`<p class="soft">Căn cứ: ${esc(g.canCu)}</p>`);
  return (NOTES[q.so]?`<p class="note" style="margin-top:14px"><b>Lưu ý:</b> ${esc(NOTES[q.so])}</p>`:"")+
    (out.length?`<div class="why">${out.join("")}</div>`:later?'<p class="why soft">Phần giải thích cho câu này sẽ được bổ sung sau.</p>':"");
}
// Phím 1 đến 4 chọn ý, mũi tên trái phải chuyển câu.
let keys=null;
document.addEventListener("keydown",e=>{
  if(!keys||(page!=="cau"&&page!=="dang-thi")||over.innerHTML||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
  if(/^[1-9]$/.test(e.key))keys.pick(+e.key);
  else if(e.key==="ArrowLeft"){e.preventDefault();keys.move(-1)}
  else if(e.key==="ArrowRight"){e.preventDefault();keys.move(1)}
});

// ===== CHỌN HẠNG =====
const km=(h,cap)=>`<span class="km" aria-hidden="true"><i>${cap||""}</i><b>${esc(h)}</b></span>`;
function viewClasses(){
  const groups=[];RULES.hang.forEach(h=>{if(!groups.includes(h.nhom))groups.push(h.nhom)});
  const run=store.bai;
  app.innerHTML=`<h1 tabindex="-1">${store.hang?"Đổi hạng giấy phép lái xe":"Bạn sắp thi hạng nào?"}</h1>
  <p style="margin:8px 0 18px">Chọn một hạng. Trang chỉ hiện câu hỏi và cấu trúc đề của hạng đó. ${store.hang?"Tiến độ đã học được giữ nguyên.":"Bạn đổi lại được bất cứ lúc nào."}</p>
  ${run?`<p class="note" style="margin-bottom:16px">Bài thi hạng ${esc(run.hang)} đang làm dở vẫn được giữ và đồng hồ vẫn chạy.</p>`:""}
  ${groups.map(g=>`<h2>${esc(g)}</h2><ul class="classes">${RULES.hang.filter(h=>h.nhom===g).map(h=>`<li><button data-h="${h.ma}"${h.ma===store.hang?' aria-current="true"':""}>${km(h.ma)}<span><b>Hạng ${h.ma}${h.ma===store.hang?" (đang chọn)":""}</b>${h.loai?`<small>${esc(h.loai)}</small>`:""}<small class="num">Học ${inClass(h).length} câu, đề thi ${h.cau} câu</small></span></button></li>`).join("")}</ul>`).join("")}
  <p class="soft">Loại xe được ghi rút gọn theo đáp án các câu ${Math.min(...RULES.hang.filter(h=>h.loaiCau).map(h=>h.loaiCau))} đến ${Math.max(...RULES.hang.filter(h=>h.loaiCau).map(h=>h.loaiCau))} của bộ đề, chưa nêu đủ mọi loại xe. Hạng không có dòng này thì bộ đề không nói rõ.</p>`;
  app.querySelectorAll("[data-h]").forEach(b=>{b.onclick=()=>{const first=!store.hang;change(s=>{s.hang=b.dataset.h});goTo(first?"huong-dan-1":"")}});
}

// ===== TRANG CHÍNH =====
function progress(list){const done=list.filter(q=>store.hoc[q.so]),right=done.filter(q=>isRight(q.so,store.hoc[q.so])).length;return {all:list.length,done:done.length,right,wrong:done.length-right,again:list.filter(q=>store.lai[q.so]).length}}
const meter=p=>`<div class="meter" aria-hidden="true"><i style="width:${p.right/p.all*100}%"></i><i style="width:${p.wrong/p.all*100}%"></i></div>`;
const tally=p=>(p.done?`Đã làm ${p.done}/${p.all}: đúng ${p.right}, sai ${p.wrong}`:`Chưa làm câu nào trong ${p.all} câu`)+(p.again?`, cần làm lại ${p.again}`:"");
const remain=b=>Math.max(0,Math.min(b.phut*60,Math.ceil((b.id+b.phut*6e4-Date.now())/1000)));
const runCard=b=>`<div class="box stack" style="border:3px solid var(--accent)"><h2>Bài thi hạng ${esc(b.hang)} đang làm</h2><p>Còn <b class="num" data-clock>${mmss(remain(b))}</b>. Đã trả lời ${b.tl.filter(Boolean).length}/${b.de.length} câu. Đồng hồ vẫn chạy khi bạn rời trang.</p><div class="row"><a class="btn pri" href="#dang-thi">Làm tiếp</a></div></div>`;
// Cấu trúc cũ: bảng một dòng cho hạng đang học, hoặc đủ các hạng ở trang nguồn.
const oldTable=list=>`<table><thead><tr><th scope="col">Hạng</th><th scope="col">Số câu</th><th scope="col">Phút</th><th scope="col">Đạt từ</th><th scope="col">Câu điểm liệt</th></tr></thead><tbody>${list.map(x=>`<tr${list.length>1&&x.ma===store.hang?' style="font-weight:700"':""}><td>${x.ma}</td><td>${x.cu.cau}</td><td>${x.cu.phut}${x.cu.phutThuCap?" *":""}</td><td>${x.cu.dat}</td><td>${RULES.cu.cauDiemLiet?1:0}</td></tr>`).join("")}</tbody></table>
  ${RULES.cu.cauDiemLiet?"<p>Trả lời sai câu điểm liệt là không đạt, dù đủ số câu đúng.</p>":""}${list.some(x=>x.cu.phutThuCap)?'<p class="soft">* Số phút này chỉ thấy ở nguồn thứ cấp, chưa xác nhận được ở bản chính thức.</p>':""}`;
function viewHome(){
  const h=cls(),p=progress(inClass(h)),toured=store.tour[h.ma]||p.done||p.again,last=store.kq[0];
  const next=topicsOf(h).find(t=>progress(inTopic(h,t.so)).done<inTopic(h,t.so).length)||topicsOf(h)[0];
  app.innerHTML=`<div class="hero">${km(h.ma,"Hạng")}<div><h1 tabindex="-1">Ôn thi lý thuyết lái xe hạng ${h.ma}</h1><a class="btn" href="#hang">Đổi hạng</a></div></div>
  ${store.bai?runCard(store.bai):""}
  <div class="duo">
    <section class="box"><h2>1. Học</h2><p style="margin-top:6px">${p.all} câu theo ${topicsOf(h).length} chủ đề. Chọn ý trả lời là biết ngay đúng hay sai.</p>
      ${meter(p)}<p class="tag num">${tally(p)}</p>
      <div class="push row">${toured?`<a class="btn pri" href="#chu-de-${next.so}">Học tiếp chủ đề ${next.so}</a><a class="btn" href="#hoc">Các chủ đề</a>`:'<a class="btn pri" href="#huong-dan-1">Xem hướng dẫn trước</a><a class="btn" href="#hoc">Vào học luôn</a>'}</div></section>
    <section class="box" style="margin-top:0"><h2>2. Thi thử</h2><p style="margin-top:6px">Đề ngẫu nhiên theo cấu trúc áp dụng từ ${day(RULES.apDungTu)}: ${h.cau} câu, ${h.phut} phút, đạt từ ${h.dat} câu đúng.</p>
      ${last?`<p style="margin-top:10px">Bài gần nhất, hạng ${esc(last.hang)}: <a href="#ket-qua-${last.id}">${countRight(last)}/${last.de.length} câu đúng, ${passed(last)?"đạt":"chưa đạt"}</a></p>`:""}
      <div class="push row"><a class="btn pri" href="#thi">Vào thi thử</a></div></section>
  </div>`;
}

// ===== HƯỚNG DẪN: năm bước, mọi con số lấy từ dữ liệu =====
const facts=(a,b,c)=>`<dl class="facts"><div><dt>câu hỏi</dt><dd>${a}</dd></div><div><dt>phút</dt><dd>${b}</dd></div><div><dt>câu đúng để đạt</dt><dd>${c}</dd></div></dl>`;
const mixNote=h=>h.phanBoChinhThuc?"":`<p class="note">Số câu, số phút và mức đạt là số chính thức. Cách chia theo chủ đề là <b>ước tính của trang này</b>, tính theo tỉ lệ của cấu trúc cũ, vì chưa tìm thấy cách chia chính thức. Đề thật có thể khác.</p>`;
const mixTable=h=>`<table><thead><tr><th scope="col">Chủ đề</th><th scope="col">Số câu</th></tr></thead><tbody>${h.phanBo.map(p=>{const names=p.tu.filter(t=>inTopic(h,t).length).map(t=>t+". "+esc(TOPIC[t].ten));return `<tr><td>${names.join("<br>")}</td><td>${p.cau}</td></tr>`}).join("")}</tbody><tfoot><tr><th scope="row">Cả đề</th><td>${h.cau}</td></tr></tfoot></table>`;
const newBank=()=>`<b>Câu hỏi có thể thay đổi từ ${day(RULES.apDungTu)}.</b> ${esc(RULES.thayDoi)} Đến ${day(BANK.ngayDuLieu)} chưa tìm thấy bộ câu hỏi mới nào được công bố, nên trang dùng bộ hiện hành.`;
function points(h){
  const all=inClass(h),pic=[5,6].filter(t=>inTopic(h,t).length&&inTopic(h,t).every(q=>q.hinh)),both=all.filter(q=>q.y.some(y=>/^(Cả|Tất cả) .*(ý|đáp án)/.test(y))).length;
  const top=h.phanBo.slice().sort((a,b)=>b.cau-a.cau).slice(0,3);
  return [
    `<b>Được sai tối đa ${h.cau-h.dat} câu.</b> Đề ${h.cau} câu, cần ${h.dat} câu đúng. Câu bỏ trống không được tính là đúng, nên hãy trả lời hết.`,
    `<b>Trung bình khoảng ${Math.floor(h.phut*60/h.cau)} giây mỗi câu.</b> Gặp câu khó, chọn tạm một ý rồi quay lại sau.`,
    `<b>Ba phần nhiều câu nhất</b>${h.phanBoChinhThuc?"":" (theo ước tính)"}: ${top.map(p=>esc(partName(p))+" ("+p.cau+" câu)").join("; ")}.`,
    pic.length?`<b>Biển báo và sa hình phải nhìn hình mới trả lời được.</b> Mọi câu của chủ đề ${pic.join(" và ")} đều có hình. Bấm vào hình để xem rõ biển, đèn, vạch kẻ và hướng mũi tên.`:"",
    `<b>Đọc hết các ý rồi mới chọn.</b> Mỗi câu chỉ có một đáp án đúng, nhưng ${both} câu của hạng này có ý dạng “Cả hai ý trên”.`,
    `<b>Để ý chữ “không”.</b> “Được phép” và “không được phép” cho hai đáp án khác nhau.`,
    RULES.cauDiemLiet?"":`<b>Cấu trúc mới không còn câu điểm liệt.</b> Quy định đó chỉ áp dụng cho người thi đến hết ${day(RULES.cu.den)}.`
  ].filter(Boolean);
}
function tourSteps(h){
  const list=topicsOf(h),all=inClass(h).length;
  return [
    ["Bộ câu hỏi có gì?",`<p>Bộ chính thức có ${BANK.cauHoi.length} câu, chia thành ${BANK.chuDe.length} chủ đề. ${all===BANK.cauHoi.length?`Hạng ${h.ma} học cả bộ:`:`Hạng ${h.ma} chỉ học ${all} câu trong đó, trang đã lọc sẵn cho bạn:`}</p>
      <table><thead><tr><th scope="col">Chủ đề</th><th scope="col">Số câu</th></tr></thead><tbody>${list.map(t=>`<tr><td>${t.so}. ${esc(t.ten)}</td><td>${inTopic(h,t.so).length}</td></tr>`).join("")}</tbody><tfoot><tr><th scope="row">Tổng</th><td>${all}</td></tr></tfoot></table>
      <p class="soft">Số của mỗi câu trên trang là số trong bộ chính thức, nên bạn đối chiếu với sách được.</p>`],
    [`Đề thi hạng ${h.ma} ra sao?`,`<p>Cấu trúc áp dụng từ ${day(RULES.apDungTu)}:</p>${facts(h.cau,h.phut,h.dat)}${mixTable(h)}${mixNote(h)}
      <h2>Nếu thi trước ${day(RULES.apDungTu)}</h2><p>Khi đó vẫn là cấu trúc cũ:</p>${oldTable([h])}
      ${h.bo==="A1_A"&&RULES.mienA1A?`<p class="soft">Người dự thi hạng A1, A đã có giấy phép lái xe ô tô còn hiệu lực được miễn thi lý thuyết (${esc(RULES.mienA1A)}).</p>`:""}`],
    ["Học với trang này thế nào?",`<ol class="steps"><li><b>Học từng chủ đề.</b> Chọn một ý, trang chấm ngay và chỉ ra đáp án đúng.</li><li><b>Làm lại câu sai.</b> Trong danh sách câu của mỗi chủ đề, câu sai có dấu ✗. Bấm “Làm lại các câu sai” để thử lại. Câu chưa làm lại xong có dấu ↻.</li><li><b>Thi thử khi đã học qua các chủ đề.</b> Đề ngẫu nhiên, có đồng hồ. Đáp án chỉ hiện sau khi nộp bài.</li><li><b>Xem lại từng câu trong kết quả.</b> Trang giữ ${KEEP} bài gần nhất.</li></ol>
      <p class="soft">Dùng máy tính: phím 1 đến 4 để chọn ý, phím mũi tên trái phải để chuyển câu. Phần giải thích từng câu sẽ được bổ sung sau. Tiến độ chỉ lưu trong trình duyệt này.</p>`],
    ["Điểm cần lưu ý",`<ul class="points">${points(h).map(x=>`<li>${x}</li>`).join("")}</ul>`],
    ["Trước khi bắt đầu",`<p>${newBank()}</p>${h.bo==="B_and_above"&&h.ma!=="B"?`<p>${esc(RULES.tuC1)}</p>`:""}<p>Trước ngày thi, hãy hỏi nơi đăng ký sát hạch xem có thay đổi gì không. Khi trang này khác văn bản chính thức thì theo văn bản chính thức.</p><p><a href="#nguon">Xem nguồn và ngày của dữ liệu</a></p>`]
  ];
}
function viewTour(n){
  const h=cls(),steps=tourSteps(h);
  if(!steps[n-1]){swap("huong-dan-1");return}
  const [title,html]=steps[n-1],last=n===steps.length;
  app.innerHTML=`<div class="mainq"><div class="qtop"><span class="tag">Hướng dẫn, bước ${n}/${steps.length}</span><a class="btn" href="#hoc" id="skip">${last?"Đóng":"Bỏ qua"}</a></div>
  <article class="box stack"><h1 tabindex="-1">${title}</h1>${html}</article></div>
  <nav class="dock" aria-label="Các bước hướng dẫn" style="grid-template-columns:repeat(2,minmax(0,1fr))">${n>1?`<a class="btn" href="#huong-dan-${n-1}">← Trước</a>`:"<span></span>"}<a class="btn pri" id="tourNext" href="#${last?"hoc":"huong-dan-"+(n+1)}">${last?"Bắt đầu học":"Tiếp →"}</a></nav>`;
  const seen=()=>change(s=>{s.tour[h.ma]=true});
  $("skip").onclick=seen;if(last)$("tourNext").onclick=seen;
}

// ===== HỌC =====
function viewLearn(){
  const h=cls(),p=progress(inClass(h));
  app.innerHTML=`<h1 tabindex="-1">Học theo chủ đề, hạng ${h.ma}</h1>${meter(p)}<p class="tag num">${tally(p)}</p>
  <div class="row" style="margin-top:9px"><a class="btn" href="#huong-dan-1">Hướng dẫn từng bước</a><a class="btn" href="#huong-dan-4">Điểm cần lưu ý</a></div>
  <ul class="topics" style="margin-top:18px">${topicsOf(h).map(t=>{const x=progress(inTopic(h,t.so)),part=h.phanBo.find(y=>y.tu.includes(t.so)),only=part&&part.tu.filter(y=>inTopic(h,y).length).length===1;
    return `<li><a href="#chu-de-${t.so}"><h2>${t.so}. ${esc(t.ten)}</h2><p class="soft num" style="margin-top:4px">${x.all} câu để học${only?`, ${h.phanBoChinhThuc?"":"khoảng "}${part.cau} câu trong đề`:""}</p>${meter(x)}<p class="tag num${x.right===x.all?" ok":""}">${x.right===x.all?"✓ Đúng cả "+x.all+" câu":tally(x)}</p></a></li>`}).join("")}</ul>`;
}
function dock(prev,next,mid){return `<nav class="dock" aria-label="Chuyển câu"><button id="prev">← Trước</button><button id="list" class="tolist" aria-expanded="false">${mid}</button><button id="next">Sau →</button></nav>`}
function wireDock(move){
  $("prev").onclick=()=>move(-1);$("next").onclick=()=>move(1);
  $("list").onclick=()=>{const on=$("two").classList.toggle("list");$("list").setAttribute("aria-expanded",on);$("list").textContent=on?"Về câu hỏi":"Danh sách";if(on)showHere();else scrollTo(0,0)};
}
// Đưa ô của câu đang xem vào tầm nhìn, chỉ cuộn trong khung danh sách hoặc trang danh sách.
function showHere(){
  const c=document.querySelector(".grid [aria-current]"),side=document.querySelector(".side");if(!c||!c.offsetParent)return;
  if(side.scrollHeight>side.clientHeight+1)side.scrollTop=c.offsetTop-side.clientHeight/2;
  else if($("two").classList.contains("list"))scrollTo(0,Math.max(0,c.getBoundingClientRect().top+scrollY-innerHeight/2));
}
function viewStudy(q){
  const h=cls(),t=TOPIC[q.chuDe],list=inTopic(h,t.so),at=list.indexOf(q);
  if(store.vt[t.so]!==q.so)change(s=>{s.vt[t.so]=q.so});
  app.innerHTML=`<div class="two" id="two"><div class="mainq">
    <div class="qtop"><a class="btn" href="#hoc">← Chủ đề</a><span class="tag num">Chủ đề ${t.so}: ${at+1}/${list.length}</span></div>
    <article class="q"><h1 class="ask" tabindex="-1"><span class="no">Câu ${q.so}</span>${esc(q.hoi)}</h1>${picture(q)}<div id="opts"></div><div id="fb" class="fb" role="status"></div><div id="after"></div></article></div>
    <aside class="side" aria-label="Danh sách câu"><h2>${t.so}. ${esc(t.ten)}</h2><p class="tag num" id="tally"></p><div class="row" id="redo"></div><div class="grid" id="grid"></div></aside></div>
    ${dock(at>0,true,"Danh sách")}`;
  $("prev").setAttribute("aria-disabled",at===0);
  if(at===list.length-1)$("next").textContent="Xong chủ đề";
  const move=d=>{const x=list[at+d];if(x)swap("cau-"+x.so);else if(d>0)goTo("hoc")};
  const paint=fresh=>{
    const a=store.hoc[q.so];
    $("opts").innerHTML=options(q,a,a?"done":"ask");
    $("opts").querySelectorAll("[data-n]").forEach(b=>{b.onclick=()=>pick(+b.dataset.n)});
    $("fb").textContent=!a?"":isRight(q.so,a)?"✓ Đúng rồi.":`✗ Chưa đúng. Đáp án đúng là ý ${q.dung}.`;
    const p=progress(list);$("tally").textContent=tally(p);
    // Đi tới câu cần làm lại kế tiếp, tính từ câu đang xem và quay vòng về đầu chủ đề.
    const nextAgain=()=>{const x=list.slice(at+1).concat(list.slice(0,at+1)).find(y=>store.lai[y.so]);if(x)swap("cau-"+x.so)};
    $("after").innerHTML=a?why(q,a,false)+`<div class="row" style="margin-top:9px"><button id="again">Làm lại câu này</button>${p.again?`<button id="nextAgain">Câu cần làm lại tiếp theo (${p.again})</button>`:""}</div>`:"";
    if(a)$("again").onclick=()=>{change(s=>{const c=s.hoc[q.so];delete s.hoc[q.so];if(c&&!isRight(q.so,c))s.lai[q.so]=true});paint();app.querySelector("h1").focus({preventScroll:true})};
    if($("nextAgain"))$("nextAgain").onclick=nextAgain;
    $("grid").innerHTML=list.map(x=>{const c=store.hoc[x.so],r=c&&isRight(x.so,c),l=store.lai[x.so];return `<button data-so="${x.so}" class="${l?"again":!c?"open":r?"right":"wrong"}"${x===q?' aria-current="true"':""} aria-label="Câu ${x.so}, ${l?"cần làm lại":!c?"chưa làm":r?"đúng":"sai"}">${x.so}<small>${l?"↻":!c?"&nbsp;":r?"✓":"✗"}</small></button>`}).join("");
    $("grid").querySelectorAll("button").forEach(b=>{b.onclick=()=>swap("cau-"+b.dataset.so)});
    $("redo").innerHTML=(p.wrong+p.again?`<button id="redoWrong">Làm lại các câu sai (${p.wrong+p.again})</button>`:"")+(p.done+p.again?'<button id="redoAll">Học lại chủ đề từ đầu</button>':"");
    if(p.wrong+p.again)$("redoWrong").onclick=()=>{change(s=>list.forEach(x=>{const c=s.hoc[x.so];if(c&&!isRight(x.so,c)){delete s.hoc[x.so];s.lai[x.so]=true}}));nextAgain()};
    if(p.done+p.again)$("redoAll").onclick=()=>ask("Học lại từ đầu?",`Xóa kết quả của ${p.done+p.again} câu trong chủ đề này. Các chủ đề khác và kết quả thi giữ nguyên.`,"Giữ lại","Xóa và học lại",()=>{change(s=>list.forEach(x=>{delete s.hoc[x.so];delete s.lai[x.so]}));swap("cau-"+list[0].so)});
    if(fresh){const b=$("opts").querySelector(`[data-n="${a}"]`);b.focus({preventScroll:true});const r=$("after").getBoundingClientRect(),low=innerHeight-90;if(r.bottom>low)scrollBy(0,Math.min(r.bottom-low,Math.max(0,b.getBoundingClientRect().top-10)))}
  };
  const pick=n=>{if(store.hoc[q.so]||n>q.y.length)return;change(s=>{if(!s.hoc[q.so]){s.hoc[q.so]=n;delete s.lai[q.so]}});paint(true)}; // thẻ khác đã trả lời thì hiện câu trả lời đó
  wireDock(move);keys={pick,move};refresh=()=>paint();paint();showHere();
}

// ===== THI THỬ =====
const pastList=list=>`<ul class="past">${list.map(r=>`<li><a href="#ket-qua-${r.id}"><span>Hạng ${esc(r.hang)}, ${when(r.id)}</span><b class="num">${countRight(r)}/${r.de.length} câu đúng, ${passed(r)?"✓ đạt":"✗ chưa đạt"}</b></a></li>`).join("")}</ul>`;
function viewExam(){
  const h=cls(),b=store.bai;
  app.innerHTML=`<h1 tabindex="-1" style="margin-bottom:14px">Thi thử hạng ${h.ma}</h1>
  <div class="duo">${b?runCard(b).replace("</div></div>",'<button id="drop">Bỏ bài này</button></div></div>'):
    `<section class="box stack">${facts(h.cau,h.phut,h.dat)}
    <ul class="points"><li>Đồng hồ chạy ngay khi bắt đầu và không dừng, kể cả khi bạn đóng trang.</li><li>Đổi câu trả lời thoải mái cho tới lúc nộp bài. Hết giờ thì bài tự nộp.</li><li>Đúng, sai và đáp án chỉ hiện sau khi nộp.</li></ul>
    <button class="pri wide" id="start">Bắt đầu làm bài</button></section>`}
  <section class="box stack" style="margin-top:0"><h2>Cấu trúc đề từ ${day(RULES.apDungTu)}</h2>${mixTable(h)}${mixNote(h)}<p><b>Thi trước ${day(RULES.apDungTu)}</b> thì theo cấu trúc cũ. Trang chưa có đề thử theo cấu trúc đó.</p>${oldTable([h])}</section></div>
  ${store.kq.length?`<section class="box"><h2>Các bài gần đây</h2>${pastList(store.kq)}</section>`:""}`;
  if($("start"))$("start").onclick=()=>{
    const de=makePaper(h);
    change(s=>{if(!s.bai)s.bai={id:Date.now(),hang:h.ma,phut:h.phut,dat:h.dat,de,tl:de.map(()=>0),o:0}});
    goTo("dang-thi");
  };
  if($("drop"))$("drop").onclick=()=>ask("Bỏ bài đang làm?","Bài này sẽ bị xóa, không chấm điểm và không lưu kết quả.","Giữ lại","Bỏ bài",()=>{change(s=>{if(s.bai&&s.bai.id===b.id)s.bai=null});route()});
}
const after=id=>store.kq.some(r=>r.id===id)?"ket-qua-"+id:"thi"; // nơi đến khi một bài đã nộp hoặc bị bỏ
// Nộp đúng bài mà trang đang giữ: thẻ khác có thể đã nộp bài này và mở một bài mới.
function finish(id){
  change(s=>{
    const b=s.bai;if(!b||b.id!==id)return;
    const used=(Date.now()-b.id)/1000,limit=b.phut*60;
    s.kq=[{id:b.id,hang:b.hang,phut:b.phut,dat:b.dat,de:b.de,tl:b.tl,giay:Math.max(0,Math.min(limit,Math.round(used))),het:used>=limit}].concat(s.kq.filter(r=>r.id!==b.id)).slice(0,KEEP);
    s.bai=null;
  });
  return after(id);
}
let warned=0;
function tick(){
  sync();
  const b=store.bai;if(!b||page==="dang-thi"&&b.id!==testId)return;
  const left=remain(b);
  if(!left){
    const was=page,to=finish(b.id);
    if(was==="dang-thi"){swap(to);$("live").textContent="Hết giờ. Bài đã được nộp."}
    else if(was===""||was==="thi"||was==="hang")route();
    return;
  }
  document.querySelectorAll("[data-clock]").forEach(e=>{e.textContent=mmss(left);e.classList.toggle("low",left<=60)});
  const mark=left<=60?1:left<=300?5:0;
  if(page==="dang-thi"&&mark&&mark!==warned&&b.phut>mark){$("live").textContent=`Còn ${mark} phút.`}
  warned=mark;
}
function viewTest(){
  const b=store.bai,n=b.de.length;
  if(!remain(b)){swap(finish(b.id));return}
  app.innerHTML=`<div class="testing"><div class="bar"><div><span class="clock" data-clock role="timer" aria-label="Thời gian còn lại">${mmss(remain(b))}</span><small class="num" id="cnt"></small></div><button class="pri" id="hand">Nộp bài</button></div>
  <div class="two" id="two"><div class="mainq"><article class="q" id="q"></article></div>
  <aside class="side" aria-label="Danh sách câu"><h2>Các câu trong đề</h2><p class="soft" style="margin-bottom:6px">Nền xanh, dấu ●: đã trả lời. Viền đứt: còn trống.</p><div class="grid" id="grid"></div></aside></div>
  ${dock(true,true,"Danh sách")}</div>`;
  let at=b.o;testId=b.id; // at: câu đang hiện ở thẻ này; thẻ khác có thể đang ở câu khác, nên b.o chỉ dùng để mở lại
  const mine=()=>store.bai&&store.bai.id===b.id;
  const lost=()=>swap(after(b.id));
  const paintGrid=()=>{const r=store.bai;
    $("cnt").textContent=`Đã trả lời ${r.tl.filter(Boolean).length}/${n}`;
    $("grid").innerHTML=r.tl.map((a,i)=>`<button data-i="${i}" class="${a?"did":"open"}"${i===at?' aria-current="true"':""} aria-label="Câu ${i+1}, ${a?"đã trả lời":"còn trống"}">${i+1}<small>${a?"●":"&nbsp;"}</small></button>`).join("");
    $("grid").querySelectorAll("button").forEach(x=>{x.onclick=()=>jump(+x.dataset.i)});
  };
  const paintOpts=()=>{const r=store.bai,q=Q[r.de[at]];$("opts").innerHTML=options(q,r.tl[at],"ask");$("opts").querySelectorAll("[data-n]").forEach(x=>{x.onclick=()=>pick(+x.dataset.n)})};
  const paint=()=>{const q=Q[store.bai.de[at]];
    $("q").innerHTML=`<h1 class="ask" tabindex="-1"><span class="no">Câu ${at+1}/${n}</span>${esc(q.hoi)}</h1>${picture(q)}<div id="opts"></div>`;
    $("prev").setAttribute("aria-disabled",at===0);$("next").setAttribute("aria-disabled",at===n-1);
    paintOpts();paintGrid();showHere();
  };
  const jump=i=>{
    if(i<0||i>=n)return;if(!remain(b)){tick();return}
    change(s=>{if(s.bai&&s.bai.id===b.id)s.bai.o=i});if(!mine()){lost();return}
    at=i;
    $("two").classList.remove("list");$("list").setAttribute("aria-expanded","false");$("list").textContent="Danh sách";
    paint();scrollTo(0,0);app.querySelector("h1").focus({preventScroll:true});
  };
  const pick=a=>{
    if(!mine()){lost();return}if(!remain(b)){tick();return}
    if(a>Q[b.de[at]].y.length)return;
    change(s=>{if(s.bai&&s.bai.id===b.id){s.bai.tl[at]=a;s.bai.o=at}});if(!mine()){lost();return}
    paintOpts();paintGrid();$("opts").querySelector(`[data-n="${a}"]`).focus({preventScroll:true});
  };
  const move=d=>jump(at+d);
  $("hand").onclick=()=>{
    if(!mine()){lost();return}
    const open=store.bai.tl.map((a,i)=>a?0:i+1).filter(Boolean);
    ask(open.length?`Còn ${open.length} câu chưa trả lời`:"Nộp bài?",open.length?`Câu ${open.slice(0,12).join(", ")}${open.length>12?" và các câu khác":""}. Câu bỏ trống không được tính là đúng.`:`Bạn đã trả lời đủ ${n} câu. Nộp rồi thì không sửa được nữa.`,"Làm tiếp","Nộp bài",()=>{if(mine())swap(finish(b.id));else lost()});
  };
  wireDock(move);keys={pick,move};refresh=()=>{paintOpts();paintGrid()};paint();tick();
}

// ===== KẾT QUẢ =====
function viewResult(r){
  const h=CLASS[r.hang],n=r.de.length,right=countRight(r),open=r.tl.filter(a=>!a).length,pass=passed(r);
  const kind=i=>!r.tl[i]?"open":isRight(r.de[i],r.tl[i])?"right":"wrong";
  const rows=BANK.chuDe.map(t=>{const idx=r.de.map((so,i)=>i).filter(i=>Q[r.de[i]].chuDe===t.so);return {t,all:idx.length,ok:idx.filter(i=>kind(i)==="right").length}}).filter(x=>x.all);
  const filters=[["all","Tất cả",n],["wrong","Câu sai",n-right-open],["open","Bỏ trống",open]];
  app.innerHTML=`<div class="duo" style="margin-top:0"><section class="box stack verdict${pass?" pass":""}">
    <h1 tabindex="-1">${pass?"✓ Đạt":"✗ Chưa đạt"}</h1><p class="score">${right}/${n} <small>câu đúng</small></p>
    <p>Hạng ${esc(r.hang)} cần từ ${r.dat} câu đúng. ${pass?(right===r.dat?"Bạn vừa đủ điểm đạt.":`Bạn hơn mức đạt ${right-r.dat} câu.`):`Bạn còn thiếu ${r.dat-right} câu.`}</p>
    <p class="num">Sai ${n-right-open} câu, bỏ trống ${open} câu. Thời gian làm bài: ${words(r.giay)} trên ${r.phut} phút.</p>
    ${r.het?'<p class="note">Hết giờ, bài đã được nộp tự động.</p>':""}
    <p class="soft num">Bắt đầu lúc ${when(r.id)}.</p>
    <div class="row"><a class="btn pri" href="#thi">Thi đề khác</a><a class="btn" href="#hoc">Về phần học</a></div></section>
  <section class="box" style="margin-top:0"><h2>Theo chủ đề</h2><table><thead><tr><th scope="col">Chủ đề</th><th scope="col">Đúng</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${x.t.so}. ${esc(x.t.ten)}</td><td>${x.ok}/${x.all}</td></tr>`).join("")}</tbody></table></section></div>
  <section style="margin-top:22px"><h2>Từng câu trong đề</h2><p class="soft" style="margin-top:4px">Bấm vào một câu để xem câu hỏi, ý bạn chọn và đáp án đúng.</p>
  <div class="filter" role="group" aria-label="Lọc câu">${filters.map(f=>`<button data-f="${f[0]}" aria-pressed="${f[0]==="all"}">${f[1]} (${f[2]})</button>`).join("")}</div><ol class="res" id="res"></ol></section>`;
  const names={right:["✓ Đúng","ok"],wrong:["✗ Sai","bad"],open:["– Bỏ trống",""]};
  const paint=f=>{
    const idx=r.de.map((so,i)=>i).filter(i=>f==="all"||kind(i)===f);
    $("res").innerHTML=idx.length?idx.map(i=>{const k=names[kind(i)];return `<li><button class="ln" data-i="${i}" aria-expanded="false"><b>${i+1}</b><span>${esc(Q[r.de[i]].hoi)}</span><span class="st tag ${k[1]}">${k[0]}</span></button></li>`}).join(""):`<li class="box">${f==="wrong"?"Không có câu sai.":"Không có câu bỏ trống."}</li>`;
    $("res").querySelectorAll(".ln").forEach(b=>{b.onclick=()=>{
      const li=b.parentNode,i=+b.dataset.i,q=Q[r.de[i]],a=r.tl[i],full=li.querySelector(".full");
      b.setAttribute("aria-expanded",!full);
      if(full){full.remove();return}
      li.insertAdjacentHTML("beforeend",`<div class="full"><p class="no">Câu ${q.so} trong bộ chính thức, chủ đề ${q.chuDe}</p>${a?"":'<p class="tag" style="margin-top:6px">Bạn bỏ trống câu này.</p>'}${picture(q)}${options(q,a,"show")}${why(q,a,true)}</div>`);
    }});
  };
  app.querySelectorAll("[data-f]").forEach(b=>{b.onclick=()=>{app.querySelectorAll("[data-f]").forEach(x=>x.setAttribute("aria-pressed",x===b));paint(b.dataset.f)}});
  paint("all");
}

// ===== NGUỒN =====
function viewSource(){
  const h=store.hang&&cls(),sp=RULES.dacBietA1;
  app.innerHTML=`<div class="mainq stack"><h1 tabindex="-1">Nguồn và thời điểm áp dụng</h1>
  <p class="note"><b>Văn bản chính thức quyết định.</b> Trang này chỉ để ôn tập, không phải trang chính thức của Cục Cảnh sát giao thông. Khi có khác biệt, hãy theo văn bản và thông báo của nơi tổ chức sát hạch.</p>
  <section class="box stack"><h2>Câu hỏi</h2><p>“${esc(BANK.ten)}”, ${esc(BANK.coQuan)}. ${BANK.cauHoi.length} câu, chép nguyên văn cùng đáp án và hình, kể cả lỗi đánh máy của bản gốc.</p><p><a href="${esc(BANK.trang)}" rel="noopener noreferrer">Trang của Cục Cảnh sát giao thông về bộ câu hỏi</a></p><p>Câu nào dùng cho hạng nào: ${esc(BANK.boTheoHang)}. Cách phân này viết cho cấu trúc cũ, chưa có xác nhận cho năm 2027.</p><p>Ngày của dữ liệu: ${day(BANK.ngayDuLieu)}.</p><p>${newBank()}</p><p>${esc(RULES.tuC1)}</p></section>
  <section class="box stack"><h2>Cấu trúc đề</h2><p>Bài thi thử theo ${esc(RULES.vanBan)}, áp dụng từ ${day(RULES.apDungTu)} (${esc(RULES.nguonApDung)}).</p>
  ${h?`<p>Hạng ${h.ma}: ${h.cau} câu, ${h.phut} phút, đạt từ ${h.dat} câu đúng. Nguồn: ${esc(h.nguon)}.</p>${mixNote(h)}`:""}
  ${sp?`<p>Trường hợp riêng: người dân tộc thiểu số không biết đọc, viết tiếng Việt thi hạng A1 có đề ${sp.cau} câu, ${sp.phut} phút, đạt từ ${sp.dat} câu đúng (${esc(sp.nguon)}). Trang chưa có đề thử cho trường hợp này.</p>`:""}</section>
  <section class="box stack"><h2>Thi trước ${day(RULES.apDungTu)}</h2><p>Đến hết ${day(RULES.cu.den)} vẫn dùng cấu trúc cũ theo ${esc(RULES.cu.vanBan)}. </p>
  ${oldTable(RULES.hang)}</section>
  <p><a class="btn" href="#">Về trang chính</a></p></div>`;
}

// ===== KHỞI ĐỘNG =====
if(!store)app.innerHTML='<p class="note">Không tải được dữ liệu câu hỏi. Hãy kiểm tra mạng rồi tải lại trang.</p>';
else{
  $("foot").innerHTML=`<p>Câu hỏi: bộ ${BANK.cauHoi.length} câu của Cục Cảnh sát giao thông, dữ liệu ngày ${day(BANK.ngayDuLieu)}. Cấu trúc đề: ${esc(RULES.vanBan)}, áp dụng từ ${day(RULES.apDungTu)}. Văn bản chính thức quyết định. Đây không phải trang chính thức của Cục Cảnh sát giao thông.</p><a href="#nguon">Nguồn và thời điểm áp dụng</a>`;
  addEventListener("hashchange",route);
  addEventListener("storage",sync);
  ["click","keydown"].forEach(k=>addEventListener(k,e=>{if(sync()){e.preventDefault();e.stopImmediatePropagation()}},true));
  addEventListener("pageshow",tick);document.addEventListener("visibilitychange",()=>{if(!document.hidden)tick()});
  route();tick();setInterval(tick,500); // route trước: bài hết giờ khi trang đóng thì mở thẳng kết quả
}
