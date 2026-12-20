"use strict";
/* SpriteTool Android (WebView) — penyusun sheet sprite offline.
   Data frame: {id,name,cat,canvas,w,h,offset:{x,y},events:[{type,value}],thumb,trim}
   offset format Cocos: x = w/2 - sumbu(dari kiri), y = kaki(dari atas) - h
   sehingga kaki 43px dari bawah pada frame apa pun => offset.y = -43.
   Garis ukur: axis = w/2 - offset.x ; feet(dari atas) = h + offset.y. */
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const r1=v=>Math.round(v*10)/10, r2=v=>Math.round(v*100)/100;
const fmtN=v=>{const n=r2(v);return Number.isInteger(n)?String(n):String(n)};
const esc=s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const natCmp=(a,b)=>a.localeCompare(b,undefined,{numeric:true,sensitivity:"base"});

const CATS=["Idle","Walk","Hurt","AirHurt","KnockDown","Float","Dead","nAttack",
  "Skill01","Skill02","Skill03","Skill04","Skill05","Lainnya"];
const ACTION_NAME={Skill01:"skill01",Skill02:"skill02",Skill03:"skill03",Skill04:"skill04",Skill05:"skill05"};
const DATE_FIELDS=["attackType","attackValue","attackRangeX","attackRangeY","coldDown","combatPoint"];
/* Fondasi XML export: XML Hashirama asli Rifky (dirapikan), isi frame
   dikosongkan, attackType Idle dikosongkan lalu diisi nama karakter
   sebelum export. Nilai date bawaan = fondasi ini persis. */
const DATE_DEFAULTS={
  Idle:{attackType:"",attackValue:"5000",attackRangeX:"63",attackRangeY:"78",coldDown:"224"},
  nAttack:{attackType:"nAttack",attackValue:"80",attackRangeX:"0",attackRangeY:"16",coldDown:"0"},
  Skill01:{attackType:"aAttack",attackValue:"240",attackRangeX:"32",attackRangeY:"32",coldDown:"15"},
  Skill02:{attackType:"summon",attackValue:"0",attackRangeX:"0",attackRangeY:"0",coldDown:"20"},
  Skill03:{attackType:"summon",attackValue:"0",attackRangeX:"0",attackRangeY:"0",coldDown:"25"},
  Skill04:{attackType:"fAttack",attackValue:"550",attackRangeX:"32",attackRangeY:"32",coldDown:"1"},
  Skill05:{attackType:"cAttack",attackValue:"700",attackRangeX:"48",attackRangeY:"32",coldDown:"1"},
};
/* Urutan + date action fondasi persis Hashirama_base.xml.
   cat = kategori SpriteTool yang frame-nya masuk ke action ini (null = tetap kosong). */
const BASE_ACTIONS=[
  {value:"Idle",cat:"Idle",date:{attackType:"",attackValue:"5000",attackRangeX:"63",attackRangeY:"78",coldDown:"224"}},
  {value:"Walk",cat:"Walk",date:null},
  {value:"Hurt",cat:"Hurt",date:null},
  {value:"AirHurt",cat:"AirHurt",date:null},
  {value:"KnockDown",cat:"KnockDown",date:null},
  {value:"Float",cat:"Float",date:null},
  {value:"Dead",cat:"Dead",date:null},
  {value:"nAttack",cat:"nAttack",date:{attackType:"nAttack",attackValue:"80",attackRangeX:"0",attackRangeY:"16",coldDown:"0"}},
  {value:"skill01",cat:"Skill01",date:{attackType:"aAttack",attackValue:"240",attackRangeX:"32",attackRangeY:"32",coldDown:"15"}},
  {value:"skill02",cat:"Skill02",date:{attackType:"summon",attackValue:"0",attackRangeX:"0",attackRangeY:"0",coldDown:"20"}},
  {value:"skill03",cat:"Skill03",date:{attackType:"summon",attackValue:"0",attackRangeX:"0",attackRangeY:"0",coldDown:"25"}},
  {value:"skill04",cat:"Skill04",date:{attackType:"fAttack",attackValue:"550",attackRangeX:"32",attackRangeY:"32",coldDown:"1"}},
  {value:"skill05",cat:"Skill05",date:{attackType:"cAttack",attackValue:"700",attackRangeX:"48",attackRangeY:"32",coldDown:"1"}},
  {value:"skill06",cat:null,date:null},
  {value:"skill07",cat:null,date:null},
  {value:"skill08",cat:null,date:null},
  {value:"skill09",cat:null,date:null},
  {value:"skill10",cat:null,date:{attackType:"aAttack",attackValue:"300",attackRangeX:"16",attackRangeY:"32",coldDown:"10"}},
  {value:"skill11",cat:null,date:{attackType:"Walk",attackValue:"0",attackRangeX:"0",attackRangeY:"0",coldDown:"0"}},
  {value:"skill12",cat:null,date:{attackType:"nAttack",attackValue:"0",attackRangeX:"0",attackRangeY:"0",coldDown:"0"}},
];
const EVENTS=["setAttackBox","setSound","setDSound","setDelay","fpsTarget","setMove","setCharge","setChargeB",
  "setJump","stopJump","setSkillEffect","setMon","setMonGo","setMonAttack","setClone","setBullet",
  "setTrap","setBuff","setCommand","setCinematic","setDetonation","setActionResume","setActionResume2",
  "resumeSkill","setTransform","setOugis","setFlipped","setShadow","setFont"];
const EVENT_DEFAULT={setAttackBox:"n_hit",setSound:"Audio/Effect/combo1.mp3",setDSound:"Audio/Effect/damage_l.mp3",
  setDelay:"10",fpsTarget:"15",setMove:"16",setCharge:"280",setChargeB:"128",setJump:"10",stopJump:"10",
  setSkillEffect:"smk",setMon:"10",setMonGo:"10",setMonAttack:"10",setClone:"10",setBullet:"10",
  setTrap:"10",setBuff:"17",setCommand:"setInvincible",setCinematic:"10",setDetonation:"10",
  setActionResume:"10",setActionResume2:"10",resumeSkill:"10",setTransform:"40",setOugis:"10",
  setFlipped:"10",setShadow:"10",setFont:"10"};
const COMMANDS=["addHP","setInvincible","reInvincible","setGainCKR","setInvisible","reInvisible",
  "setTransport","setTransport2","reTransport","setDead","findTarget","setRevive","setTrade",
  "addExtern","pauseJump","setCounter"];
const HITS=["n_hit","l_hit","c_hit","ac_hit","a_hit","s_hit","ab_hit","o_hit","o2_hit","ob_hit",
  "b_hit","f_hit","bf_hit","f2_hit","bl_hit","bc_hit","ct_hit","ts_hit","sl_hit"];

/* ---------- auto-lock fitur eksklusif NarutoSenki ReEngine ----------
   Audit vs source asli Classes/ + staging: dari 29 event, hanya tiga
   ini yang TIDAK ada di game asli dan hanya jalan di ReEngine:
   fpsTarget (Build116), setMonGo (Build52), setCinematic (Build42).
   26 event lain + 16 setCommand + 19 varian hit = asli game, bebas.
   Default terkunci; terbuka otomatis bila folder
   Internal Storage/NarutoSenkiReEngine terdeteksi (native bridge).
   Data project yang sudah punya event ini tidak dihapus, tapi saat
   terkunci tidak bisa ditambah/dipakai dan tidak ikut export XML. */
const REENGINE_EVENTS=["fpsTarget","setMonGo","setCinematic"];
const isReEvent=t=>REENGINE_EVENTS.includes(t);
const reLocked=()=>!state.reUnlocked;
const RE_LOCK_MSG="Fitur eksklusif NarutoSenki ReEngine — terkunci. "+
  "Terbuka otomatis bila folder NarutoSenkiReEngine terdeteksi di Internal Storage.";
function detectReEngine(){
  let status=null;
  // Override uji hanya di localhost dev mode, bukan di aplikasi.
  if(/^(127\.0\.0\.1|localhost)$/.test(location.hostname)){
    const q=new URLSearchParams(location.search).get("reengine");
    if(q==="1")status="unlocked";else if(q==="0")status="locked-nofolder";
  }
  if(!status){
    try{
      const nb=window.SpriteToolNative||window.NativeBridge;
      if(nb&&nb.reEngineStatus)status=String(nb.reEngineStatus());
    }catch(_){}
  }
  if(!status)status="locked-noperm";
  const changed=status!==state.reStatus;
  state.reStatus=status;
  state.reUnlocked=status==="unlocked";
  applyReLockUI();
  return changed;
}
function applyReLockUI(){
  const banner=document.getElementById("reLockBanner");
  if(banner){
    if(state.reUnlocked){
      banner.className="re-lock-banner unlocked";
      banner.innerHTML="🔓 <b>Fitur ReEngine terbuka</b> — folder "+
        "NarutoSenkiReEngine terdeteksi. fpsTarget, setMonGo, dan "+
        "setCinematic bisa dipakai.";
    }else{
      banner.className="re-lock-banner";
      banner.innerHTML="🔒 <b>Fitur ReEngine terkunci</b> — fpsTarget, "+
        "setMonGo, dan setCinematic hanya ada di NarutoSenki ReEngine. "+
        (state.reStatus==="locked-nofolder"
          ?"Folder NarutoSenkiReEngine tidak ditemukan di Internal Storage."
          :"Izinkan akses semua file supaya folder NarutoSenkiReEngine bisa dideteksi.")+
        ' <button class="chip-btn" id="btnReDetect">Deteksi / izinkan</button>';
      const b=document.getElementById("btnReDetect");
      if(b)b.onclick=()=>{
        try{
          const nb=window.SpriteToolNative||window.NativeBridge;
          if(nb&&nb.requestReEngineAccess)nb.requestReEngineAccess();
        }catch(_){}
        setTimeout(detectReEngine,600);
      };
    }
  }
  const dis=reLocked();
  for(const id of["fpsTargetInput","btnFpsSet"]){
    const el=document.getElementById(id);if(el)el.disabled=dis;
  }
  const title=document.getElementById("fpsTargetTitle");
  if(title)title.textContent=dis?"🔒 fpsTarget action aktif (ReEngine)":"fpsTarget action aktif";
  if(typeof renderChips==="function"&&document.getElementById("chipEvents"))
    renderChips();
  const xt=document.getElementById("xmlText");
  if(xt&&typeof genXml==="function")xt.value=genXml();
  if(typeof renderXmlHead==="function"&&document.getElementById("xmlFrameInfo"))
    renderXmlHead();
  if(typeof syncAnimFpsUI==="function")syncAnimFpsUI();
  if(typeof drawAnim==="function")drawAnim();
}
function lockedReEventCount(){
  if(!reLocked())return 0;
  let n=Object.keys(state.fpsTargets||{}).length;
  for(const f of state.frames)for(const e of f.events||[])
    if(isReEvent(e.type)&&e.type!=="fpsTarget")n++;
  return n;
}
window.__stReEngineCheck=()=>detectReEngine();
document.addEventListener("visibilitychange",()=>{
  if(!document.hidden)detectReEngine();
});
window.addEventListener("focus",()=>detectReEngine());
/* Info command/event/hit asli dari sprite-studio/help-data.json (meaning/format/example). */
const HELP={"attackType": {"m": "Jenis serangan action ini. Di Idle isinya nama karakter (diabaikan, cuma penanda). Di nAttack/skill menentukan cabang logika: nAttack/aAttack/cAttack/oAttack/fAttack = serangan (aAttack: hitbox selalu ke depan tanpa peduli arah hadap musuh; nAttack: cek rect setengah badan), Summon/Bullet/Command = pemanggilan/perintah, *Buff (cBuff/tBuff/sBuff/hBuff/hsBuff/dcBuff/stBuff/rsBuff/GroupHeal/GroupBuff) = tipe buff yang dibaca setBuff, Transform/KnockDown/Idle/Walk = penanda action khusus (skill06-12/SPC).", "f": "teks enum bebas", "e": "Akamaru"}, "attackValue": {"m": "Di Idle: HP maksimum karakter. Di nAttack/skill: damage dasar tiap setAttackBox yang kena (dikurangi gardValue musuh, ditambah critical acak 0-50, lalu pengurangan % armor bila ada). 0 = action tanpa damage langsung (summon/buff).", "f": "angka bulat", "e": "8000"}, "attackRangeX": {"m": "Jangkauan horizontal hit: musuh kena bila |dx| <= attackRangeX + lebarBadanPenyerang/2 + lebarBadanMusuh/2. Di Idle tidak dipakai runtime (biasanya lebar badan, mis. 63). 0 umum untuk summon/buff/ougis area (hit tetap bisa kena lewat rect badan untuk n_hit).", "f": "angka bulat", "e": "66"}, "attackRangeY": {"m": "Dua arti: (1) toleransi vertikal hit |dy| <= attackRangeY (umum 48 serangan, 11/15/32 summon/bullet). (2) Di Idle: tinggi badan (_height, posisi HP bar & spawn bullet; wajar 50-100). (3) Untuk skill buff: DURASI buff dalam detik (setBuff duration=_attackRangeY; mis. cBuff 9-15 detik) — ini yang paling sering bikin bingung.", "f": "angka bulat", "e": "70"}, "coldDown": {"m": "Di Idle: kecepatan jalan (_walkSpeed, umum 224; 320 saat buff/transform). Di skill01-03: cooldown detik sebelum skill bisa dipakai lagi (umum 10/15/25). Di skill04/05 (ougis) & nAttack: umumnya 0/1, tidak dipakai sebagai cooldown (ougis digerbang chakra 15000/25000). Nilai besar (112-10000) di monster/SPC = penanda/kecepatan unit khusus.", "f": "angka bulat", "e": "224"}, "combatPoint": {"m": "Bobot kekuatan skill untuk AI: ditotal dari skill yang sedang siap (skill1-3) + ougis per kelipatan chakra, jadi friend/enemyCombatPoint untuk keputusan AI (SmartAI/CustomAI, ambang selisih ~3000). Tidak memengaruhi damage/cooldown pemain sama sekali. Hanya ada di sebagian skill01-05 (field ke-6 <date>); tanpa field ini nilainya 0.", "f": "angka bulat", "e": "1520"}, "setAttackBox": {"m": "Titik pukul: pada posisi ini di urutan frame, game mengecek musuh dalam attackRangeX/Y dan memberi damage attackValue + reaksi sesuai nilai *_hit. Satu action boleh punya banyak setAttackBox (combo/multi-hit); tiap kemunculan cek hit baru. Nilai menentukan reaksi musuh: n_hit normal, l_hit knockback 32, c_hit/bc_hit knock kecil (1, musuh tetap di tempat, cocok multi-hit), ac_hit airHurt bila musuh melayang, f_hit/bf_hit lempar ke atas 64, f2_hit 128, b_hit angkat 16, o_hit knockback 48+hardHurt, o2_hit/ob_hit hardHurt berat (ob + deheal), s_hit/ab_hit seret musuh ke penyerang (absorb), ts_hit teleport musuh ke depan master, sl_hit slow (walkSpeed 224->112, 3 dtk), ct_hit tangkap (catch), a_hit/bl_hit tanpa reaksi khusus (damage saja).", "f": "teks enum *_hit", "e": "l_hit"}, "setSound": {"m": "Putar suara sekali saat event tercapai di urutan frame (voice jurus, whoosh combo, poof, ougis.mp3). Selalu bunyi (selama suara aktif & unit cukup dekat layar), tidak peduli kena musuh atau tidak.", "f": "path teks", "e": "Asset/Audio/Han/Han_hurt.mp3"}, "setDSound": {"m": "Suara damage: hanya bunyi bila serangan ini benar-benar mengenai musuh (_isHitOne). Ditaruh berpasangan sesudah setAttackBox; kalau meleset, tidak bunyi. Isinya hampir selalu damage_*.mp3/blade_damage*.mp3.", "f": "path teks", "e": "Asset/Audio/Effect/blade_damage2.mp3"}, "fpsTarget": {"m": "Mengatur fps putar sprite action ini saja. Tanpa fpsTarget, action berjalan 10 fps bawaan game. Isi 15 untuk gerakan smooth 15 fps. Opsional per action: hanya action yang diset yang ditulis ke XML (sekali, di awal <frame> action itu, bukan per frame); action lain tetap tanpa fpsTarget dan tetap 10 fps. Hapus fpsTarget untuk kembali ke bawaan 10 fps. Nilai tidak valid (bukan angka, 0, negatif, atau di atas 120) ditolak/diabaikan dengan aman.", "f": "angka fps 1-120", "e": "15"}, "setDelay": {"m": "Jeda waktu di urutan frame: nilai/100 detik (10 = 0,1 dtk = 1 frame @10fps; 60 = 0,6 dtk). Nilai NEGATIF memotong durasi langkah berwaktu sebelumnya (frame/delay), meniru CCDelayTime negatif original — untuk mempercepat animasi tanpa menghapus frame. Di staging semua positif (2-500); negatif dipakai di XML hasil edit/custom.", "f": "angka (boleh negatif)", "e": "10"}, "setCommand": {"m": "Perintah status sesaat, nilainya nama perintah: setInvincible/reInvincible = kebal on/off (_isWudi, pasangan wajib), setTransport = teleport ke markPoint/startPoint (atau naik 64px untuk Sakura), setTransport2 = teleport ke HiraishinMark, reTransport = kembali ke tanah (_originY), findTarget = kunci musuh & set markPoint di depannya (pasangan sebelum setTransport), addHP = HP penuh, setGainCKR = +1500 chakra, setInvisible/reInvisible = hilang/muncul, setDead = mati (Deidara: ledakan bunuh diri tertunda 4 dtk), setRevive = hidupkan rekan mati, setTrade = ambil heart musuh mati jadi +maxHP/+damage/coin, addExtern = efek ekor Tenten, pauseJump = bekukan lompatan, setCounter = counter 2000 damage bila ada monster dekat (selain itu kena diri sendiri) lalu setActionResume.", "f": "teks enum perintah", "e": "setInvincible"}, "setMove": {"m": "Geser badan searah hadap sejauh nilai px dalam 0,1 dtk. Di Hurt artinya knockback menjauhi penyerang (arah dibalik; besarnya diganti _knockLength dari *_hit bila ada). Berhenti di tepi map (x 32..mapW-32).", "f": "angka bulat", "e": "32"}, "setShadow": {"m": "Afterimage: salinan frame SEBELUMNYA ditinggal di posisi sekarang, diwarnai hijau (Konoha)/merah (Akatsuki), opacity 180, hilang setelah ~0,2 dtk. Efek gerak cepat/ougis; ditaruh berulang tiap frame. Nilai selalu 10 dan TIDAK dibaca runtime.", "f": "angka, diabaikan", "e": "10"}, "setMon": {"m": "Summon monster/effect-unit bernama nilai ini: memuat asset/Hero/Monster/<nilai>.xml, spawn 32px di depan (posisi/anchor/perilaku khusus per nama dikodekan di setMon: mis. FakeDeidara/Stream langsung nAttack di tempat, SandHand dkk 48px di depan, InkDragon jalan lurus, Susano diam mengikuti, CircleMark di bawah kaki). Sesudah spawn: unit Bullet-role langsung attack, selain itu AI (doAI) kecuali nama-nama khusus yang langsung nAttack. 72 nama beda di staging.", "f": "teks nama unit", "e": "SasukeSusano"}, "setMonGo": {"m": "Seperti setMon, tapi monster langsung menyerang (nAttack) tanpa AI mencari musuh dulu. Untuk summon custom yang mau langsung mukul. TIDAK muncul di staging (0x) — fitur ReEngine untuk karakter custom; contoh nilai sah sama seperti setMon.", "f": "teks nama unit", "e": "Dogs"}, "setDetonation": {"m": "Hapus unit ini sekarang (dealloc): akhir hidup bullet/monster sekali pakai sesudah meledak/mengenai. Di staging 72x, selalu 0, hampir semua di XML Bullet/Monster. Nilai tidak dibaca.", "f": "angka, diabaikan", "e": "0"}, "setChargeB": {"m": "Dash maju sejauh nilai (diskala Defines.W/1280) selama 0,1 dtk — 0,4 dtk bila sedang ougis. Tanpa rem tabrakan: menembus musuh. Pasangan umum setAttackBox untuk serangan menerjang. Bukan 'charge chakra' (label app.js salah).", "f": "angka bulat", "e": "96"}, "setBuff": {"m": "Aktifkan buff; arti nilai tergantung attackType <date> action ini: cBuff/tBuff = KODE ganti gaya bertarung (17 = bentuk SPC1, 18 = bentuk SPC2/ougis-buff; changeAction menukar idle/walk/nattack ke skill06-12, durasi = attackRangeY detik lalu resumeAction), sBuff/rsBuff/hsBuff/dcBuff = +nilai damage skill1-3 selama attackRangeY detik, hBuff/GroupHeal/GroupBuff = heal nilai/detik, stBuff = menghilang (stealth) selama attackRangeY detik (nilai 3/5 cuma penanda). Jadi 17/18 bukan besar buff.", "f": "angka bulat", "e": "18"}, "setSkillEffect": {"m": "Mainkan efek visual bernama nilai ini di badan caster: smk (asap summon), Hiraishin/Hiraishin2, Bagua, sharingan/sharingan2/3/4, Kujiyose, DarkFlame. Definisi frame/posisi efek ada di Effect.lua; nama tak dikenal = tidak muncul. Untuk non-Player hanya tampil bila dekat pemain.", "f": "teks nama efek", "e": "smk"}, "setOugis": {"m": "Masuk mode ougis: layar gelap (black layer), unit lain berhenti, kamera fokus ke caster selama sisa action. Ditaruh di awal skill04/05. Nilai selalu 10, tidak dibaca.", "f": "angka, diabaikan", "e": "10"}, "setJump": {"m": "Lompat parabola 0,8 dtk, tinggi 64, geser horizontal 64px: 'true' = ke depan, 'false' = ke belakang (maksud original; staging 25 true, 1 false di Shikamaru skill04). Tidak jalan bila sedang Float/AirHurt/Hurt/Dead.", "f": "teks boolean", "e": "true"}, "stopJump": {"m": "Bekukan unit di udara di tengah lompatan selama nilai/100 detik (40-180 = 0,4-1,8 dtk), lalu lanjut. Untuk jurus melayang sesudah setJump.", "f": "angka bulat", "e": "60"}, "setCharge": {"m": "Dash maju seperti setChargeB (0,1 dtk) TAPI berhenti begitu musuh masuk attackRangeX/Y (getCollider -> stopMove tiap tick) atau kena tepi map. Untuk serangan yang harus berhenti di depan musuh (Rasengan Naruto 280).", "f": "angka bulat", "e": "280"}, "setClone": {"m": "Summon clone/support KHUSUS karakter bawaan tertentu; siapa yang muncul ditentukan nama caster, bukan nilai: Naruto/SageNaruto/RikudoNaruto->dirinya (9=Kurama untuk Rikudo), Kiba->Akamaru, Kakuzu->topeng berikutnya, Kankuro->0 Karasu/1 Sanshouuo/2 Saso, Chiyo->Parents, DevaPath->0 AnimalPath/else AsuraPath, Tsunade->Slug, Kakashi->DogWall, Deidara->Centipede, Nagato->DevaPath. Untuk Naruto/SageNaruto/RikudoNaruto/Kakashi/Tsunade/Deidara nilai = umur clone dalam detik lalu clone mati (removeClone); untuk Kankuro/Chiyo/Kiba/Kakuzu/Nagato/DevaPath nilai murni kode pilihan dan clone permanen. Orochimaru skill04 setClone 5 ada di staging tapi tidak ada cabangnya di runtime, jadi tidak terjadi apa-apa. Karakter custom: tidak terjadi apa-apa — pakai setMon/setMonGo.", "f": "angka bulat", "e": "10"}, "setBullet": {"m": "Tembakkan projectile bernama nilai ini: memuat asset/Hero/Bullet/<nilai>.xml. Perilaku per nama dikodekan: PaperSrk/PaperSpear lurus 192px/2dtk, FlyKnife/TentenSRK ease-in, HugeSRK menyebar jadi 3, HiraishinKunai/Shintenshin tercatat di monsterArray (untuk teleport/swap). Nama custom tak dikenal: spawn generik 32px di depan setinggi badan/2, nAttack, jalan lurus 192/2dtk — jadi bullet custom tetap jalan.", "f": "teks nama unit", "e": "HugeSRK"}, "setMonAttack": {"m": "Perintah monster bawaan caster untuk menyerang sekarang: nilai 1/2 = skill1/skill2 monster. Hanya berefek untuk pasangan tertentu: Kiba->Akamaru skill1, Kankuro->Karasu skill2, Chiyo->Parents skill1/2, Itachi/ImmortalSasuke->Susano nAttack (nilai diabaikan). Selain itu diam saja.", "f": "angka bulat", "e": "1"}, "setActionResume": {"m": "Akhiri bentuk buff/transform gaya SPC: kembalikan idle/walk/nattack/hurt/skill1/skill2 ke versi normal, lepas kunci skill, skillChangeBuffValue=0 (_revertTransform). Ditaruh di akhir action SPC (skill10-12) supaya sesudah jurus bentuk buff selesai. Nilai selalu 20, tidak dibaca.", "f": "angka, diabaikan", "e": "20"}, "setActionResume2": {"m": "Versi sempit setActionResume khusus Minato: hanya kembalikan slot skill2 ke normal (sesudah changeAction2). Karakter lain: tidak terjadi apa-apa. Satu-satunya contoh Minato skill11=20.", "f": "angka, diabaikan", "e": "20"}, "resumeSkill": {"m": "Sisa XML original yang TIDAK dikenal runtime ReEngine: tidak ada di EVENT_HANDLERS maupun CharacterCheck.EVENTS, jadi diabaikan diam-diam (CharacterCheck menandainya event tidak dikenal). Satu-satunya contoh Karasu Dead=1. Kemungkinan maksud original: lanjutkan skill sesudah mati/resume — belum diimplementasikan.", "f": "angka, DIABAIKAN total", "e": "1"}, "setTrap": {"m": "Pasang trap area, hanya 3 nilai dikenal: Amaterasu (api hitam 5-6 titik di sekitar target/caster, 2,5-4 dtk, membuka musuh invisible), Kusuri (3 botol racun segitiga di sekitar caster), KageBom (bom di kaki semua musuh terlihat dalam setengah layar). Nilai lain: tidak terjadi apa-apa.", "f": "teks enum", "e": "Amaterasu"}, "setTransform": {"m": "Transform permanen ke bentuk berikutnya, rantai tetap: Naruto->SageNaruto->RikudoNaruto, Jiraiya->SageJiraiya, Sasuke->ImmortalSasuke, Lee<->RockLee. HP/maxHP/nattackValue dipertahankan, buff dibersihkan. Karakter lain: tidak terjadi apa-apa. Nilai selalu 40, tidak dibaca.", "f": "angka, diabaikan", "e": "40"}, "setCinematic": {"m": "Zoom kamera sinematik ougis: nilai 75 = skala 0,75 (juga menerima 0,75 langsung), di-clamp 0,40-0,95, transisi 0,3 dtk fokus ke caster. Opt-in per action, biasanya skill05. TIDAK muncul di staging (0x) — fitur ReEngine; contoh 75 dari tips AssetMigrate.", "f": "angka", "e": "75"}, "invincible": {"m": "Tidak ada event/date bernama 'invincible' di XML maupun runtime. Kebal ditulis sebagai setCommand>setInvincible ... setCommand>reInvincible (62 pasang di staging), flag internal _isWudi. Entri ini penunjuk silang saja.", "f": "bukan tipe event", "e": "setInvincible"}, "setFlipped": {"m": "Balik arah hadap sprite (setCharFlip). Dikenal runtime & CharacterCheck tapi 0x di staging.", "f": "angka, diabaikan", "e": "10"}, "setFont": {"m": "Penanda font teks original; runtime hanya mem-flush frame dan membuang event ini (no-op). 0x di staging.", "f": "teks, diabaikan", "e": ""}, "addHP": {"m": "Tambah HP caster. (nilai setCommand)", "f": "select", "e": "addHP"}, "setInvincible": {"m": "Caster jadi kebal (invincible) sampai reInvincible. (nilai setCommand)", "f": "select", "e": "setInvincible"}, "reInvincible": {"m": "Matikan kebal dari setInvincible. (nilai setCommand)", "f": "select", "e": "reInvincible"}, "setGainCKR": {"m": "Tambah chakra caster. (nilai setCommand)", "f": "select", "e": "setGainCKR"}, "setInvisible": {"m": "Caster jadi tidak terlihat. (nilai setCommand)", "f": "select", "e": "setInvisible"}, "reInvisible": {"m": "Munculkan lagi caster. (nilai setCommand)", "f": "select", "e": "reInvisible"}, "setTransport": {"m": "Teleport caster ke titik target/awal. (nilai setCommand)", "f": "select", "e": "setTransport"}, "setTransport2": {"m": "Varian teleport caster. (nilai setCommand)", "f": "select", "e": "setTransport2"}, "reTransport": {"m": "Kembalikan caster dari teleport. (nilai setCommand)", "f": "select", "e": "reTransport"}, "setDead": {"m": "Caster langsung mati. (nilai setCommand)", "f": "select", "e": "setDead"}, "findTarget": {"m": "Caster mencari dan mengunci target musuh. (nilai setCommand)", "f": "select", "e": "findTarget"}, "setRevive": {"m": "Hidupkan lagi caster. (nilai setCommand)", "f": "select", "e": "setRevive"}, "setTrade": {"m": "Tukar posisi caster dengan target. (nilai setCommand)", "f": "select", "e": "setTrade"}, "addExtern": {"m": "Tambah unit eksternal/bantuan. (nilai setCommand)", "f": "select", "e": "addExtern"}, "pauseJump": {"m": "Jeda lompatan caster. (nilai setCommand)", "f": "select", "e": "pauseJump"}, "setCounter": {"m": "Mode counter: balas serangan musuh. (nilai setCommand)", "f": "select", "e": "setCounter"}, "n_hit": {"m": "Hit normal serangan biasa. Ke tower pakai cek jarak attackRangeX/Y. Efek merah.", "f": "nilai setAttackBox", "e": "n_hit"}, "l_hit": {"m": "Hit knockback 32, musuh hurt mundur.", "f": "nilai setAttackBox", "e": "l_hit"}, "c_hit": {"m": "Hit biasa knockback kecil 1, musuh hurt di tempat. Paling sering dipakai skill.", "f": "nilai setAttackBox", "e": "c_hit"}, "ac_hit": {"m": "Hit anti-air: musuh yang lagi Float/AirHurt kena AirHurt, yang di tanah hurt biasa.", "f": "nilai setAttackBox", "e": "ac_hit"}, "a_hit": {"m": "Hit efek bottom_damage di bawah musuh.", "f": "nilai setAttackBox", "e": "a_hit"}, "s_hit": {"m": "Hit sedot/absorb: musuh ditarik ke posisi penyerang.", "f": "nilai setAttackBox", "e": "s_hit"}, "ab_hit": {"m": "Hit absorb kuat: musuh ditarik ke posisi penyerang (varian absorb).", "f": "nilai setAttackBox", "e": "ab_hit"}, "o_hit": {"m": "Hit ougis keras: knockback 48 + hardHurt 500ms.", "f": "nilai setAttackBox", "e": "o_hit"}, "o2_hit": {"m": "Hit ougis lebih keras: hardHurt 1000ms.", "f": "nilai setAttackBox", "e": "o2_hit"}, "ob_hit": {"m": "Hit ougis + deheal: hardHurt 2000ms, musuh kena racun/deheal dan buff-nya dimatikan 5 detik.", "f": "nilai setAttackBox", "e": "ob_hit"}, "b_hit": {"m": "Hit float kecil: musuh terangkat 16.", "f": "nilai setAttackBox", "e": "b_hit"}, "f_hit": {"m": "Hit float: musuh melayang naik 64.", "f": "nilai setAttackBox", "e": "f_hit"}, "bf_hit": {"m": "Sama f_hit (float 64), efek biru.", "f": "nilai setAttackBox", "e": "bf_hit"}, "f2_hit": {"m": "Hit float besar: musuh melayang naik 128.", "f": "nilai setAttackBox", "e": "f2_hit"}, "bl_hit": {"m": "Hit efek biru berputar di tengah badan musuh.", "f": "nilai setAttackBox", "e": "bl_hit"}, "bc_hit": {"m": "Sama c_hit (hurt knockback 1), efek biru.", "f": "nilai setAttackBox", "e": "bc_hit"}, "ct_hit": {"m": "Hit tangkap/catch: musuh ditangkap penyerang.", "f": "nilai setAttackBox", "e": "ct_hit"}, "ts_hit": {"m": "Hit tangkap posisi: musuh dipindah ke depan penyerang (48px).", "f": "nilai setAttackBox", "e": "ts_hit"}, "sl_hit": {"m": "Hit slow: kecepatan jalan musuh jadi setengah (224 ke 112) selama 3 detik.", "f": "nilai setAttackBox", "e": "sl_hit"}};


/* ---------- tema (poin 8) ----------
   Native meng-inject var Monet inline ke :root + colorScheme + event
   'spritetool-theme' {dark}. Pilihan manual tersimpan di localStorage;
   bila memaksa tema berlawanan dari native, var inline disimpan lalu
   dilepas supaya palet html[data-theme=...] di CSS yang berlaku. */
const NATIVE_VARS=["--accent","--on-accent","--accent-container","--on-accent-container",
  "--accent2","--on-accent2","--accent2-container","--on-accent2-container","--surface",
  "--surface-2","--on-surface","--bg","--muted","--line","--on-hero","--dark"];
let nativeVars=null,nativeDark=null,effectiveDark=false;
function captureNativeVars(){
  const r=document.documentElement,vars={};
  for(const v of NATIVE_VARS){const val=r.style.getPropertyValue(v);if(val)vars[v]=val}
  if(Object.keys(vars).length)nativeVars=vars;
  if(vars["--dark"]!=null)nativeDark=vars["--dark"].trim()==="1";
}
function themeMode(){
  try{return localStorage.getItem("spritetool-theme-mode")||"system"}catch(_){return"system"}
}
function applyTheme(){
  const mode=themeMode();
  const systemDark=nativeDark!=null?nativeDark:matchMedia("(prefers-color-scheme: dark)").matches;
  effectiveDark=mode==="dark"||(mode==="system"&&systemDark);
  const r=document.documentElement;
  if(nativeVars){
    if(effectiveDark===(nativeDark??effectiveDark)){
      for(const[v,val]of Object.entries(nativeVars))r.style.setProperty(v,val);
    }else{
      for(const v of NATIVE_VARS)r.style.removeProperty(v);
    }
  }
  r.dataset.theme=effectiveDark?"dark":"light";
  r.style.colorScheme=effectiveDark?"dark":"light";
  document.querySelectorAll("#themeSeg [data-theme-mode]").forEach(b=>
    b.classList.toggle("active",b.dataset.themeMode===mode));
  if(typeof drawEditor==="function"){drawEditor();drawAnim();drawPackPreview()}
}
function setThemeMode(mode){
  try{localStorage.setItem("spritetool-theme-mode",mode)}catch(_){}
  applyTheme();
}
window.addEventListener("spritetool-theme",e=>{
  captureNativeVars();
  if(e.detail&&typeof e.detail.dark==="boolean")nativeDark=e.detail.dark;
  applyTheme();
});

let uidSeq=1;
const state={
  name:"",
  frames:[],                       // semua frame, urut kategori lalu nama
  actions:{},                      // cat -> date fields
  fpsTargets:{},                   // action value -> fps (hanya yang diset; tanpa = bawaan 10)
  curCat:"Idle", curFrameId:null,
  openCats:new Set(),
  checked:new Set(),               // frame id tercentang untuk auto-apply
  localhost:false,
  reUnlocked:false,   // fitur eksklusif ReEngine: default terkunci
  reStatus:"locked-noperm",
  shadowOffset:false,   // toggle Sheet sebelumnya (dulu Shadow Offset; key project dipertahankan)
};
for(const c of CATS)state.actions[c]={...(DATE_DEFAULTS[c]||{})};

const framesOf=cat=>state.frames.filter(f=>f.cat===cat);
const catsPresent=()=>CATS.filter(c=>framesOf(c).length);
const curFrame=()=>state.frames.find(f=>f.id===state.curFrameId)||framesOf(state.curCat)[0]||state.frames[0]||null;
/* fpsTarget: opsional per action. Tanpa fpsTarget = 10 fps bawaan game
   dan export TIDAK menuliskan event-nya. Hanya action yang diset yang
   punya <eventName type="fpsTarget">n</eventName> di awal <frame>-nya. */
const FPS_DEFAULT=10,FPS_MIN=1,FPS_MAX=120;
function parseFpsTarget(v){
  if(typeof v==="number"){if(!Number.isFinite(v))return null}
  else if(!/^\d+(?:\.\d+)?$/.test(String(v??"").trim()))return null;
  const n=Math.round(Number(v)*100)/100;
  return n>=FPS_MIN&&n<=FPS_MAX?n:null;
}
const actionKeyForCat=cat=>ACTION_NAME[cat]||cat;
function fpsTargetOfAction(value,cat){
  const v=parseFpsTarget(state.fpsTargets[value]);
  if(v!=null)return v;
  if(cat)for(const f of framesOf(cat))for(const e of f.events||[])
    if(e.type==="fpsTarget"){const n=parseFpsTarget(e.value);if(n!=null)return n}
  return null;
}
const fpsTargetOfCat=cat=>fpsTargetOfAction(actionKeyForCat(cat),cat);
const baseFpsOfCat=cat=>reLocked()?FPS_DEFAULT:(fpsTargetOfCat(cat)??FPS_DEFAULT);
function setFpsTargetForAction(value,cat,val){
  const n=val==null?null:parseFpsTarget(val);
  if(val!=null&&n==null)return false;
  if(n==null)delete state.fpsTargets[value];else state.fpsTargets[value]=n;
  if(cat)for(const f of framesOf(cat))
    f.events=(f.events||[]).filter(e=>e.type!=="fpsTarget");
  return true;
}
const setFpsTargetForCat=(cat,val)=>setFpsTargetForAction(actionKeyForCat(cat),cat,val);
const axisOf=f=>r1(f.w/2-f.offset.x);
const feetOf=f=>r1(f.h+f.offset.y);              // dari atas
const feetFromBottom=f=>r1(f.h-feetOf(f));
function setOffsetFromMeasure(f,axis,feetTop){
  f.offset={x:r1(f.w/2-axis),y:r1(feetTop-f.h)};
}
function sortFrames(){
  state.frames.sort((a,b)=>CATS.indexOf(a.cat)-CATS.indexOf(b.cat)||natCmp(a.name,b.name));
}
let toastTimer=null;
function toast(msg,ms=3200){
  const t=$("toast");t.textContent=msg;t.classList.add("show");
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("show"),ms);
}

/* ---------- undo/redo (poin 5) ----------
   Snapshot metadata saja: canvas/thumb/trim dirujuk bersama (pixel tidak
   dicopy), offset/events dicopy dangkal. Cap 50 langkah. */
const undoStack=[],redoStack=[],UNDO_CAP=50;
let undoSession=null;
function snapshot(label){
  return{label,name:state.name,curCat:state.curCat,curFrameId:state.curFrameId,
    frames:state.frames.map(f=>({id:f.id,name:f.name,cat:f.cat,canvas:f.canvas,w:f.w,h:f.h,
      offset:{...f.offset},events:f.events.map(e=>({...e})),thumb:f.thumb,trim:f.trim,
      _pngBytes:f._pngBytes})),
    actions:JSON.parse(JSON.stringify(state.actions)),
    fpsTargets:{...state.fpsTargets},
    checked:[...state.checked],openCats:[...state.openCats],pack:packSettings(),
    shadowOffset:state.shadowOffset};
}
function commitUndo(snap){
  undoStack.push(snap);
  if(undoStack.length>UNDO_CAP)undoStack.shift();
  redoStack.length=0;syncUndoBar();
}
function pushUndo(label){commitUndo(snapshot(label))}
function pushUndoOnce(key,label){
  if(undoSession===key)return;
  undoSession=key;pushUndo(label);
}
function endUndoSession(){undoSession=null}
function syncUndoBar(){
  const u=$("btnUndo"),r=$("btnRedo");if(!u||!r)return;
  u.disabled=!undoStack.length;r.disabled=!redoStack.length;
  u.title=undoStack.length?"Undo: "+undoStack[undoStack.length-1].label:"";
  r.title=redoStack.length?"Redo: "+redoStack[redoStack.length-1].label:"";
}
function restoreSnap(s){
  state.name=s.name;
  state.frames=s.frames.map(f=>({...f,offset:{...f.offset},events:f.events.map(e=>({...e}))}));
  state.actions=JSON.parse(JSON.stringify(s.actions));
  state.fpsTargets={...(s.fpsTargets||{})};
  state.curCat=s.curCat;state.curFrameId=s.curFrameId;
  state.checked=new Set(s.checked);state.openCats=new Set(s.openCats);
  state.shadowOffset=!!s.shadowOffset;
  applyPackSettings(s.pack);
  packResult=null;edFitPending=true;endUndoSession();
  renderAll();$("xmlText").value=genXml();computePack(false);
  if(state.frames.length)markDirty();
  else{ // kembali ke kosong: autosave ikut kosong
    clearTimeout(autosaveTimer);
    idbDel("autosave").catch(()=>{});
    setAutosaveStatus("Auto-save aktif — belum ada project.");
  }
}
function doUndo(){
  if(!undoStack.length)return;
  const s=undoStack.pop();
  redoStack.push(snapshot(s.label));
  restoreSnap(s);syncUndoBar();
  toast("Dibatalkan: "+s.label);
}
function doRedo(){
  if(!redoStack.length)return;
  const s=redoStack.pop();
  undoStack.push(snapshot(s.label));
  restoreSnap(s);syncUndoBar();
  toast("Diulang: "+s.label);
}

/* ---------- kategori dari path / nama file ---------- */
function detectCategory(path){
  const parts=String(path).split(/[\\/]+/).filter(Boolean);
  const file=parts[parts.length-1]||"";
  // folder lebih dipercaya daripada nama file
  for(const seg of [...parts.slice(0,-1),file]){
    // skill dicek sebelum separator dibuang, supaya Skill01_20 tidak terbaca skill 120
    const sk=seg.toLowerCase().match(/skill[-_ ]?0*(\d{1,2})(?!\d)/);
    const s=seg.toLowerCase().replace(/[^a-z0-9]/g,"");
    if(sk){const n=+sk[1];return n>=1&&n<=5?"Skill0"+n:"Lainnya"}
    if(s.includes("nattack"))return"nAttack";
    if(s.includes("airhurt"))return"AirHurt";
    if(s.includes("knockdown"))return"KnockDown";
    if(s.includes("idle"))return"Idle";
    if(s.includes("walk"))return"Walk";
    if(s.includes("hurt"))return"Hurt";
    if(s.includes("float"))return"Float";
    if(s.includes("dead"))return"Dead";
  }
  return"Lainnya";
}

/* ---------- frame helpers ---------- */
function makeCanvas(w,h){const c=document.createElement("canvas");c.width=Math.max(1,w);c.height=Math.max(1,h);return c}
function thumbOf(f){
  if(f.thumb)return f.thumb;
  const s=Math.min(1,96/Math.max(f.w,f.h));
  const c=makeCanvas(Math.round(f.w*s),Math.round(f.h*s));
  c.getContext("2d").drawImage(f.canvas,0,0,c.width,c.height);
  return f.thumb=c.toDataURL("image/png");
}
function addFrame(name,cat,canvas,offset,events){
  const f={id:uidSeq++,name,cat,canvas,w:canvas.width,h:canvas.height,
    offset:offset?{x:r2(offset.x),y:r2(offset.y)}:{x:0,y:0},
    events:events||[],thumb:null,trim:null};
  state.frames.push(f);return f;
}
async function blobToCanvas(blob){
  const bmp=await createImageBitmap(blob);
  const c=makeCanvas(bmp.width,bmp.height);
  c.getContext("2d").drawImage(bmp,0,0);
  if(bmp.close)bmp.close();
  return c;
}
function trimRect(f){
  if(f.trim)return f.trim;
  const g=f.canvas.getContext("2d",{willReadFrequently:true});
  const d=g.getImageData(0,0,f.w,f.h).data;
  let x0=f.w,y0=f.h,x1=-1,y1=-1;
  for(let y=0;y<f.h;y++)for(let x=0;x<f.w;x++)
    if(d[(y*f.w+x)*4+3]>0){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  f.trim=x1<0?{x:0,y:0,w:1,h:1}:{x:x0,y:y0,w:x1-x0+1,h:y1-y0+1};
  return f.trim;
}

/* ---------- ZIP reader (stored + deflate) ---------- */
async function unzipEntries(buf){
  const dv=new DataView(buf),u8=new Uint8Array(buf);
  let eocd=-1;
  for(let i=buf.byteLength-22;i>=Math.max(0,buf.byteLength-22-65536);i--)
    if(dv.getUint32(i,true)===0x06054b50){eocd=i;break}
  if(eocd<0)throw new Error("bukan file ZIP (EOCD tidak ditemukan)");
  const count=dv.getUint16(eocd+10,true);
  let p=dv.getUint32(eocd+16,true);
  const dec=new TextDecoder();
  const entries=[];
  for(let n=0;n<count;n++){
    if(dv.getUint32(p,true)!==0x02014b50)break;
    const method=dv.getUint16(p+10,true);
    const compSize=dv.getUint32(p+20,true);
    const nameLen=dv.getUint16(p+28,true),extraLen=dv.getUint16(p+30,true),commentLen=dv.getUint16(p+32,true);
    const localOff=dv.getUint32(p+42,true);
    const name=dec.decode(u8.subarray(p+46,p+46+nameLen));
    entries.push({name,method,compSize,localOff});
    p+=46+nameLen+extraLen+commentLen;
  }
  const out=[];
  for(const e of entries){
    if(e.name.endsWith("/"))continue;
    const lp=e.localOff;
    if(dv.getUint32(lp,true)!==0x04034b50)continue;
    const lnLen=dv.getUint16(lp+26,true),leLen=dv.getUint16(lp+28,true);
    const start=lp+30+lnLen+leLen;
    const comp=u8.subarray(start,start+e.compSize);
    let data;
    if(e.method===0)data=comp.slice();
    else if(e.method===8){
      if(typeof DecompressionStream==="undefined")
        throw new Error("WebView ini tidak mendukung DecompressionStream untuk ZIP deflate");
      const stream=new Blob([comp]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      data=new Uint8Array(await new Response(stream).arrayBuffer());
    }else continue; // metode lain (bzip2/lzma) dilewati
    out.push({name:e.name,data});
  }
  return out;
}

/* ---------- plist Cocos parser ---------- */
function parsePlist(text){
  const doc=new DOMParser().parseFromString(text,"text/xml");
  if(doc.querySelector("parsererror"))throw new Error("plist tidak valid");
  function val(node){
    if(!node)return null;
    switch(node.tagName){
      case "dict":{const o={};const kids=[...node.children];
        for(let i=0;i<kids.length;i+=2)if(kids[i].tagName==="key")o[kids[i].textContent]=val(kids[i+1]);
        return o}
      case "array":return[...node.children].map(val);
      case "string":return node.textContent;
      case "integer":case "real":return parseFloat(node.textContent);
      case "true":return true;
      case "false":return false;
      default:return node.textContent;
    }
  }
  const root=doc.querySelector("plist > dict");
  return val(root)||{};
}
const parseRect=s=>{const m=String(s||"").match(/-?[\d.]+/g);return m?m.map(Number):[]};
function sliceAtlas(atlasCanvas,plist){
  const frames=plist.frames||{};
  const made=[];
  for(const[name,fr]of Object.entries(frames)){
    // format 2: frame/offset/rotated/sourceColorRect/sourceSize
    // format 3: textureRect/spriteOffset/textureRotated/spriteColorRect/spriteSourceSize
    const rect=parseRect(fr.frame||fr.textureRect);
    if(rect.length<4)continue;
    const[x,y,w,h]=rect;
    const rot=!!(fr.rotated??fr.textureRotated);
    const off=parseRect(fr.offset||fr.spriteOffset);
    const scr=parseRect(fr.sourceColorRect||fr.spriteColorRect);
    const ss=parseRect(fr.sourceSize||fr.spriteSourceSize);
    const srcW=ss[0]||w,srcH=ss[1]||h;
    const scrx=scr[0]||0,scry=scr[1]||0;
    const c=makeCanvas(srcW,srcH),g=c.getContext("2d");
    if(rot){ // tersimpan terputar 90° searah jarum jam di atlas
      const tmp=makeCanvas(w,h),tg=tmp.getContext("2d");
      tg.translate(0,h);tg.rotate(-Math.PI/2);
      tg.drawImage(atlasCanvas,x,y,h,w,0,0,h,w);
      g.drawImage(tmp,scrx,scry);
    }else g.drawImage(atlasCanvas,x,y,w,h,scrx,scry,w,h);
    made.push(addFrame(name.split("/").pop(),detectCategory(name),c,
      {x:off[0]||0,y:off[1]||0}));
  }
  return made;
}

/* ---------- import flows ---------- */
function afterImport(added,notes){
  if(!added.length){toast("Tidak ada frame yang berhasil diimport.");return}
  sortFrames();
  state.curCat=added[0].cat;state.curFrameId=added[0].id;
  state.openCats.add(added[0].cat);
  if(!state.name){
    const base=added[0].name.replace(/\.png$/i,"").split("_")[0];
    if(base)state.name=base
  }
  markDirty();
  renderAll();
  const lain=added.filter(f=>f.cat==="Lainnya").length;
  toast(`${added.length} frame diimport`+
    (lain?` · ${lain} masuk Lainnya (skill >05 / tidak dikenal)`:"")+
    (notes?" · "+notes:""),4200);
}
async function importZipFile(file){
  const pending=snapshot("Import ZIP");
  const entries=await unzipEntries(await file.arrayBuffer());
  const pngs=entries.filter(e=>/\.png$/i.test(e.name)&&!e.name.startsWith("__MACOSX"));
  const plistEntry=entries.find(e=>/\.plist$/i.test(e.name));
  let added=[],notes="";
  if(plistEntry&&pngs.length===1){
    // ZIP berisi atlas + plist
    const atlas=await blobToCanvas(new Blob([pngs[0].data],{type:"image/png"}));
    added=sliceAtlas(atlas,parsePlist(new TextDecoder().decode(plistEntry.data)));
    notes="atlas+plist dipotong";
  }else{
    for(const e of pngs){
      try{
        const c=await blobToCanvas(new Blob([e.data],{type:"image/png"}));
        added.push(addFrame(e.name.split("/").pop(),detectCategory(e.name),c));
      }catch(_){/* PNG rusak dilewati */}
    }
    if(plistEntry)notes="plist di ZIP diabaikan (banyak PNG lepas)";
  }
  if(added.length)commitUndo(pending);
  afterImport(added,notes);
}
async function importPngFiles(files){
  const pending=snapshot("Import PNG");
  const added=[];
  for(const file of files){
    try{
      const c=await blobToCanvas(file);
      added.push(addFrame(file.name,detectCategory(file.name),c));
    }catch(_){}
  }
  if(added.length)commitUndo(pending);
  afterImport(added,"");
}
async function importAtlasFiles(files){
  const png=[...files].find(f=>/\.png$/i.test(f.name));
  const plist=[...files].find(f=>/\.plist$/i.test(f.name));
  if(!png||!plist){toast("Pilih dua file sekaligus: atlas .png dan .plist-nya.");return}
  const pending=snapshot("Import atlas + plist");
  const atlas=await blobToCanvas(png);
  const added=sliceAtlas(atlas,parsePlist(await plist.text()));
  if(added.length)commitUndo(pending);
  afterImport(added,"atlas+plist dipotong, offset plist terbaca");
}

/* ---------- render Sheet ---------- */
function renderSheet(){
  const total=state.frames.length,cats=catsPresent();
  $("heroLabel").textContent=total?"Project aktif":"Belum ada project";
  $("heroTitle").textContent=total?(state.name||"Tanpa nama"):"Kosong";
  $("heroMeta").textContent=total?`${total} frame · ${cats.length} kategori`
    :"Import ZIP, PNG, atlas + plist, atau buka file .stprj untuk mulai.";
  $("btnSaveProject").disabled=!total;
  $("btnDeleteProject").disabled=!total;
  const list=$("catList");
  if(!total){list.innerHTML=`<div class="empty">Belum ada frame.<br>Import ZIP, PNG, atlas + plist, atau buka .stprj di atas.</div>`;return}
  const cur=curFrame();
  list.innerHTML=cats.map(cat=>{
    const fs=framesOf(cat);
    const strip=fs.slice(0,3).map(f=>`<img src="${thumbOf(f)}" alt="">`).join("");
    const grid=fs.map(f=>`<button class="frame-cell ${cur&&f.id===cur.id?"current":""}" data-frame="${f.id}">
      <img src="${thumbOf(f)}" alt="">${esc(f.name.replace(/\.png$/i,""))}</button>`).join("");
    return `<div class="cat ${state.openCats.has(cat)?"open":""}" data-cat="${cat}">
      <button class="cat-head" data-cat-head="${cat}">
        <span class="cat-ico">${esc(cat[0])}</span>
        <span class="cat-name">${esc(cat)}</span>
        <span class="cat-strip">${strip}</span>
        <span class="cat-count">${fs.length}f ›</span>
      </button>
      <div class="cat-frames"><div class="frame-grid">${grid}</div></div>
    </div>`;
  }).join("");
  list.querySelectorAll("[data-cat-head]").forEach(b=>b.onclick=()=>{
    const cat=b.dataset.catHead;
    state.openCats.has(cat)?state.openCats.delete(cat):state.openCats.add(cat);
    state.curCat=cat;renderSheet();renderAnimCats();
  });
  list.querySelectorAll("[data-frame]").forEach(b=>b.onclick=()=>{
    selectFrame(+b.dataset.frame);switchTab("editor");
  });
}
function selectFrame(id){
  const f=state.frames.find(x=>x.id===id);if(!f)return;
  state.curFrameId=f.id;state.curCat=f.cat;
  edFitPending=true;
  renderEditor();renderSheet();renderXmlHead();
}

/* ---------- viewport (pinch / pan / wheel) dipakai Editor + Pack ---------- */
function makeViewport(canvas,draw){
  const vp={scale:1,tx:0,ty:0,pointers:new Map(),pinch:null};
  vp.fit=(w,h,pad=26)=>{
    const r=canvas.getBoundingClientRect();
    vp.scale=Math.min((r.width-pad*2)/w,(r.height-pad*2)/h);
    vp.scale=clamp(vp.scale,0.02,24);
    vp.tx=(r.width-w*vp.scale)/2;vp.ty=(r.height-h*vp.scale)/2;
  };
  vp.toWorld=(px,py)=>{const r=canvas.getBoundingClientRect();
    return{x:(px-r.left-vp.tx)/vp.scale,y:(py-r.top-vp.ty)/vp.scale}};
  vp.zoomAt=(px,py,factor)=>{
    const r=canvas.getBoundingClientRect(),cx=px-r.left,cy=py-r.top;
    if(!Number.isFinite(factor)||factor<=0)return;
    const ns=clamp(vp.scale*factor,0.02,40),k=ns/vp.scale;
    vp.tx=cx-(cx-vp.tx)*k;vp.ty=cy-(cy-vp.ty)*k;vp.scale=ns;draw();
  };
  canvas.addEventListener("wheel",e=>{
    e.preventDefault();vp.zoomAt(e.clientX,e.clientY,e.deltaY<0?1.12:1/1.12);
  },{passive:false});
  return vp;
}
function sizeCanvas(canvas){
  const r=canvas.getBoundingClientRect(),dpr=Math.min(2.5,window.devicePixelRatio||1);
  const w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  return{w:r.width,h:r.height,dpr};
}
let checkerPat=null,checkerDark=null;
function drawChecker(g,w,h,cell=18){
  if(!checkerPat||checkerDark!==effectiveDark){
    checkerDark=effectiveDark;
    const c=makeCanvas(cell*2,cell*2),cg=c.getContext("2d");
    cg.fillStyle=effectiveDark?"#2a2f30":"#ffffff";cg.fillRect(0,0,cell*2,cell*2);
    cg.fillStyle=effectiveDark?"#1d2122":"#dfe5e3";
    cg.fillRect(0,0,cell,cell);cg.fillRect(cell,cell,cell,cell);
    checkerPat=g.createPattern(c,"repeat");
  }
  g.fillStyle=checkerPat;g.fillRect(0,0,w,h);
}

/* ---------- Editor ---------- */
const edCanvas=$("edCanvas");
let edFitPending=true;
let lastShadowGeom=null;   // geometri sheet sebelumnya terakhir digambar (uji)
let dragTarget=null;      // {kind:'axis'|'feet'|'anchor'|'hitbox', edge:'r'|'t'|'l'|'b'|'tr'|...}
const edVp=makeViewport(edCanvas,()=>drawEditor());

function hitboxRect(f){
  const d=state.actions[f.cat]||{};
  const w=parseFloat(d.attackRangeX)||0,h=parseFloat(d.attackRangeY)||0;
  return{x:axisOf(f),y:feetOf(f)-h,w,h};
}
function drawEditor(){
  const{w,h,dpr}=sizeCanvas(edCanvas),g=edCanvas.getContext("2d");
  if(w<10||h<10)return; // view tersembunyi: jangan konsumsi fit dengan rect 0
  g.setTransform(dpr,0,0,dpr,0,0);
  drawChecker(g,w,h);
  const f=curFrame();
  if(!f){
    g.fillStyle="#888";g.font="15px system-ui";g.textAlign="center";
    g.fillText("Belum ada frame — import dulu di tab Sheet",w/2,h/2);
    $("edReadout").textContent="—";return;
  }
  if(edFitPending){edVp.fit(f.w,f.h,44);edFitPending=false}
  const s=edVp.scale;
  g.save();g.translate(edVp.tx,edVp.ty);g.scale(s,s);
  g.imageSmoothingEnabled=s<3;
  // batas PNG
  g.strokeStyle="rgba(90,100,100,.75)";g.lineWidth=1.2/s;
  g.setLineDash([6/s,4/s]);g.strokeRect(0,0,f.w,f.h);g.setLineDash([]);
  g.drawImage(f.canvas,0,0);
  // Sheet sebelumnya: gambar ASLI frame sebelumnya (warna utuh, transparan)
  // sebagai overlay PALING ATAS menimpa frame yang sedang diukur, anchor-nya
  // ditempel persis ke anchor frame aktif. Titik/point karakter sebelumnya
  // terlihat jelas di atasnya sebagai tolak ukur penyelarasan offset.
  lastShadowGeom=null;
  if(state.shadowOffset){
    const fs=framesOf(f.cat),idx=fs.findIndex(x=>x.id===f.id);
    const prev=idx>0?fs[idx-1]:null;
    if(prev){
      const dx=axisOf(f)-axisOf(prev),dy=feetOf(f)-feetOf(prev);
      g.save();g.globalAlpha=0.55;
      g.drawImage(prev.canvas,dx,dy);
      g.restore();
      lastShadowGeom={name:prev.name,dx:r1(dx),dy:r1(dy),alpha:0.55,kind:"original",layer:"top",
        anchorX:r1(dx+axisOf(prev)),anchorY:r1(dy+feetOf(prev))};
    }
  }
  if(lastShadowGeom){ // garis + label sheet sebelumnya di atas frame aktif supaya tetap terbaca
    const fs=framesOf(f.cat),prev=fs[fs.findIndex(x=>x.id===f.id)-1];
    g.strokeStyle="rgba(142,92,240,.9)";g.lineWidth=1.4/s;
    g.setLineDash([4/s,4/s]);
    g.strokeRect(lastShadowGeom.dx,lastShadowGeom.dy,prev.w,prev.h);g.setLineDash([]);
    label(g,`sebelumnya: ${prev.name}`,lastShadowGeom.dx+4/s,
      lastShadowGeom.dy+14/s,s,"#6a3ec9","left");
  }
  const axis=axisOf(f),feet=feetOf(f);
  if($("tglHitbox").checked){
    const hb=hitboxRect(f);
    if(hb.w>0&&hb.h>0){
      g.fillStyle="rgba(3,155,229,.16)";g.fillRect(hb.x,hb.y,hb.w,hb.h);
      g.strokeStyle="#039be5";g.lineWidth=2/s;g.strokeRect(hb.x,hb.y,hb.w,hb.h);
      g.fillStyle="#fff";
      for(const[cx,cy]of[[hb.x,hb.y],[hb.x+hb.w,hb.y],[hb.x,hb.y+hb.h],[hb.x+hb.w,hb.y+hb.h]]){
        g.beginPath();g.arc(cx,cy,6/s,0,Math.PI*2);g.fill();
        g.strokeStyle="#039be5";g.lineWidth=2/s;g.stroke();
      }
      label(g,`attackRange ${f.cat} ${fmtN(hb.w)} × ${fmtN(hb.h)}`,hb.x+hb.w/2,hb.y-10/s,s,"#039be5");
    }
  }
  if($("tglMeasure").checked){
    g.strokeStyle="#e53935";g.lineWidth=2/s;
    g.beginPath();g.moveTo(axis,-4000);g.lineTo(axis,4000);g.stroke();
    g.beginPath();g.moveTo(-4000,feet);g.lineTo(4000,feet);g.stroke();
    // handle lingkaran di ujung garis (di dalam area terlihat)
    const vx0=-edVp.tx/s,vx1=(w-edVp.tx)/s,vy0=-edVp.ty/s,vy1=(h-edVp.ty)/s;
    handleDot(g,axis,clamp(vy0+26/s,vy0,vy1),s);
    handleDot(g,clamp(vx1-26/s,vx0,vx1),feet,s);
    handleDot(g,axis,feet,s);
    label(g,`Sumbu ${fmtN(axis)} px`,axis+8/s,feet+20/s,s,"#c62828","left");
    label(g,`Kaki ${fmtN(feetFromBottom(f))} px`,axis+8/s,feet-12/s,s,"#c62828","left");
  }
  g.restore();
  $("edReadout").textContent=
    `${f.name} · ${f.w}×${f.h} · offset {${fmtN(f.offset.x)}, ${fmtN(f.offset.y)}}`;
}
function handleDot(g,x,y,s){
  g.beginPath();g.arc(x,y,10/s,0,Math.PI*2);
  g.fillStyle="#e53935";g.fill();
  g.beginPath();g.arc(x,y,4/s,0,Math.PI*2);g.fillStyle="#fff";g.fill();
}
function label(g,text,x,y,s,color,align="center"){
  g.font=`700 ${12.5/s}px system-ui`;g.textAlign=align;
  const tw=g.measureText(text).width,pad=7/s;
  const bx=align==="left"?x-4/s:x-tw/2-pad;
  g.fillStyle="rgba(255,255,255,.92)";
  roundRect(g,bx,y-11/s,tw+pad*2,19/s,9/s);g.fill();
  g.fillStyle=color;g.fillText(text,align==="left"?x+3/s:x,y+3/s);
}
function roundRect(g,x,y,w,h,r){
  g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);
  g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();
}

function renderEditor(){
  const ec=$("edCats");
  if(ec){ec.innerHTML=catsPresent().map(c=>
    `<button class="cat-chip ${c===state.curCat?"active":""}" data-ed-cat="${c}">${c} ${framesOf(c).length}f</button>`).join("");
    ec.querySelectorAll("[data-ed-cat]").forEach(b=>b.onclick=()=>{
      state.curCat=b.dataset.edCat;
      const nf=framesOf(state.curCat)[0];if(nf)state.curFrameId=nf.id;
      edFitPending=true;renderEditor();renderSheet();renderXmlHead();renderAnimCats();
    });}
  const f=curFrame();
  $("tglShadow").checked=state.shadowOffset;
  if(!f){$("edSub").textContent="Belum ada frame";
    $("shadowHint").textContent="";
    drawEditor();return}
  const fs=framesOf(f.cat),idx=fs.findIndex(x=>x.id===f.id);
  $("edSub").textContent=`${f.cat} · frame ${idx+1}/${fs.length} · ${f.name}`;
  $("edFrameInfo").textContent=`${f.cat} ${idx+1}/${fs.length}`;
  const slider=$("edFrameSlider");
  slider.max=Math.max(0,fs.length-1);slider.value=Math.max(0,idx);
  slider.disabled=fs.length<2;
  $("edFrameSliderLabel").textContent=`${idx+1}/${fs.length}`;
  $("shadowHint").textContent=state.shadowOffset&&idx>0?fs[idx-1].name:"";
  updateHbLabel(f);
  $("offResult").textContent=`{${fmtN(f.offset.x)}, ${fmtN(f.offset.y)}}`;
  if(document.activeElement!==$("offAxisInput"))$("offAxisInput").value=fmtN(axisOf(f));
  if(document.activeElement!==$("offFeetInput"))$("offFeetInput").value=fmtN(feetFromBottom(f));
  const d=state.actions[f.cat]||{};
  if(document.activeElement!==$("hbX"))$("hbX").value=d.attackRangeX??"";
  if(document.activeElement!==$("hbY"))$("hbY").value=d.attackRangeY??"";
  // daftar auto-apply: frame lain sekategori + offset masing-masing (live)
  $("applyList").innerHTML=fs.filter(x=>x.id!==f.id).map(x=>
    `<label class="apply-cell ${state.checked.has(x.id)?"checked":""}">
       <input type="checkbox" data-apply="${x.id}" ${state.checked.has(x.id)?"checked":""}>
       <img src="${thumbOf(x)}" alt="">
       <span class="nm">${esc(x.name.replace(/\.png$/i,""))}</span>
       <span class="off" data-off-for="${x.id}">{${fmtN(x.offset.x)}, ${fmtN(x.offset.y)}}</span>
     </label>`).join("")||`<div class="empty">Tidak ada frame lain di kategori ini.</div>`;
  $("applyList").querySelectorAll("[data-apply]").forEach(cb=>cb.onchange=()=>{
    const id=+cb.dataset.apply;
    cb.checked?state.checked.add(id):state.checked.delete(id);
    cb.closest(".apply-cell")?.classList.toggle("checked",cb.checked);
    syncChkAll();
  });
  syncChkAll();
  drawEditor();
}
function updateHbLabel(f){
  const d=state.actions[f.cat]||{};
  const act=ACTION_NAME[f.cat];
  $("hbLabel").textContent=
    `attackRange untuk ${f.cat}${act?` (action ${act})`:""}: X=${d.attackRangeX??"—"} · Y=${d.attackRangeY??"—"} — hanya skill/kategori ini`;
}
function syncChkAll(){
  const f=curFrame();if(!f)return;
  const others=framesOf(f.cat).filter(x=>x.id!==f.id);
  $("chkAll").checked=others.length>0&&others.every(x=>state.checked.has(x.id));
}
/* Inti auto-apply: offset BENAR-BENAR ditulis ke data frame tujuan,
   lalu panel + daftar + pack membaca dari data yang sama. */
function applyOffsetToChecked(source){
  const src=source||curFrame();if(!src)return 0;
  let n=0;
  for(const id of state.checked){
    const t=state.frames.find(x=>x.id===id);
    if(!t||t.id===src.id)continue;
    t.offset={x:src.offset.x,y:src.offset.y};   // sumbu/kaki tujuan menyesuaikan ukurannya sendiri
    n++;
  }
  if(n){renderEditor();markDirty()}
  return n;
}
function onOffsetChanged(){
  const f=curFrame();if(!f)return;
  if($("tglAutoApply").checked&&state.checked.size)applyOffsetToChecked(f);
  renderEditor();markDirty();
}

/* --- pointer: pan 1 jari di area kosong, pinch 2 jari, drag garis/hitbox --- */
function edHitTest(px,py){
  const f=curFrame();if(!f)return null;
  const p=edVp.toWorld(px,py),tol=16/edVp.scale;
  const axis=axisOf(f),feet=feetOf(f);
  if($("tglHitbox").checked){
    const hb=hitboxRect(f);
    if(hb.w>0&&hb.h>0){
      const corners={tl:[hb.x,hb.y],tr:[hb.x+hb.w,hb.y],bl:[hb.x,hb.y+hb.h],br:[hb.x+hb.w,hb.y+hb.h]};
      for(const[edge,[cx,cy]]of Object.entries(corners))
        if(Math.abs(p.x-cx)<tol&&Math.abs(p.y-cy)<tol)return{kind:"hitbox",edge};
      if(Math.abs(p.x-(hb.x+hb.w))<tol&&p.y>hb.y&&p.y<hb.y+hb.h)return{kind:"hitbox",edge:"r"};
      if(Math.abs(p.y-hb.y)<tol&&p.x>hb.x&&p.x<hb.x+hb.w)return{kind:"hitbox",edge:"t"};
      if(Math.abs(p.x-hb.x)<tol&&p.y>hb.y&&p.y<hb.y+hb.h)return{kind:"hitbox",edge:"l"};
      if(Math.abs(p.y-(hb.y+hb.h))<tol&&p.x>hb.x&&p.x<hb.x+hb.w)return{kind:"hitbox",edge:"b"};
    }
  }
  if($("tglMeasure").checked){
    if(Math.abs(p.x-axis)<tol&&Math.abs(p.y-feet)<tol)return{kind:"anchor"};
    if(Math.abs(p.x-axis)<tol)return{kind:"axis"};
    if(Math.abs(p.y-feet)<tol)return{kind:"feet"};
  }
  if($("tglHitbox").checked){
    const hb=hitboxRect(f);
    if(hb.w>0&&hb.h>0&&p.x>hb.x&&p.x<hb.x+hb.w&&p.y>hb.y&&p.y<hb.y+hb.h)
      return{kind:"hitbox",edge:"body"};
  }
  return null;
}
let dragUndoPushed=false;
function moveDragTarget(dx,dy){ // dalam pixel gambar
  const f=curFrame();if(!f||!dragTarget)return;
  if(!dragUndoPushed&&(dx||dy)){
    dragUndoPushed=true;
    const names={axis:"Geser Sumbu",feet:"Geser Kaki",anchor:"Geser anchor",hitbox:"Hitbox attackRange "+f.cat};
    pushUndo(names[dragTarget.kind]||"Geser");
  }
  const axis=axisOf(f),feet=feetOf(f),d=state.actions[f.cat];
  const snap=v=>Math.round(v*2)/2;
  if(dragTarget.kind==="axis")setOffsetFromMeasure(f,snap(axis+dx),feet);
  else if(dragTarget.kind==="feet")setOffsetFromMeasure(f,axis,snap(feet+dy));
  else if(dragTarget.kind==="anchor")setOffsetFromMeasure(f,snap(axis+dx),snap(feet+dy));
  else if(dragTarget.kind==="hitbox"){
    const e=dragTarget.edge;
    let rx=parseFloat(d.attackRangeX)||0,ry=parseFloat(d.attackRangeY)||0;
    if(e==="body"){setOffsetFromMeasure(f,snap(axis+dx),snap(feet+dy))}
    else{
      if(e.includes("r"))rx=Math.max(0,Math.round(rx+dx));
      if(e.includes("t"))ry=Math.max(0,Math.round(ry-dy));
      if(e.includes("l")){ // tepi kiri = sumbu: sumbu geser, lebar menyesuaikan
        const na=snap(axis+dx);rx=Math.max(0,Math.round(rx-(na-axis)));
        setOffsetFromMeasure(f,na,feetOf(f));}
      if(e.includes("b")){ // tepi bawah = kaki
        const nf=snap(feet+dy);ry=Math.max(0,Math.round(ry+(nf-feet)));
        setOffsetFromMeasure(f,axisOf(f),nf);}
      d.attackRangeX=String(rx);d.attackRangeY=String(ry);
    }
  }
  onOffsetChanged();
}
function enterDragMode(target){
  dragTarget=target;dragUndoPushed=false;
  document.querySelectorAll("#dpadTargets [data-dpad-target]").forEach(b=>
    b.classList.toggle("active",b.dataset.dpadTarget===target.kind));
  document.body.classList.add("dragging");
  const names={axis:"Sumbu",feet:"Kaki",anchor:"Anchor Sumbu+Kaki",hitbox:"Hitbox attackRange"};
  $("dpadLabel").textContent=names[target.kind]+(target.edge&&target.edge!=="body"?" · resize":"");
  $("dpad").setAttribute("aria-hidden","false");
}
function exitDragMode(){
  dragTarget=null;dragUndoPushed=false;
  document.body.classList.remove("dragging");
  $("dpad").setAttribute("aria-hidden","true");
  renderEditor();
}
(function bindEditorPointer(){
  let last=null,lastWorld=null;
  edCanvas.addEventListener("pointerdown",e=>{
    try{edCanvas.setPointerCapture(e.pointerId)}catch(_){}
    edVp.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(edVp.pointers.size===2){
      const[a,b]=[...edVp.pointers.values()];
      edVp.pinch={d:Math.hypot(a.x-b.x,a.y-b.y),cx:(a.x+b.x)/2,cy:(a.y+b.y)/2};
      last=null;return;
    }
    const hit=edHitTest(e.clientX,e.clientY);
    if(hit){enterDragMode(hit);lastWorld=edVp.toWorld(e.clientX,e.clientY)}
    else last={x:e.clientX,y:e.clientY};
  });
  edCanvas.addEventListener("pointermove",e=>{
    if(!edVp.pointers.has(e.pointerId))return;
    edVp.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(edVp.pointers.size===2&&edVp.pinch){
      const[a,b]=[...edVp.pointers.values()];
      const d=Math.hypot(a.x-b.x,a.y-b.y),cx=(a.x+b.x)/2,cy=(a.y+b.y)/2;
      edVp.tx+=cx-edVp.pinch.cx;edVp.ty+=cy-edVp.pinch.cy;
      edVp.zoomAt(cx,cy,d/edVp.pinch.d);
      edVp.pinch={d,cx,cy};drawEditor();return;
    }
    if(dragTarget&&lastWorld){
      const p=edVp.toWorld(e.clientX,e.clientY);
      moveDragTarget(p.x-lastWorld.x,p.y-lastWorld.y);
      lastWorld=p;
    }else if(last){
      edVp.tx+=e.clientX-last.x;edVp.ty+=e.clientY-last.y;
      last={x:e.clientX,y:e.clientY};drawEditor();
    }
  });
  const up=e=>{
    edVp.pointers.delete(e.pointerId);
    if(edVp.pointers.size<2)edVp.pinch=null;
    last=null;lastWorld=null;
    /* HUD tetap hilang + D-Pad tetap tampil sesudah lepas,
       supaya presisi 1px bisa dipakai; tombol ✓ Selesai mengembalikan HUD. */
  };
  edCanvas.addEventListener("pointerup",up);
  edCanvas.addEventListener("pointercancel",up);
})();
/* D-Pad: ketuk 1px, tahan bergerak terus */
document.querySelectorAll("#dpad [data-dir]").forEach(btn=>{
  let delay=null,rep=null;
  const step=()=>{
    const d=btn.dataset.dir;
    moveDragTarget(d==="left"?-1:d==="right"?1:0,d==="up"?-1:d==="down"?1:0);
  };
  const stop=()=>{clearTimeout(delay);clearInterval(rep);delay=rep=null};
  btn.addEventListener("pointerdown",e=>{
    e.preventDefault();try{btn.setPointerCapture(e.pointerId)}catch(_){}
    step();delay=setTimeout(()=>{rep=setInterval(step,55)},360);
  });
  btn.addEventListener("pointerup",stop);
  btn.addEventListener("pointercancel",stop);
});
$("dpadDone").addEventListener("click",()=>{
  exitDragMode();
  if(document.body.classList.contains("fs-editor"))exitEditorFs();
});
/* 9. fullscreen canvas Editor (CSS overlay; requestFullscreen bonus saja) */
function enterEditorFs(){
  document.body.classList.add("fs-editor");
  if(!dragTarget)enterDragMode({kind:"anchor"});
  edFitPending=true;
  try{document.documentElement.requestFullscreen?.().catch(()=>{})}catch(_){} // di root, supaya D-Pad (di luar wrap) tetap tampil
  requestAnimationFrame(drawEditor);
}
function exitEditorFs(){
  document.body.classList.remove("fs-editor");
  exitDragMode();
  try{if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}catch(_){}
  edFitPending=true;
  requestAnimationFrame(drawEditor);
}

/* ---------- Animasi ---------- */
const anim={playing:false,idx:0,dir:1,acc:0,lastTs:0,raf:0,
  fpsOverride:null,fpsCat:null}; // slider uji manual; null = ikut fpsTarget/bawaan
const animBaseFps=()=>baseFpsOfCat(state.curCat);
const animEffectiveFps=()=>anim.fpsOverride??animBaseFps();
function syncAnimFpsUI(){
  const slider=$("fpsRange");if(!slider)return;
  const cat=state.curCat,target=fpsTargetOfCat(cat),base=target??FPS_DEFAULT;
  if(anim.fpsCat!==cat){anim.fpsCat=cat;anim.fpsOverride=null}
  if(anim.fpsOverride!=null&&anim.fpsOverride===base)anim.fpsOverride=null;
  const eff=anim.fpsOverride??base;
  slider.max=Math.max(30,Math.ceil(base));
  if(anim.fpsOverride==null)slider.value=base;
  $("fpsVal").textContent=fmtN(eff);
  const src=$("fpsSource");
  if(src)src.textContent=anim.fpsOverride!=null
    ?`Uji manual slider: ${fmtN(eff)} fps — menimpa sementara ${target!=null?`fpsTarget ${actionKeyForCat(cat)} ${fmtN(target)} fps`:`bawaan game ${FPS_DEFAULT} fps`} (tidak tersimpan ke XML)`
    :target!=null
    ?`fpsTarget ${actionKeyForCat(cat)}: ${fmtN(target)} fps — aktif dari XML`
    :`Tanpa fpsTarget — bawaan game ${FPS_DEFAULT} fps — aktif`;
  const rst=$("btnFpsReset");
  if(rst)rst.hidden=anim.fpsOverride==null;
}
function renderAnimCats(){
  $("animCats").innerHTML=catsPresent().map(c=>
    `<button class="cat-chip ${c===state.curCat?"active":""}" data-anim-cat="${c}">${c} ${framesOf(c).length}f</button>`).join("");
  $("animCats").querySelectorAll("[data-anim-cat]").forEach(b=>b.onclick=()=>{
    state.curCat=b.dataset.animCat;anim.idx=0;anim.dir=1;
    animView.k=1;animView.tx=0;animView.ty=0;
    const f=framesOf(state.curCat)[0];if(f)state.curFrameId=f.id;
    renderAnimCats();renderTimeline();drawAnim();
  });
}
function renderTimeline(){
  const fs=framesOf(state.curCat);
  $("timeline").innerHTML=fs.map((f,i)=>
    `<button class="tl-cell ${i===anim.idx?"current":""}" data-tl="${i}">
       <img src="${thumbOf(f)}" alt="">${i+1}</button>`).join("");
  $("timeline").querySelectorAll("[data-tl]").forEach(b=>b.onclick=()=>{
    anim.idx=+b.dataset.tl;syncAnimFrame();drawAnim();renderTimeline();
  });
  const sc=$("scrub");sc.max=Math.max(0,fs.length-1);sc.value=anim.idx;
}
function syncAnimFrame(){
  const f=framesOf(state.curCat)[anim.idx];
  if(f)state.curFrameId=f.id;
  $("scrub").value=anim.idx;
}
let lastAnimGeom=null;
/* Viewport zoom Animasi: k = faktor zoom relatif tampilan fit,
   tx/ty = pan (px layar). Transform berpusat di anchor offset:
   layar = anchorFit + (titikFit - anchorFit) * k + pan, jadi anchor
   tetap titik pusat putaran; pinch menggeser pan supaya titik di
   bawah jari tidak melompat. */
const animView={k:1,tx:0,ty:0,pointers:new Map(),pinch:null};
let animBaseGeom=null; // {anchorX,anchorY,w,h} tampilan fit terakhir
function animZoomAt(cx,cy,factor){ // cx/cy relatif canvas
  if(!animBaseGeom)return;
  const{anchorX:ax,anchorY:ay}=animBaseGeom;
  const nk=clamp(animView.k*factor,0.25,12);
  if(nk===animView.k)return;
  // titik fit di bawah jari harus tetap di tempat sesudah zoom
  const bx=ax+(cx-ax-animView.tx)/animView.k;
  const by=ay+(cy-ay-animView.ty)/animView.k;
  animView.tx=cx-ax-(bx-ax)*nk;
  animView.ty=cy-ay-(by-ay)*nk;
  animView.k=nk;
  drawAnim();
}
function resetAnimZoom(){
  animView.k=1;animView.tx=0;animView.ty=0;drawAnim();
}
/* Bounds semua frame RELATIF anchor (Sumbu/Kaki hasil ukur):
   kiri = sumbu terjauh, kanan = sisa lebar terjauh, dst. Skala fit dari
   bounds ini, jadi frame sebesar apa pun tampil di titik anchor yang sama. */
function animBounds(fs){
  let L=0,R=0,T=0,B=0;
  for(const f of fs){
    L=Math.max(L,axisOf(f));R=Math.max(R,f.w-axisOf(f));
    T=Math.max(T,feetOf(f));B=Math.max(B,f.h-feetOf(f));
  }
  return{L,R,T,B,W:L+R,H:T+B};
}
function drawAnim(){
  syncAnimFpsUI();
  const cv=$("animCanvas"),{w,h,dpr}=sizeCanvas(cv),g=cv.getContext("2d");
  if(w<10||h<10)return;
  g.setTransform(dpr,0,0,dpr,0,0);
  drawChecker(g,w,h);
  const fs=framesOf(state.curCat);
  if(!fs.length){$("animInfo").textContent="Tidak ada frame di kategori ini";lastAnimGeom=null;return}
  anim.idx=clamp(anim.idx,0,fs.length-1);
  const f=fs[anim.idx];
  const bd=animBounds(fs);
  const padX=16,padTop=46,padBot=26;
  const fitS=Math.min((w-padX*2)/Math.max(1,bd.W),(h-padTop-padBot)/Math.max(1,bd.H),4);
  const baseAnchorX=padX+bd.L*fitS+Math.max(0,(w-padX*2-bd.W*fitS)/2);
  const baseAnchorY=padTop+bd.T*fitS+Math.max(0,(h-padTop-padBot-bd.H*fitS)/2);
  animBaseGeom={anchorX:baseAnchorX,anchorY:baseAnchorY,w,h};
  const s=fitS*animView.k;
  const anchorX=baseAnchorX+animView.tx,anchorY=baseAnchorY+animView.ty;
  const zl=$("animZoomLabel");
  if(zl)zl.textContent=Math.round(animView.k*100)+"%";
  const drawAt=(fr,alpha)=>{
    g.save();g.globalAlpha=alpha;g.imageSmoothingEnabled=s<3;
    g.drawImage(fr.canvas,anchorX-axisOf(fr)*s,anchorY-feetOf(fr)*s,fr.w*s,fr.h*s);
    g.restore();
  };
  drawAt(f,1);
  // garis silang anchor + titik + label offset frame aktif
  g.strokeStyle="rgba(229,57,53,.85)";g.lineWidth=1.5;
  g.beginPath();g.moveTo(10,anchorY);g.lineTo(w-10,anchorY);g.stroke();
  g.beginPath();g.moveTo(anchorX,padTop-12);g.lineTo(anchorX,h-10);g.stroke();
  g.beginPath();g.arc(anchorX,anchorY,5,0,Math.PI*2);
  g.fillStyle="#e53935";g.fill();
  g.beginPath();g.arc(anchorX,anchorY,2,0,Math.PI*2);g.fillStyle="#fff";g.fill();
  label(g,`anchor · offset {${fmtN(f.offset.x)}, ${fmtN(f.offset.y)}}`,
    clamp(anchorX,86,w-86),anchorY+20,1,"#c62828");
  lastAnimGeom={scale:s,fitScale:fitS,zoom:animView.k,
    pan:{tx:r1(animView.tx),ty:r1(animView.ty)},
    baseAnchorX,baseAnchorY,anchorX,anchorY,bounds:bd,
    frame:{name:f.name,x:anchorX-axisOf(f)*s,y:anchorY-feetOf(f)*s,w:f.w*s,h:f.h*s,
      axisScreenX:anchorX,feetScreenY:anchorY}};
  const ev=f.events.length?" · "+f.events.map(e=>e.type).join(", "):"";
  const fpsNote=anim.fpsOverride!=null?`${fmtN(animEffectiveFps())} fps (uji manual slider)`
    :fpsTargetOfCat(f.cat)!=null?`${fmtN(animEffectiveFps())} fps (fpsTarget)`
    :`${FPS_DEFAULT} fps (bawaan)`;
  $("animInfo").textContent=
    `${f.cat} ${anim.idx+1}/${fs.length} · ${f.name} · ${fpsNote} · offset {${fmtN(f.offset.x)}, ${fmtN(f.offset.y)}}${ev}`;
}
function animStep(ts){
  if(!anim.playing)return;
  const fs=framesOf(state.curCat);
  if(fs.length>1){
    anim.acc+=ts-anim.lastTs;
    const interval=1000/animEffectiveFps();
    while(anim.acc>=interval){
      anim.acc-=interval;
anim.idx=(anim.idx+1)%fs.length;
    }
    syncAnimFrame();drawAnim();renderTimeline();
  }
  anim.lastTs=ts;
  anim.raf=requestAnimationFrame(animStep);
}
function setPlaying(on){
  anim.playing=on;
  $("btnPlay").textContent=on?"⏸":"▶";
  cancelAnimationFrame(anim.raf);
  if(on){anim.lastTs=performance.now();anim.acc=0;anim.raf=requestAnimationFrame(animStep)}
}
/* Pinch zoom + pan 1 jari di canvas Animasi (seperti Editor/Pack). */
(function bindAnimPointer(){
  const cv=$("animCanvas");let last=null;
  const rel=e=>{const r=cv.getBoundingClientRect();
    return{x:e.clientX-r.left,y:e.clientY-r.top}};
  cv.addEventListener("pointerdown",e=>{
    try{cv.setPointerCapture(e.pointerId)}catch(_){}
    animView.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(animView.pointers.size===2){
      const[a,b]=[...animView.pointers.values()];
      animView.pinch={d:Math.hypot(a.x-b.x,a.y-b.y),cx:(a.x+b.x)/2,cy:(a.y+b.y)/2};
      last=null;
    }else last={x:e.clientX,y:e.clientY};
  });
  cv.addEventListener("pointermove",e=>{
    if(!animView.pointers.has(e.pointerId))return;
    animView.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(animView.pointers.size===2&&animView.pinch){
      const[a,b]=[...animView.pointers.values()];
      const d=Math.hypot(a.x-b.x,a.y-b.y),cx=(a.x+b.x)/2,cy=(a.y+b.y)/2;
      animView.tx+=cx-animView.pinch.cx;animView.ty+=cy-animView.pinch.cy;
      const r=cv.getBoundingClientRect();
      animZoomAt(cx-r.left,cy-r.top,d/animView.pinch.d);
      animView.pinch={d,cx,cy};
    }else if(last){
      animView.tx+=e.clientX-last.x;animView.ty+=e.clientY-last.y;
      last={x:e.clientX,y:e.clientY};drawAnim();
    }
  });
  const up=e=>{animView.pointers.delete(e.pointerId);
    if(animView.pointers.size<2)animView.pinch=null;last=null};
  cv.addEventListener("pointerup",up);
  cv.addEventListener("pointercancel",up);
  cv.addEventListener("wheel",e=>{
    e.preventDefault();const p=rel(e);
    animZoomAt(p.x,p.y,e.deltaY<0?1.12:1/1.12);
  },{passive:false});
  cv.addEventListener("dblclick",resetAnimZoom);
  // tombol +/- zoom berpusat di anchor offset: anchor tidak bergeser
  const centerZoom=f=>{
    if(animBaseGeom)animZoomAt(animBaseGeom.anchorX+animView.tx,
      animBaseGeom.anchorY+animView.ty,f);
    else{const r=cv.getBoundingClientRect();animZoomAt(r.width/2,r.height/2,f)}};
  $("btnAnimZoomIn").onclick=()=>centerZoom(1.35);
  $("btnAnimZoomOut").onclick=()=>centerZoom(1/1.35);
  $("btnAnimZoomReset").onclick=resetAnimZoom;
})();

/* ---------- XML ---------- */
function genXml(exportNames,charName){
  /* Fondasi Hashirama: semua action/date base dipertahankan persis,
     frameName/event pengguna masuk ke <frame> action yang sesuai.
     attackType Idle yang kosong diisi nama karakter (mis. Gojo).
     Date yang diubah pengguna di app (mis. attackRange hitbox) tetap
     dipakai; tanpa perubahan hasilnya identik fondasi kecuali frame
     terisi + attackType terisi nama. */
  const name=(charName!=null?String(charName)
    :((state.name||"").trim()));
  let out='<?xml version="1.0" encoding="utf-8"?>\n<animation>\n';
  const emitAction=(value,cat,baseDate)=>{
    out+=`    <action value="${esc(value)}">\n`;
    const d=cat?(state.actions[cat]||{}):(baseDate||{});
    const dk=DATE_FIELDS.filter(k=>d[k]!=null&&(d[k]!==""||(value==="Idle"&&k==="attackType")));
    if(dk.length){
      out+="        <date>\n";
      for(const k of dk){
        const tag=k==="coldDown"?"coldName":"dateName";
        const val=(value==="Idle"&&k==="attackType")?(name||d[k]||""):d[k];
        out+=`            <${tag} type="${k}">${esc(val)}</${tag}>\n`;
      }
      out+="        </date>\n";
    }
    const fs=cat?framesOf(cat):[];
    const fps=reLocked()?null:fpsTargetOfAction(value,cat);
    if(!fs.length&&fps==null){
      out+="        <frame></frame>\n";
    }else{
      out+="        <frame>\n";
      // fpsTarget per action: sekali di awal frame action ini.
      // Tanpa setelan tidak ditulis sama sekali (bawaan game 10 fps).
      if(fps!=null)
        out+=`            <eventName type="fpsTarget">${fmtN(fps)}</eventName>\n`;
      for(const f of fs){
        const fn=exportNames&&exportNames.get(f.id)||f.name;
        out+=`            <frameName>${esc(fn)}</frameName>\n`;
        for(const e of f.events)
          if(e.type!=="fpsTarget"&&!(reLocked()&&isReEvent(e.type)))
            out+=`            <eventName type="${esc(e.type)}">${esc(e.value)}</eventName>\n`;
      }
      out+="        </frame>\n";
    }
    out+="    </action>\n";
  };
  for(const a of BASE_ACTIONS)emitAction(a.value,a.cat,a.date);
  // Kategori pengguna di luar fondasi (Lainnya) ditambah di akhir,
  // pola sama, tanpa mengubah action base lain.
  for(const cat of CATS){
    if(BASE_ACTIONS.some(a=>a.cat===cat))continue;
    if(framesOf(cat).length)emitAction(ACTION_NAME[cat]||cat,cat,null);
  }
  return out+"</animation>\n";
}
function applyXmlText(text){
  const doc=new DOMParser().parseFromString(text,"text/xml");
  if(doc.querySelector("parsererror"))throw new Error("XML tidak valid");
  let touched=0;let strippedRe=0;
  doc.querySelectorAll("action").forEach(a=>{
    const raw=a.getAttribute("value")||"";
    const cat=CATS.find(c=>(ACTION_NAME[c]||c).toLowerCase()===raw.toLowerCase());
    // fpsTarget per action: baca dari <frame> action ini (termasuk
    // skill06-12 tanpa kategori). Nilai valid terakhir yang dipakai;
    // tidak ada / semua invalid = tidak diset (bawaan 10 fps).
    const baseAct=BASE_ACTIONS.find(x=>x.value.toLowerCase()===raw.toLowerCase());
    if(cat||baseAct){
      let fps=null;
      a.querySelectorAll("frame > eventName").forEach(n=>{
        if(n.getAttribute("type")==="fpsTarget"){
          const v=parseFpsTarget(n.textContent);
          if(v!=null)fps=v;
        }
      });
      if(reLocked()&&fps!=null)strippedRe++;
      else setFpsTargetForAction(cat?actionKeyForCat(cat):baseAct.value,cat,fps);
    }
    if(!cat)return; // action fondasi tanpa kategori (skill06-12): date/frame jangan disentuh
    const d=state.actions[cat];
    a.querySelectorAll("date > *").forEach(n=>{
      const t=n.getAttribute("type");
      if(DATE_FIELDS.includes(t))d[t]=n.textContent.trim();
    });
    const fs=framesOf(cat);
    const byName=new Map(fs.map(f=>[f.name,f]));
    let order=0,current=null;
    const fr=a.querySelector("frame");
    if(fr)fr.childNodes.forEach(n=>{
      if(n.nodeType!==1)return;
      if(n.tagName==="frameName"){
        current=byName.get(n.textContent.trim())||fs[order]||null;
        order++;
        if(current){current.events=[];touched++}
      }else if(n.tagName==="eventName"&&current){
        // fpsTarget sudah ditangani per action di atas, jangan dobel per frame
        const et=n.getAttribute("type");
        if(et!=="fpsTarget"){
          if(reLocked()&&isReEvent(et))strippedRe++;
          else current.events.push({type:et,value:n.textContent.trim()});
        }
      }
    });
  });
  applyXmlText.lastStrippedRe=strippedRe;
  return touched;
}
function renderXmlHead(){
  const f=curFrame();
  const idx=f?state.frames.findIndex(x=>x.id===f.id):-1;
  $("xmlPreviewImg").src=f?thumbOf(f):"";
  $("xmlPreviewImg").style.visibility=f?"visible":"hidden";
  $("xmlPreviewName").textContent=f?`${f.cat} · ${f.name}`:"Belum ada frame";
  $("xmlFramePos").textContent=f?`${idx+1}/${state.frames.length}`:"—";
  $("btnXmlPrev").disabled=state.frames.length<2;
  $("btnXmlNext").disabled=state.frames.length<2;
  $("xmlFrameInfo").textContent=f?
    `offset {${fmtN(f.offset.x)}, ${fmtN(f.offset.y)}} · event: ${f.events.length?f.events.map(e=>e.type+"="+e.value).join(", "):"—"}`:"—";
  const d=f?state.actions[f.cat]:{};
  $("dateFields").innerHTML=DATE_FIELDS.map(k=>
    `<label class="field">${k}<input type="text" data-date="${k}" value="${esc(d[k]??"")}"></label>`).join("");
  const fpsT=f?fpsTargetOfCat(f.cat):null;
  const fpsStatus=$("fpsTargetStatus");
  if(fpsStatus)fpsStatus.textContent=!f?"Belum ada frame aktif."
    :reLocked()?"🔒 Terkunci — fitur eksklusif ReEngine, terbuka bila folder NarutoSenkiReEngine terdeteksi."
    :fpsT!=null?`${actionKeyForCat(f.cat)}: fpsTarget ${fmtN(fpsT)} fps — ditulis ke XML action ini.`
    :`${actionKeyForCat(f.cat)}: tidak diset.`;
  const fpsInp=$("fpsTargetInput");
  if(fpsInp&&document.activeElement!==fpsInp)
    fpsInp.value=fpsT!=null?fmtN(fpsT):"";
  $("dateFields").querySelectorAll("[data-date]").forEach(inp=>{
    inp.oninput=()=>{
      if(!f)return;
      pushUndoOnce("date:"+f.cat+":"+inp.dataset.date,
        `Ubah ${inp.dataset.date} ${f.cat}`);
      state.actions[f.cat][inp.dataset.date]=inp.value;
      drawEditor();updateHbLabel(f);markDirty();
    };
    inp.onblur=endUndoSession;
  });
}
function stepXmlFrame(d){
  if(!state.frames.length)return;
  const cur=curFrame();
  const i=cur?state.frames.findIndex(x=>x.id===cur.id):0;
  const nx=state.frames[(i+d+state.frames.length)%state.frames.length];
  if(nx){selectFrame(nx.id);$("xmlText").value=genXml()}
}
function insertEvent(type,value){
  if(reLocked()&&isReEvent(type)){toast("🔒 "+type+": "+RE_LOCK_MSG,5000);return false}
  const f=curFrame();
  if(!f){toast("Belum ada frame aktif.");return false}
  if(type==="fpsTarget"){
    const n=parseFpsTarget(value);
    if(n==null){
      toast(`fpsTarget "${value}" tidak valid — isi angka fps ${FPS_MIN}–${FPS_MAX} (mis. 15). Tidak ada yang diubah.`,5000);
      return false;
    }
    pushUndo(`Set fpsTarget ${actionKeyForCat(f.cat)} = ${fmtN(n)} fps`);
    setFpsTargetForCat(f.cat,n);
    $("xmlText").value=genXml();markDirty();
    renderXmlHead();drawAnim();
    toast(`fpsTarget ${actionKeyForCat(f.cat)} = ${fmtN(n)} fps (per action, di awal frame action itu)`);
    return true;
  }
  pushUndo(`Tambah ${type} sesudah ${f.name}`);
  f.events.push({type,value});
  $("xmlText").value=genXml();markDirty();
  renderXmlHead();drawAnim();
  toast(`${type} = ${value} → sesudah ${f.name}`);
  return true;
}
let pendingChip=null; // {type,value} menunggu konfirmasi popup info
function openChipInfo(kind,key,type,value){
  const f=curFrame();
  if(!f){toast("Belum ada frame aktif.");return}
  const info=HELP[key]||{m:"(belum ada keterangan)",f:"",e:""};
  pendingChip={type,value};
  $("chipInfoKind").textContent=kind;
  $("chipInfoTitle").textContent=key;
  $("chipInfoMeaning").textContent=info.m;
  $("chipInfoMeta").innerHTML=
    (info.f?`Format: ${esc(info.f)}<br>`:"")+(info.e?`Contoh: ${esc(info.e)}`:"");
  const lockedChip=reLocked()&&isReEvent(type);
  $("chipInfoKind").textContent=lockedChip?kind+" · 🔒 ReEngine":kind;
  $("btnChipAdd").disabled=lockedChip;
  $("btnChipAdd").textContent=lockedChip?"🔒 Terkunci":"Tambah";
  $("chipInfoWill").textContent=lockedChip?"🔒 "+RE_LOCK_MSG
    :type==="fpsTarget"
    ?(parseFpsTarget(value)!=null
      ?`Tambah akan menyet fpsTarget action ${actionKeyForCat(f.cat)} = ${fmtN(parseFpsTarget(value))} fps (per action, bukan per frame; ditulis sekali di awal <frame> action itu). Tanpa fpsTarget action ini berjalan ${FPS_DEFAULT} fps bawaan.`
      :`Nilai "${value}" tidak valid untuk fpsTarget (angka fps ${FPS_MIN}–${FPS_MAX}, mis. 15). Tambah akan menolak dan tidak mengubah apa pun.`)
    :`Tambah akan memasukkan ${type} = ${value} sesudah ${f.name} (${f.cat}).`;
  $("chipInfo").hidden=false;
}
function closeChipInfo(){pendingChip=null;$("chipInfo").hidden=true}
function renderChips(){
  $("chipEvents").innerHTML=EVENTS.map(t=>{
    const lk=reLocked()&&isReEvent(t);
    return `<button class="chip${lk?" chip-locked":""}" data-ev="${t}"${lk?' aria-label="'+t+' terkunci, fitur ReEngine"':""}>${lk?"🔒 ":""}${t}</button>`;
  }).join("");
  $("chipCommands").innerHTML=COMMANDS.map(t=>`<button class="chip" data-cmd="${t}">${t}</button>`).join("");
  $("chipHits").innerHTML=HITS.map(t=>`<button class="chip" data-hit="${t}">${t}</button>`).join("");
  $("chipEvents").querySelectorAll("[data-ev]").forEach(b=>b.onclick=()=>{
    const t=b.dataset.ev,v=$("chipValue").value.trim();
    openChipInfo("Event",t,t,v||EVENT_DEFAULT[t]||"10");
  });
  $("chipCommands").querySelectorAll("[data-cmd]").forEach(b=>b.onclick=()=>
    openChipInfo("setCommand · perintah status",b.dataset.cmd,"setCommand",b.dataset.cmd));
  $("chipHits").querySelectorAll("[data-hit]").forEach(b=>b.onclick=()=>
    openChipInfo("setAttackBox · varian hit",b.dataset.hit,"setAttackBox",b.dataset.hit));
}

/* ---------- Packing ---------- */
const packCanvas=$("packCanvas");
let packResult=null;   // {canvas,frames,placed,name,exportNames,engine}
let packDrawRaf=0;
function schedulePackDraw(){
  if(packDrawRaf)return;
  packDrawRaf=requestAnimationFrame(()=>{packDrawRaf=0;drawPackPreview()});
}
const packVp=makeViewport(packCanvas,()=>schedulePackDraw());

function collectPackItems(trim){
  /* Nama frame sama + ukuran + offset sama digabung satu entri atlas;
     nama sama tapi beda diberi nama unik __2 supaya offset tidak tertimpa. */
  const items=[],byKey=new Map(),used=new Set(),exportNames=new Map();
  let conflicts=0;
  for(const f of state.frames){
    const key=[f.name,f.w,f.h,f.offset.x,f.offset.y].join("|");
    let entry=byKey.get(key);
    if(!entry){
      let name=f.name;
      if(used.has(name)){
        conflicts++;
        const base=name.replace(/\.png$/i,"");let n=2;
        while(used.has(`${base}__${n}.png`))n++;
        name=`${base}__${n}.png`;
      }
      used.add(name);
      const t=trim?trimRect(f):{x:0,y:0,w:f.w,h:f.h};
      entry={name,frame:f,t,w:t.w,h:t.h};
      byKey.set(key,entry);items.push(entry);
    }
    exportNames.set(f.id,entry.name);
  }
  return{items,exportNames,conflicts};
}
/* MaxRects (best short side fit) — fallback JS bila native Rust tidak ada.
   Padding = jarak kosong antar frame dan tepi atlas. */
function maxRectsPack(items,binW,binH,pad,allowRot){
  let free=[{x:0,y:0,w:binW,h:binH}];
  const placed=[];
  const sorted=[...items].sort((a,b)=>Math.max(b.w,b.h)-Math.max(a.w,a.h)||b.w*b.h-a.w*a.h);
  for(const it of sorted){
    let best=null;
    for(const fr of free){
      const opts=[{rot:false,w:it.w,h:it.h}];
      if(allowRot&&it.w!==it.h)opts.push({rot:true,w:it.h,h:it.w});
      for(const o of opts){
        const iw=o.w+pad,ih=o.h+pad;
        if(iw>fr.w||ih>fr.h)continue;
        const sl=Math.min(fr.w-iw,fr.h-ih),ll=Math.max(fr.w-iw,fr.h-ih);
        if(!best||sl<best.sl||(sl===best.sl&&ll<best.ll))
          best={fr,rot:o.rot,w:o.w,h:o.h,iw,ih,sl,ll};
      }
    }
    if(!best)return null;
    const rect={x:best.fr.x,y:best.fr.y,w:best.iw,h:best.ih};
    placed.push({name:it.name,x:rect.x+pad,y:rect.y+pad,w:it.w,h:it.h,rotated:best.rot});
    const next=[];
    for(const fr of free){
      if(rect.x>=fr.x+fr.w||rect.x+rect.w<=fr.x||rect.y>=fr.y+fr.h||rect.y+rect.h<=fr.y){
        next.push(fr);continue}
      if(rect.x>fr.x)next.push({x:fr.x,y:fr.y,w:rect.x-fr.x,h:fr.h});
      if(rect.x+rect.w<fr.x+fr.w)next.push({x:rect.x+rect.w,y:fr.y,w:fr.x+fr.w-(rect.x+rect.w),h:fr.h});
      if(rect.y>fr.y)next.push({x:fr.x,y:fr.y,w:fr.w,h:rect.y-fr.y});
      if(rect.y+rect.h<fr.y+fr.h)next.push({x:fr.x,y:rect.y+rect.h,w:fr.w,h:fr.y+fr.h-(rect.y+rect.h)});
    }
    free=next.filter((a,i)=>a.w>0&&a.h>0&&!next.some((b,j)=>j!==i&&
      a.x>=b.x&&a.y>=b.y&&a.x+a.w<=b.x+b.w&&a.y+a.h<=b.y+b.h));
  }
  return placed;
}
/* Basic shelf: urut tinggi menurun, isi per baris. */
function shelfPack(items,binW,binH,pad,allowRot){
  const sorted=[...items].sort((a,b)=>Math.max(b.w,b.h)-Math.max(a.w,a.h));
  const placed=[];
  let x=pad,y=pad,rowH=0;
  for(const it of sorted){
    let w=it.w,h=it.h,rot=false;
    if(allowRot&&w>binW-2*pad&&h<=binW-2*pad){w=it.h;h=it.w;rot=true}
    if(x+w+pad>binW){x=pad;y+=rowH+pad;rowH=0}
    if(y+h+pad>binH||x+w+pad>binW)return null;
    placed.push({name:it.name,x,y,w:it.w,h:it.h,rotated:rot});
    x+=w+pad;rowH=Math.max(rowH,h);
  }
  return placed;
}
const nextPow2=n=>{let v=64;while(v<n)v*=2;return v};
function packJs(items,opts){
  const pad=opts.padding,maxSize=opts.maxSize;
  const area=items.reduce((s,it)=>(it.w+pad)*(it.h+pad),0)+pad*pad;
  const side=Math.min(maxSize,Math.max(64,Math.ceil(Math.sqrt(area)*1.12)));
  const cand=[],seen=new Set();
  const add=(w,h)=>{w=Math.min(maxSize,w);h=Math.min(maxSize,h);
    const k=w+"x"+h;if(!seen.has(k)){seen.add(k);cand.push([w,h])}};
  let w=opts.pot?nextPow2(side):Math.ceil(side/16)*16;
  add(w,w);
  while(w<maxSize){w=opts.pot?w*2:Math.min(maxSize,Math.ceil(w*1.5/16)*16);add(w,w)}
  add(maxSize,maxSize);
  for(const[w0,h0]of[...cand]){add(w0*2,h0);add(w0,h0*2)}
  cand.sort((a,b)=>a[0]*a[1]-b[0]*b[1]);
  const packer=opts.algorithm==="basic"?shelfPack:maxRectsPack;
  for(const[binW,binH]of cand){
    const placed=packer(items,binW,binH,pad,opts.allowRotate);
    if(!placed)continue;
    let usedW=0,usedH=0;
    for(const p of placed){
      usedW=Math.max(usedW,p.x+(p.rotated?p.h:p.w)+pad);
      usedH=Math.max(usedH,p.y+(p.rotated?p.w:p.h)+pad);
    }
    const W=opts.pot?nextPow2(usedW):usedW,H=opts.pot?nextPow2(usedH):usedH;
    if(W>maxSize||H>maxSize)continue;
    return{width:W,height:H,placements:placed};
  }
  return null;
}
function packNative(items,opts){
  const native=window.SpriteToolNative;
  if(!native||typeof native.packJson!=="function")return null;
  try{
    const input=JSON.stringify({
      frames:items.map(it=>({name:it.name,w:it.w,h:it.h})),
      padding:opts.padding,maxSize:opts.maxSize,
      allowRotate:opts.allowRotate,pot:opts.pot,algorithm:opts.algorithm});
    const out=JSON.parse(native.packJson(input));
    if(!out||!out.width||!Array.isArray(out.placements)||out.placements.length!==items.length)
      return null;
    return out;
  }catch(_){return null}
}
function buildPlist(frames,textureName,W,H){
  let s='<?xml version="1.0" encoding="UTF-8"?>\n'+
    '<!DOCTYPE plist PUBLIC "-//Apple Computer//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n'+
    '<plist version="1.0">\n    <dict>\n        <key>frames</key>\n        <dict>\n';
  for(const[n,f]of Object.entries(frames)){
    s+=`            <key>${esc(n)}</key>\n            <dict>\n`+
      `                <key>frame</key>\n                <string>{{${f.x},${f.y}},{${f.w},${f.h}}}</string>\n`+
      `                <key>offset</key>\n                <string>{${fmtN(f.ox)},${fmtN(f.oy)}}</string>\n`+
      `                <key>rotated</key>\n                <${f.rot?"true":"false"}/>\n`+
      `                <key>sourceColorRect</key>\n                <string>{{${f.scrx},${f.scry}},{${f.w},${f.h}}}</string>\n`+
      `                <key>sourceSize</key>\n                <string>{${f.ssw},${f.ssh}}</string>\n`+
      `            </dict>\n`;
  }
  s+='        </dict>\n        <key>metadata</key>\n        <dict>\n'+
    '            <key>format</key>\n            <integer>2</integer>\n'+
    `            <key>size</key>\n            <string>{${W},${H}}</string>\n`+
    `            <key>textureFileName</key>\n            <string>${esc(textureName)}</string>\n`+
    '        </dict>\n    </dict>\n</plist>\n';
  return s;
}
function quantize(canvas,mode){
  if(mode==="RGBA8888")return;
  const g=canvas.getContext("2d",{willReadFrequently:true});
  const img=g.getImageData(0,0,canvas.width,canvas.height),d=img.data;
  if(mode==="RGBA4444"){
    for(let i=0;i<d.length;i++)
      d[i]=Math.round((d[i]>>4)*255/15);
  }else if(mode==="RGB565"){
    for(let i=0;i<d.length;i+=4){
      d[i]=Math.round((d[i]>>3)*255/31);
      d[i+1]=Math.round((d[i+1]>>2)*255/63);
      d[i+2]=Math.round((d[i+2]>>3)*255/31);
      d[i+3]=d[i+3]<128?0:255;
    }
  }
  g.putImageData(img,0,0);
}
function packOptions(){
  return{
    padding:clamp(Math.floor(+$("packPad").value)||0,0,64),
    maxSize:+$("packMax").value||2048,
    allowRotate:$("tglRot").checked,
    pot:$("tglPot").checked,
    algorithm:$("packAlgo").value==="basic"?"basic":"maxrects",
    trim:$("tglTrim").checked,
    color:$("packColor").value,
  };
}
function atlasName(){
  const raw=(state.name||"Karakter").trim();
  return raw.replace(/[\\/:*?"<>|]/g,"_").replace(/\.+$/,"")||"Karakter";
}
function computePack(fit=true){
  const name=atlasName(),opts=packOptions();
  $("exportNames").textContent=`${name}.png · ${name}.plist · ${name}.xml`;
  if(!state.frames.length){packResult=null;drawPackPreview();return null}
  const{items,exportNames,conflicts}=collectPackItems(opts.trim);
  let packed=packNative(items,opts),engine="Rust native";
  if(!packed){packed=packJs(items,opts);engine="JS fallback"}
  if(!packed){
    packResult=null;
    $("packInfo").textContent=`Atlas tidak muat di maks ${opts.maxSize}px — naikkan ukuran maks / kurangi padding`;
    drawPackPreview();return null;
  }
  const byName=new Map(items.map(it=>[it.name,it]));
  const cv=makeCanvas(packed.width,packed.height),g=cv.getContext("2d");
  const frames={},placed=[];
  for(const p of packed.placements){
    const it=byName.get(p.name);if(!it)continue;
    const f=it.frame,t=it.t,rot=!!p.rotated;
    if(rot){ // simpan terputar 90° searah jarum jam, seperti plist Cocos
      g.save();g.translate(p.x+t.h,p.y);g.rotate(Math.PI/2);
      g.drawImage(f.canvas,t.x,t.y,t.w,t.h,0,0,t.w,t.h);g.restore();
    }else g.drawImage(f.canvas,t.x,t.y,t.w,t.h,p.x,p.y,t.w,t.h);
    frames[p.name]={x:p.x,y:p.y,w:t.w,h:t.h,rot,
      // offset plist = geseran trim + offset authored hasil ukur frame ini
      ox:r2((t.x+t.w/2-f.w/2)+f.offset.x),
      oy:r2((-(t.y+t.h/2-f.h/2))+f.offset.y),
      scrx:t.x,scry:t.y,ssw:f.w,ssh:f.h};
    placed.push({name:p.name,x:p.x,y:p.y,w:rot?t.h:t.w,h:rot?t.w:t.h});
  }
  quantize(cv,opts.color);
  // Preview terpisah maks 1024px: pinch tidak me-raster atlas penuh tiap gerakan.
  const pScale=Math.min(1,1024/Math.max(packed.width,packed.height));
  const preview=pScale<1?makeCanvas(Math.round(packed.width*pScale),Math.round(packed.height*pScale)):cv;
  if(preview!==cv)preview.getContext("2d").drawImage(cv,0,0,preview.width,preview.height);
  packResult={canvas:cv,preview,previewScale:pScale,frames,placed,name,exportNames,engine,conflicts,
    plist:buildPlist(frames,name+".png",packed.width,packed.height),
    xml:genXml(exportNames,name),color:opts.color};
  $("packInfo").textContent=
    `${name}.png · ${packed.width}×${packed.height} · ${items.length} frame · ${opts.color} · ${engine}`+
    (conflicts?` · ${conflicts} nama bentrok → __2`:"");
  if(fit)packVp.fit(packed.width,packed.height,18);
  drawPackPreview();
  return packResult;
}
function drawPackPreview(){
  const{w,h,dpr}=sizeCanvas(packCanvas),g=packCanvas.getContext("2d");
  if(w<10||h<10)return;
  g.setTransform(dpr,0,0,dpr,0,0);
  drawChecker(g,w,h);
  if(!packResult){
    if(state.frames.length)return;
    g.fillStyle="#888";g.font="15px system-ui";g.textAlign="center";
    g.fillText("Belum ada frame untuk di-pack",w/2,h/2);
    $("packInfo").textContent="—";return;
  }
  const s=packVp.scale,ps=packResult.previewScale||1;
  g.save();g.translate(packVp.tx,packVp.ty);g.scale(s,s);
  g.imageSmoothingEnabled=s<2;
  g.drawImage(packResult.preview||packResult.canvas,0,0,
    packResult.canvas.width,packResult.canvas.height);
  g.strokeStyle="rgba(0,105,109,.65)";g.lineWidth=1.2/s;
  g.beginPath();
  for(const p of packResult.placed)g.rect(p.x,p.y,p.w,p.h);
  g.stroke();
  g.restore();
}
(function bindPackPointer(){
  let last=null;
  packCanvas.addEventListener("pointerdown",e=>{
    try{packCanvas.setPointerCapture(e.pointerId)}catch(_){}
    packVp.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(packVp.pointers.size===2){
      const[a,b]=[...packVp.pointers.values()];
      packVp.pinch={d:Math.hypot(a.x-b.x,a.y-b.y),cx:(a.x+b.x)/2,cy:(a.y+b.y)/2};
      last=null;
    }else last={x:e.clientX,y:e.clientY};
  });
  packCanvas.addEventListener("pointermove",e=>{
    if(!packVp.pointers.has(e.pointerId))return;
    packVp.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(packVp.pointers.size===2&&packVp.pinch){
      const[a,b]=[...packVp.pointers.values()];
      const d=Math.hypot(a.x-b.x,a.y-b.y),cx=(a.x+b.x)/2,cy=(a.y+b.y)/2;
      if(d>0&&packVp.pinch.d>0){
        packVp.tx+=cx-packVp.pinch.cx;packVp.ty+=cy-packVp.pinch.cy;
        packVp.zoomAt(cx,cy,d/packVp.pinch.d); // zoomAt menjadwalkan 1x draw via rAF
      }
      packVp.pinch={d:Math.max(d,1),cx,cy};
    }else if(last){
      packVp.tx+=e.clientX-last.x;packVp.ty+=e.clientY-last.y;
      last={x:e.clientX,y:e.clientY};schedulePackDraw();
    }
  });
  const up=e=>{packVp.pointers.delete(e.pointerId);
    if(packVp.pointers.size<2)packVp.pinch=null;last=null};
  packCanvas.addEventListener("pointerup",up);
  packCanvas.addEventListener("pointercancel",up);
})();

/* ---------- ZIP writer (store) + export ---------- */
const CRC_T=(()=>{const t=[];for(let n=0;n<256;n++){let c=n;
  for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(u8){let c=0xFFFFFFFF;for(const b of u8)c=CRC_T[(c^b)&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}
function makeZip(files){ // [{name,data:Uint8Array}] tepat isi yang diberikan
  const enc=new TextEncoder(),chunks=[],central=[];
  let off=0;
  for(const f of files){
    const nb=enc.encode(f.name),crc=crc32(f.data),size=f.data.length;
    const lh=new DataView(new ArrayBuffer(30));
    lh.setUint32(0,0x04034b50,true);lh.setUint16(4,20,true);lh.setUint16(6,0x0800,true);
    lh.setUint32(14,crc,true);lh.setUint32(18,size,true);lh.setUint32(22,size,true);
    lh.setUint16(26,nb.length,true);
    chunks.push(new Uint8Array(lh.buffer),nb,f.data);
    const ch=new DataView(new ArrayBuffer(46));
    ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);
    ch.setUint16(8,0x0800,true);ch.setUint32(16,crc,true);
    ch.setUint32(20,size,true);ch.setUint32(24,size,true);
    ch.setUint16(28,nb.length,true);ch.setUint32(42,off,true);
    central.push(new Uint8Array(ch.buffer),nb);
    off+=30+nb.length+size;
  }
  const centralSize=central.reduce((s,c)=>s+c.length,0);
  const eo=new DataView(new ArrayBuffer(22));
  eo.setUint32(0,0x06054b50,true);
  eo.setUint16(8,files.length,true);eo.setUint16(10,files.length,true);
  eo.setUint32(12,centralSize,true);eo.setUint32(16,off,true);
  return new Blob([...chunks,...central,new Uint8Array(eo.buffer)],{type:"application/zip"});
}
function blobToBase64(blob){
  return new Promise((res,rej)=>{
    const r=new FileReader();
    r.onload=()=>res(String(r.result).split(",")[1]||"");
    r.onerror=rej;r.readAsDataURL(blob);
  });
}
async function exportZip(){
  const pk=computePack(false);
  if(!pk){toast("Tidak ada yang bisa di-export — periksa frame / ukuran atlas maks.");return}
  const pngBlob=await new Promise(r=>pk.canvas.toBlob(r,"image/png"));
  const enc=new TextEncoder();
  const files=[
    {name:pk.name+".png",data:new Uint8Array(await pngBlob.arrayBuffer())},
    {name:pk.name+".plist",data:enc.encode(pk.plist)},
    {name:pk.name+".xml",data:enc.encode(pk.xml)},
  ];
  const zip=makeZip(files),zipName=pk.name+"_sprite.zip";
  const lockedN=lockedReEventCount();
  if(lockedN)toast(`🔒 ${lockedN} event ReEngine (fpsTarget/setMonGo/setCinematic) tidak ikut export — fitur terkunci, data project tetap utuh.`,6000);
  const native=window.SpriteToolNative;
  if(native&&typeof native.saveBase64==="function"){
    native.saveBase64(zipName,await blobToBase64(zip));
    toast(`Tersimpan ke Download/SpriteTool/${zipName} (3 file: png+plist+xml)`,4500);
  }else{
    const a=document.createElement("a");
    a.href=URL.createObjectURL(zip);a.download=zipName;a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),4000);
    toast(`ZIP didownload: ${zipName} (3 file: png+plist+xml)`,4500);
  }
}


/* ---------- project .stprj + auto-save (IndexedDB) ----------
   .stprj = ZIP berisi project.json + frames/NNNN.png (gambar asli tiap frame,
   kategori, offset, event, actions/hitbox XML, pengaturan pack). */
function resetActions(){
  for(const c of CATS)state.actions[c]={...(DATE_DEFAULTS[c]||{})};
  state.fpsTargets={};
}
function packSettings(){
  return{name:state.name,padding:$("packPad").value,maxSize:$("packMax").value,
    algo:$("packAlgo").value,coder:$("packCoder").value,color:$("packColor").value,
    trim:$("tglTrim").checked,rot:$("tglRot").checked,pot:$("tglPot").checked};
}
function applyPackSettings(pk){
  if(!pk)return;
  if(pk.name&&!state.name)state.name=pk.name;
  if(pk.padding!=null)$("packPad").value=pk.padding;
  if(pk.maxSize!=null)$("packMax").value=pk.maxSize;
  if(pk.algo)$("packAlgo").value=pk.algo;
  if(pk.coder)$("packCoder").value=pk.coder;
  if(pk.color)$("packColor").value=pk.color;
  $("tglTrim").checked=pk.trim!==false;
  $("tglRot").checked=pk.rot!==false;
  $("tglPot").checked=!!pk.pot;
}
async function framePngBytes(f){
  if(!f._pngBytes){
    const blob=await new Promise(r=>f.canvas.toBlob(r,"image/png"));
    f._pngBytes=new Uint8Array(await blob.arrayBuffer());
  }
  return f._pngBytes;
}
async function serializeProject(){
  const cur=curFrame();
  const meta={format:"SpriteToolProject",version:1,name:state.name,
    curCat:state.curCat,curFrameIndex:cur?state.frames.indexOf(cur):-1,
    openCats:[...state.openCats],
    checkedIndexes:state.frames.map((f,i)=>state.checked.has(f.id)?i:-1).filter(i=>i>=0),
    actions:state.actions,fpsTargets:state.fpsTargets,
    pack:packSettings(),shadowOffset:state.shadowOffset,
    frames:state.frames.map((f,i)=>({file:`frames/${String(i+1).padStart(4,"0")}.png`,
      name:f.name,cat:f.cat,w:f.w,h:f.h,offset:f.offset,events:f.events}))};
  const enc=new TextEncoder();
  const files=[{name:"project.json",data:enc.encode(JSON.stringify(meta))}];
  for(let i=0;i<state.frames.length;i++)
    files.push({name:meta.frames[i].file,data:await framePngBytes(state.frames[i])});
  return makeZip(files);
}
async function loadProjectBlob(blob,opts){
  const pending=opts&&opts.undoLabel?snapshot(opts.undoLabel):null;
  const entries=await unzipEntries(await blob.arrayBuffer());
  const metaEntry=entries.find(e=>e.name==="project.json");
  if(!metaEntry)throw new Error("bukan file .stprj SpriteTool (project.json tidak ada)");
  const meta=JSON.parse(new TextDecoder().decode(metaEntry.data));
  if(meta.format!=="SpriteToolProject"||!Array.isArray(meta.frames))
    throw new Error("format .stprj tidak dikenal");
  const byName=new Map(entries.map(e=>[e.name,e.data]));
  state.frames=[];state.checked.clear();state.openCats=new Set(meta.openCats||[]);
  resetActions();
  if(meta.actions)for(const c of CATS)
    if(meta.actions[c])state.actions[c]={...state.actions[c],...meta.actions[c]};
  if(meta.fpsTargets&&typeof meta.fpsTargets==="object")
    for(const[k,v]of Object.entries(meta.fpsTargets)){
      const n=parseFpsTarget(v);if(n!=null)state.fpsTargets[k]=n;
    }
  state.name=meta.name||"";
  for(const mf of meta.frames){
    const data=byName.get(mf.file);
    if(!data)continue;
    const canvas=await blobToCanvas(new Blob([data],{type:"image/png"}));
    addFrame(mf.name,CATS.includes(mf.cat)?mf.cat:detectCategory(mf.name),canvas,
      mf.offset,mf.events||[]);
  }
  sortFrames();
  // Project lama: fpsTarget yang tersimpan sebagai event per frame
  // diangkat jadi setelan per action supaya tidak dobel/hilang.
  for(const c of CATS)setFpsTargetForCat(c,fpsTargetOfCat(c));
  state.curCat=CATS.includes(meta.curCat)?meta.curCat:(state.frames[0]?.cat||"Idle");
  const idx=clamp(meta.curFrameIndex??0,0,Math.max(0,state.frames.length-1));
  state.curFrameId=state.frames[idx]?.id??null;
  if(state.curFrameId!=null)state.curCat=state.frames[idx].cat;
  for(const i of meta.checkedIndexes||[])
    if(state.frames[i])state.checked.add(state.frames[i].id);
  if(!state.openCats.size&&state.frames.length)state.openCats.add(state.curCat);
  state.shadowOffset=!!meta.shadowOffset;
  applyPackSettings(meta.pack);
  
  packResult=null;edFitPending=true;
  if(pending)commitUndo(pending);
  renderAll();$("xmlText").value=genXml();
  markDirty();
  return meta;
}
function idbOpen(){
  return new Promise((res,rej)=>{
    const rq=indexedDB.open("spritetool",1);
    rq.onupgradeneeded=()=>rq.result.createObjectStore("kv");
    rq.onsuccess=()=>res(rq.result);
    rq.onerror=()=>rej(rq.error);
  });
}
async function idbOp(mode,fn){
  const db=await idbOpen();
  return new Promise((res,rej)=>{
    const tx=db.transaction("kv",mode),store=tx.objectStore("kv");
    const rq=fn(store);
    rq.onsuccess=()=>res(rq.result);
    rq.onerror=()=>rej(rq.error);
    tx.oncomplete=()=>db.close();
  });
}
const idbGet=key=>idbOp("readonly",s=>s.get(key));
const idbPut=(key,val)=>idbOp("readwrite",s=>s.put(val,key));
const idbDel=key=>idbOp("readwrite",s=>s.delete(key));
let autosaveTimer=null,autosaveBusy=false,autosaveQueued=false;
function setAutosaveStatus(msg){const el=$("autosaveStatus");if(el)el.textContent=msg}
function markDirty(){
  if(!state.frames.length)return;
  setAutosaveStatus("Auto-save aktif — menyimpan…");
  clearTimeout(autosaveTimer);
  autosaveTimer=setTimeout(()=>saveAutosaveNow().catch(()=>{}),700);
}
async function saveAutosaveNow(){
  if(!state.frames.length)return false;
  if(autosaveBusy){autosaveQueued=true;return false}
  autosaveBusy=true;
  try{
    const blob=await serializeProject();
    await idbPut("autosave",await blob.arrayBuffer());
    const t=new Date().toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit",second:"2-digit"});
    setAutosaveStatus(`Auto-save aktif — tersimpan ${t}.`);
    return true;
  }catch(err){
    setAutosaveStatus("Auto-save gagal: "+err.message);
    throw err;
  }finally{
    autosaveBusy=false;
    if(autosaveQueued){autosaveQueued=false;markDirty()}
  }
}
async function restoreAutosave(){
  const buf=await idbGet("autosave");
  if(!buf){setAutosaveStatus("Auto-save aktif — belum ada project.");return false}
  await loadProjectBlob(new Blob([buf],{type:"application/zip"}));
  setAutosaveStatus("Auto-save aktif — project terakhir dipulihkan.");
  toast("Project terakhir dipulihkan otomatis.",3600);
  return true;
}
async function saveProjectFile(){
  if(!state.frames.length){toast("Belum ada project untuk disimpan.");return}
  const blob=await serializeProject();
  const fileName=(atlasName()||"Karakter")+".stprj";
  const native=window.SpriteToolNative;
  if(native&&typeof native.saveBase64==="function"){
    native.saveBase64(fileName,await blobToBase64(blob));
    toast(`Project tersimpan ke Download/SpriteTool/${fileName}`,4500);
  }else{
    const a=document.createElement("a");
    a.href=URL.createObjectURL(blob);a.download=fileName;a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),4000);
    toast(`Project didownload: ${fileName}`,4500);
  }
}
async function deleteProject(){
  if(!state.frames.length)return false;
  if(!confirm(`Delete project "${state.name||"Tanpa nama"}" (${state.frames.length} frame)?\nAuto-save ikut dihapus. Masih bisa dibatalkan dengan tombol Undo.`))
    return false;
  pushUndo("Delete project");
  clearTimeout(autosaveTimer);
  state.frames=[];state.name="";state.checked.clear();state.openCats.clear();
  state.curCat="Idle";state.curFrameId=null;resetActions();state.shadowOffset=false;
  packResult=null;edFitPending=true;
  await idbDel("autosave").catch(()=>{});
  setAutosaveStatus("Auto-save aktif — belum ada project.");
  renderAll();$("xmlText").value=genXml();computePack(true);switchTab("sheet");
  toast("Project dihapus. Tombol Undo bisa memulihkannya.",3600);
  return true;
}
document.addEventListener("visibilitychange",()=>{
  if(document.visibilityState==="hidden"&&state.frames.length)
    saveAutosaveNow().catch(()=>{});
});
window.addEventListener("pagehide",()=>{
  if(state.frames.length)saveAutosaveNow().catch(()=>{});
});

/* ---------- tab + binding ---------- */
let curTab="sheet";
function switchTab(tab){
  curTab=tab;
  document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id==="view-"+tab));
  document.querySelectorAll("#tabbar button").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));
  if(tab!=="editor"&&document.body.classList.contains("fs-editor"))exitEditorFs();
  else if(tab!=="editor"&&dragTarget)exitDragMode();
  if(tab!=="anim")setPlaying(false);
  requestAnimationFrame(()=>{
    if(tab==="editor")renderEditor();
    if(tab==="anim"){renderAnimCats();renderTimeline();drawAnim()}
    if(tab==="xml"){renderXmlHead();$("xmlText").value=genXml()}
    if(tab==="pack")computePack(true);
    if(tab==="sheet")renderSheet();
  });
}
function renderAll(){
  renderSheet();renderEditor();renderAnimCats();renderTimeline();drawAnim();renderXmlHead();
}
function bind(){
  document.querySelectorAll("#tabbar button").forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));
  document.querySelectorAll("#themeSeg [data-theme-mode]").forEach(b=>
    b.onclick=()=>setThemeMode(b.dataset.themeMode));
  $("btnUndo").onclick=doUndo;
  $("btnRedo").onclick=doRedo;
  $("btnUndoPill").onclick=()=>{
    const a=$("undoActions"),open=a.hidden;
    a.hidden=!open;$("btnUndoPill").setAttribute("aria-expanded",String(open));
    $("undoBar").classList.toggle("open",open);
  };
  $("btnRename").onclick=()=>{
    const v=prompt("Nama karakter / project",state.name||"");
    if(v==null)return;
    const name=v.trim();if(!name)return;
    pushUndo("Rename project");state.name=name;
    renderSheet();computePack(false);markDirty();
    toast("Nama: "+name);
  };
  $("btnChipCancel").onclick=closeChipInfo;
  $("chipInfo").addEventListener("click",e=>{if(e.target.id==="chipInfo")closeChipInfo()});
  $("btnChipAdd").onclick=()=>{
    if(!pendingChip)return;
    const{type,value}=pendingChip;
    closeChipInfo();insertEvent(type,value);
  };
  $("btnXmlPrev").onclick=()=>stepXmlFrame(-1);
  $("btnXmlNext").onclick=()=>stepXmlFrame(1);
  // 9. fullscreen editor + D-Pad
  $("btnEdFullscreen").onclick=enterEditorFs;
  $("btnExitFs").onclick=exitEditorFs;
  document.querySelectorAll("#dpadTargets [data-dpad-target]").forEach(b=>
    b.onclick=()=>{
      const kind=b.dataset.dpadTarget;
      enterDragMode(kind==="hitbox"?{kind,edge:"tr"}:{kind});
    });
  $("btnImportZip").onclick=()=>$("fileZip").click();
  $("btnImportPng").onclick=()=>$("filePng").click();
  $("btnImportAtlas").onclick=()=>$("fileAtlas").click();
  $("btnOpenProject").onclick=()=>$("fileProject").click();
  $("btnSaveProject").onclick=()=>saveProjectFile().catch(err=>toast("Simpan .stprj gagal: "+err.message,5000));
  $("btnDeleteProject").onclick=()=>deleteProject().catch(err=>toast("Delete project gagal: "+err.message,5000));
  $("fileProject").onchange=async e=>{
    const f=e.target.files[0];e.target.value="";
    if(!f)return;
    if(state.frames.length&&!confirm("Buka project ini akan menggantikan project aktif. Lanjut?"))return;
    try{await loadProjectBlob(f,{undoLabel:"Buka project"});toast(`Project ${state.name||""} dibuka dari ${f.name} (${state.frames.length} frame).`,4500)}
    catch(err){toast("Buka .stprj gagal: "+err.message,5000)}
  };
  $("fileZip").onchange=async e=>{
    const f=e.target.files[0];e.target.value="";
    if(!f)return;
    try{await importZipFile(f)}catch(err){toast("Import ZIP gagal: "+err.message,5000)}
  };
  $("filePng").onchange=async e=>{
    const fs=[...e.target.files];e.target.value="";
    if(fs.length)try{await importPngFiles(fs)}catch(err){toast("Import PNG gagal: "+err.message,5000)}
  };
  $("fileAtlas").onchange=async e=>{
    const fs=[...e.target.files];e.target.value="";
    if(fs.length)try{await importAtlasFiles(fs)}catch(err){toast("Import atlas gagal: "+err.message,5000)}
  };
  $("localhostToggle").onchange=e=>{
    state.localhost=e.target.checked;
    const native=window.SpriteToolNative;
    let note="";
    if(native&&typeof native.setLocalhost==="function"){
      try{native.setLocalhost(state.localhost)}catch(err){note=" · native error: "+err.message}
    }else note=" · native tidak tersedia (browser), server tidak benar-benar jalan";
    $("localhostDot").classList.toggle("on",state.localhost);
    $("localhostStatus").textContent=
      `127.0.0.1:8765 · ${state.localhost?"jalan":"mati"}${note}`;
    toast(state.localhost?"Localhost mode nyala di 127.0.0.1:8765":"Localhost mode mati");
  };
  // editor panel
  $("tglMeasure").onchange=drawEditor;
  $("tglShadow").onchange=e=>{state.shadowOffset=e.target.checked;
    renderEditor();markDirty()};
  $("tglHitbox").onchange=()=>{drawEditor();
    $("hbRow").style.display=$("tglHitbox").checked?"":"none"};
  $("offAxisInput").oninput=e=>{
    const f=curFrame();if(!f)return;
    pushUndoOnce("offAxis","Ubah Sumbu "+f.name);
    setOffsetFromMeasure(f,parseFloat(e.target.value)||0,feetOf(f));onOffsetChanged()};
  $("offFeetInput").oninput=e=>{
    const f=curFrame();if(!f)return;
    pushUndoOnce("offFeet","Ubah Kaki "+f.name);
    setOffsetFromMeasure(f,axisOf(f),f.h-(parseFloat(e.target.value)||0));onOffsetChanged()};
  $("hbX").oninput=e=>{const f=curFrame();if(f){
    pushUndoOnce("hbX:"+f.cat,"attackRangeX "+f.cat);
    state.actions[f.cat].attackRangeX=e.target.value;drawEditor();updateHbLabel(f);markDirty()}};
  $("hbY").oninput=e=>{const f=curFrame();if(f){
    pushUndoOnce("hbY:"+f.cat,"attackRangeY "+f.cat);
    state.actions[f.cat].attackRangeY=e.target.value;drawEditor();updateHbLabel(f);markDirty()}};
  for(const id of["offAxisInput","offFeetInput","hbX","hbY"])
    $(id).addEventListener("blur",endUndoSession);
  $("chkAll").onchange=e=>{
    const f=curFrame();if(!f)return;
    for(const x of framesOf(f.cat))if(x.id!==f.id)
      e.target.checked?state.checked.add(x.id):state.checked.delete(x.id);
    renderEditor();
  };
  $("btnApplyOffset").onclick=()=>{
    const f=curFrame();if(!f)return;
    if(!state.checked.size){toast("Centang dulu frame tujuan di daftar.");return}
    pushUndo("Terapkan offset ke frame tercentang");
    const n=applyOffsetToChecked(f);
    state.checked.clear();$("chkAll").checked=false;renderEditor();
    toast(`Offset {${fmtN(f.offset.x)}, ${fmtN(f.offset.y)}} diterapkan ke ${n} frame — data, panel, dan pack ikut berubah.`,4500);
  };
  const stepFrame=d=>{
    const f=curFrame();if(!f)return;
    const fs=framesOf(f.cat),i=fs.findIndex(x=>x.id===f.id);
    const nx=fs[(i+d+fs.length)%fs.length];
    if(nx)selectFrame(nx.id);
  };
  $("btnPrevFrame").onclick=()=>stepFrame(-1);
  $("btnNextFrame").onclick=()=>stepFrame(1);
  $("edFrameSlider").oninput=e=>{
    const f=curFrame();if(!f)return;
    const nx=framesOf(f.cat)[+e.target.value];
    if(nx&&nx.id!==f.id)selectFrame(nx.id);
  };
  // animasi
  $("btnPlay").onclick=()=>setPlaying(!anim.playing);
  $("fpsRange").oninput=e=>{
    const v=parseFpsTarget(e.target.value);
    anim.fpsOverride=(v!=null&&v!==animBaseFps())?v:null;
    syncAnimFpsUI();
  };
  $("btnFpsReset").onclick=()=>{
    anim.fpsOverride=null;anim.acc=0;syncAnimFpsUI();drawAnim();
  };
  $("scrub").oninput=e=>{anim.idx=+e.target.value;syncAnimFrame();drawAnim();renderTimeline()};
  // xml
  $("btnFpsSet").onclick=()=>{
    if(reLocked()){toast("🔒 fpsTarget: "+RE_LOCK_MSG,5000);return}
    const f=curFrame();if(!f){toast("Belum ada frame aktif.");return}
    const raw=$("fpsTargetInput").value.trim(),n=parseFpsTarget(raw);
    if(n==null){
      toast(`fpsTarget "${raw}" tidak valid — isi angka fps ${FPS_MIN}–${FPS_MAX} (mis. 15), atau Hapus untuk bawaan ${FPS_DEFAULT} fps. Tidak ada yang diubah.`,5000);
      return;
    }
    pushUndo(`Set fpsTarget ${actionKeyForCat(f.cat)} = ${fmtN(n)} fps`);
    setFpsTargetForCat(f.cat,n);
    $("xmlText").value=genXml();markDirty();renderXmlHead();drawAnim();
    toast(`fpsTarget ${actionKeyForCat(f.cat)} = ${fmtN(n)} fps (per action)`);
  };
  $("btnFpsClear").onclick=()=>{
    const f=curFrame();if(!f){toast("Belum ada frame aktif.");return}
    if(fpsTargetOfCat(f.cat)==null){
      toast(`${actionKeyForCat(f.cat)} memang tidak punya fpsTarget — sudah bawaan ${FPS_DEFAULT} fps.`);
      return;
    }
    pushUndo(`Hapus fpsTarget ${actionKeyForCat(f.cat)}`);
    setFpsTargetForCat(f.cat,null);
    $("xmlText").value=genXml();markDirty();renderXmlHead();drawAnim();
    toast(`fpsTarget ${actionKeyForCat(f.cat)} dihapus — kembali bawaan ${FPS_DEFAULT} fps, tidak ditulis ke XML.`);
  };
  $("btnXmlRegen").onclick=()=>{$("xmlText").value=genXml();toast("XML dihasilkan ulang dari data.")};
  $("btnXmlApply").onclick=()=>{
    const pending=snapshot("Terapkan XML ke data");
    try{
      const n=applyXmlText($("xmlText").value);
      commitUndo(pending);
      renderXmlHead();renderEditor();drawAnim();markDirty();
      const sn=applyXmlText.lastStrippedRe||0;
      toast(sn?`XML diterapkan (${n} frame). 🔒 ${sn} event ReEngine dilewati karena terkunci.`
              :`XML diterapkan ke data (${n} frame).`,sn?6000:4000);
    }catch(err){toast("Gagal menerapkan XML: "+err.message,5000)}
  };
  // pack
  let packTimer=null;
  const repack=()=>{clearTimeout(packTimer);packTimer=setTimeout(()=>computePack(false),160);markDirty()};
  for(const id of["packPad","packMax","packAlgo","packCoder","packColor",
                  "tglTrim","tglRot","tglPot"])
    $(id).addEventListener("input",repack);
  $("btnPackRefresh").onclick=()=>computePack(true);
  $("btnExport").onclick=()=>exportZip().catch(err=>toast("Export gagal: "+err.message,5000));
  window.addEventListener("resize",()=>{
    if(curTab==="editor")drawEditor();
    if(curTab==="anim")drawAnim();
    if(curTab==="pack")drawPackPreview();
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change",applyTheme);
}

captureNativeVars();
bind();
applyTheme();
syncUndoBar();
renderChips();
renderAll();
$("xmlText").value=genXml();
computePack(true);
detectReEngine();
restoreAutosave().catch(()=>{});

/* Back system: fullscreen/popup/drag ditutup dulu; selain itu Java
   meminta sentuhan kedua untuk keluar. */
window.__stBack=()=>{
  if(document.body.classList.contains("fs-editor")){exitEditorFs();return"handled"}
  if(!$("chipInfo").hidden){closeChipInfo();return"handled"}
  if(dragTarget){exitDragMode();return"handled"}
  if(!$("undoActions").hidden){$("btnUndoPill").click();return"handled"}
  return"confirm";
};
window.__stBackToast=()=>toast("Sentuh Back sekali lagi untuk keluar",2000);

/* Hook uji (localhost / headless): tidak dipakai UI. */
window.__SpriteToolTest={state,detectCategory,unzipEntries,makeZip,parsePlist,sliceAtlas,
  genXml,applyXmlText,packJs,computePack,applyOffsetToChecked,selectFrame,switchTab,
  insertEvent,edVp,packVp,hitboxRect,EVENTS,COMMANDS,HITS,HELP,axisOf,feetOf,curFrame,framesOf,
  serializeProject,loadProjectBlob,deleteProject,saveAutosaveNow,restoreAutosave,addFrame,markDirty,
  drawAnim,animBounds,shadowGeom:()=>lastShadowGeom,BASE_ACTIONS,animGeom:()=>lastAnimGeom,anim,
  animView,animZoomAt,resetAnimZoom,
  undoStack,redoStack,doUndo,doRedo,pushUndo,
  themeMode,setThemeMode,applyTheme,effectiveDark:()=>effectiveDark,
  openChipInfo,closeChipInfo,pendingChip:()=>pendingChip,
  enterEditorFs,exitEditorFs,moveDragTarget,enterDragMode,exitDragMode,
  renderAll,renderEditor,renderXmlHead,stepXmlFrame,
  parseFpsTarget,fpsTargetOfCat,baseFpsOfCat,setFpsTargetForCat,
  REENGINE_EVENTS,isReEvent,reLocked,detectReEngine,lockedReEventCount,
  animEffectiveFps,animBaseFps,syncAnimFpsUI,FPS_DEFAULT,setPlaying};
