var U=null, TX=[], G=[];
var view="home", P={};
var st={
  type:"out",
  per:"Semua",
  hide:true,
  pin:"",
  err:"",
  okMsg:"",
  fieldErr:{},
  showPw:false,
  avatar:"",
  avatarPreset:"👤"
};
var TODAY=new Date();
var ICON_IMG={
  home:"gambar/beranda.png",
  hist:"gambar/laporan.png",
  goal:"gambar/target.png",
  prof:"gambar/profile.png",
  add:"gambar/catat.png"
};
var CAT={
  out:{"Makan / minum":"☕","Transportasi":"🚗","Kost-an / belanja":ICON_IMG.add,"Pendidikan":"🎓","Lainnya":"🪙"},
  in:{"Beasiswa":"⬆️","Uang Bulanan":"🎓","Lainnya":"🪙"}
};
var COL=["#16a34a","#dc2626","#2563eb","#f97316","#a855f7"];
var AVATAR_PRESETS=["👤","🎓","🧑‍💻","🦊","🐼","🌟"];

function iconImg(src,alt,cls,size){
  var s=size||20;
  var c=cls?' class="'+cls+'"':"";
  return '<img src="'+src+'" alt="'+(alt||"")+'"'+c+' style="width:'+s+'px;height:'+s+'px;object-fit:contain;display:inline-block;vertical-align:middle">';
}

function renderCatIcon(val,alt){
  if(typeof val==="string"&&val.indexOf("gambar/")===0){
    return iconImg(val,alt,"cat-icon",20);
  }
  return val||"🪙";
}

function pkey(){return "mm_profile_"+((U&&U.email)||"")}

function loadLocalProfile(){
  try{
    var raw=localStorage.getItem(pkey());
    if(raw){
      var parsed=JSON.parse(raw);
      if(parsed.avatar)st.avatar=parsed.avatar;
      if(parsed.avatarPreset)st.avatarPreset=parsed.avatarPreset;
    }
  }catch(e){}
}

function saveLocalProfile(extra){
  try{
    var prev=JSON.parse(localStorage.getItem(pkey())||"{}");
    var next=Object.assign({},prev,extra||{},{avatar:st.avatar,avatarPreset:st.avatarPreset});
    localStorage.setItem(pkey(),JSON.stringify(next));
  }catch(e){}
}

function load(){
  return Promise.all([api("tx_list"),api("goals")]).then(function(r){
    TX=r[0].map(function(x){x.amount=+x.amount;return x});
    G=r[1].map(function(g){g.target=+g.target;g.saved=g.hist.reduce(function(a,h){return a+ +h.amount},0);return g});
  });
}

function after(u){
  U=u;
  loadLocalProfile();
  return load().then(function(){go("home")});
}
function fail(e){st.err=e.error||"Terjadi kesalahan.";render()}
function rp(n){return "Rp "+Math.round(n).toLocaleString("id-ID")}
function go(v,p){
  view=v;P=p||{};
  st.err="";st.okMsg="";st.fieldErr={};st.pin="";st.showPw=false;
  closeModal();render();
}

function togglePasswordVisibility(inputIds,btnId){
  st.showPw=!st.showPw;
  var nextType=st.showPw?"text":"password";
  inputIds.forEach(function(id){
    var el=document.getElementById(id);
    if(el)el.type=nextType;
  });
  var btn=document.getElementById(btnId);
  if(btn){
    btn.textContent=st.showPw?"Sembunyikan password":"Lihat / sembunyikan password";
  }
}

function dt(s){return new Date(String(s).slice(0,10)+"T12:00:00")}
function days(s){return Math.floor((TODAY-dt(s))/864e5)}
function fmtD(s){return dt(s).toLocaleDateString("id-ID",{day:"numeric",month:"short",year:"numeric"})}
function sumT(t,f){return TX.filter(function(x){return x.type==t&&(!f||f(x))}).reduce(function(a,x){return a+x.amount},0)}
function hdr(t,to){return '<div class="hd"><button class="back" aria-label="Kembali" onclick="go(\''+to+'\',P)">←</button><h2>'+t+'</h2></div>'}

function renderAvatar(sizePx){
  var s=sizePx||58;
  var inner=st.avatar
    ?'<img src="'+st.avatar+'" alt="Foto profil">'
    :'<span>'+(st.avatarPreset||"👤")+'</span>';
  return '<div class="avatar-box" style="width:'+s+'px;height:'+s+'px;font-size:'+Math.round(s*0.48)+'px">'+inner+'</div>';
}

var NAV_ITEMS=[
  ["home",ICON_IMG.home,"Beranda"],
  ["hist",ICON_IMG.hist,"Riwayat"],
  ["add",ICON_IMG.add,"+ Transaksi"],
  ["goal",ICON_IMG.goal,"Target"],
  ["prof",ICON_IMG.prof,"Profil"]
];

function navMobile(){
  return '<nav class="nav-mobile" aria-label="Navigasi bawah">'+
    [
      ["home",ICON_IMG.home,"BERANDA"],
      ["hist",ICON_IMG.hist,"Riwayat"],
      ["add"],
      ["goal",ICON_IMG.goal,"Target"],
      ["prof",ICON_IMG.prof,"Profil"]
    ].map(function(i){
      if(i[0]=="add")return '<button class="plus" aria-label="Tambah transaksi" onclick="go(\'add\')">+</button>';
      var act=view===i[0]?" active":"";
      return '<button class="'+act+'" onclick="go(\''+i[0]+'\')"><span>'+iconImg(i[1],i[2],"nav-icon",20)+'</span>'+i[2]+'</button>';
    }).join("")+
  '</nav>';
}

function navDesktop(){
  return '<aside class="sidebar-desktop" aria-label="Menu samping">'+
    '<div class="sidebar-brand">'+logo()+'</div>'+
    NAV_ITEMS.map(function(i){
      var act=view===i[0]?" active":"";
      return '<button class="side-btn'+act+'" onclick="go(\''+i[0]+'\')"><span>'+iconImg(i[1],i[2],"nav-icon",20)+'</span>'+i[2]+'</button>';
    }).join("")+
  '</aside>';
}

function rowTx(x){
  var sign=x.type=="in"?"+":"-";
  return '<div class="row-tx">'+
    '<div class="c">'+renderCatIcon((CAT[x.type]||{})[x.category],x.category)+'</div>'+
    '<div class="t">'+esc(x.note||x.category)+'<small>'+esc(x.category)+' • '+fmtD(x.d)+'</small></div>'+
    '<span class="'+(x.type=="in"?"pos":"neg")+'">'+sign+rp(x.amount)+'</span>'+
  '</div>';
}

function fErr(key){
  return '<div class="field-err">'+(st.fieldErr[key]||"")+'</div>';
}
function invCls(key){
  return st.fieldErr[key]?" invalid":"";
}

function renderDonut(segments,size,strokeW,centerHtml){
  var r=(size-strokeW)/2, c=2*Math.PI*r, offset=0;
  var total=segments.reduce(function(a,s){return a+Math.max(0,s.value)},0);
  var circles=segments.map(function(s){
    var v=Math.max(0,s.value);
    var len=total>0?(v/total)*c:0;
    var el='<circle cx="'+(size/2)+'" cy="'+(size/2)+'" r="'+r+'" fill="none" stroke="'+s.color+'" stroke-width="'+strokeW+'" stroke-dasharray="'+len+' '+c+'" stroke-dashoffset="'+(-offset)+'" transform="rotate(-90 '+(size/2)+' '+(size/2)+')"/>';
    offset+=len;
    return el;
  }).join("");
  if(!circles){
    circles='<circle cx="'+(size/2)+'" cy="'+(size/2)+'" r="'+r+'" fill="none" stroke="#e5e0f2" stroke-width="'+strokeW+'"/>';
  }
  return '<div class="donut-wrap" style="width:'+size+'px;height:'+size+'px">'+
    '<svg width="'+size+'" height="'+size+'" viewBox="0 0 '+size+' '+size+'">'+circles+'</svg>'+
    '<div class="donut-center">'+centerHtml+'</div>'+
  '</div>';
}

var V={
  home:function(){
    var f=function(x){return days(x.d)<30};
    var inc=sumT("in",f), exp=sumT("out",f);
    var tgt=G.reduce(function(a,g){return a+g.target},0);
    var bal=sumT("in")-sumT("out");
    var firstName=(U&&U.name)?U.name.split(" ")[0]:"Pengguna";
    var inBudget=exp<=inc;
    var statusText=inBudget?"Kamu masih dalam batas anggaran, keren!":"Pengeluaranmu melebihi pemasukan bulan ini.";

    var topBar=
      '<div class="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">'+
        '<div class="d-flex align-items-center gap-2">'+
          renderAvatar(38)+
          '<span style="font-family:Arial,sans-serif;font-weight:800;font-size:20px">Halo, '+esc(firstName)+'</span>'+
        '</div>'+
        '<button type="button" class="btn-soft-mm" style="border:0;border-radius:12px;padding:8px 14px;font-family:Arial,sans-serif;font-weight:700;font-size:13px;cursor:pointer" onclick="showModal({icon:\'🔔\',title:\'Notifikasi\',message:\''+statusText+'\',buttons:[{label:\'Tutup\',primary:true,onClick:\'closeModal()\'}]})">🔔 Notifikasi</button>'+
      '</div>';

    var heroCard=
      '<div class="hero">'+
        '<div class="lbl">Saldo tersisa</div>'+
        '<div class="amt">'+(st.hide?"Rp •••••••••":rp(bal))+'</div>'+
        '<button type="button" class="btn-toggle-bal" onclick="st.hide=!st.hide;render()">'+(st.hide?"Tampilkan saldo":"Sembunyikan saldo")+'</button>'+
        '<small>↑ +100% dari bulan lalu</small>'+
      '</div>';

    var qaCard=
      '<div class="mm-card mt-3">'+
        '<div style="font-family:Arial,sans-serif;font-weight:800;font-size:17px">Aksi cepat</div>'+
        '<div class="qa-pills">'+
          '<button type="button" class="qa-pill" onclick="st.type=\'in\';go(\'add\')">+ Pemasukan</button>'+
          '<button type="button" class="qa-pill" onclick="st.type=\'out\';go(\'add\')">− Pengeluaran</button>'+
          '<button type="button" class="qa-pill" onclick="go(\'hist\')">Laporan</button>'+
          '<button type="button" class="qa-pill" onclick="go(\'newgoal\')">Atur target</button>'+
        '</div>'+
        '<div class="budget-note" onclick="go(\'hist\')">💡 '+statusText+'</div>'+
      '</div>';

    var donutCard=
      '<div class="mm-card text-center">'+
        renderDonut([
          {value:inc,color:"#16a34a"},
          {value:exp,color:"#dc2626"},
          {value:tgt,color:"#1d4ed8"}
        ],200,24,'<div style="font-family:Arial,sans-serif;font-weight:800;font-size:15px">Bulan ini</div>')+
      '</div>';

    var summaryCard=
      '<div class="mm-card mt-3">'+
        '<div style="font-family:Arial,sans-serif;font-weight:800;font-size:17px;margin-bottom:6px">Ringkasan bulan ini</div>'+
        '<div class="sum-list">'+
          '<div class="sum-item"><span><i class="dot" style="background:#16a34a"></i> Pemasukan</span><b>'+rp(inc)+'</b></div>'+
          '<div class="sum-item"><span><i class="dot" style="background:#dc2626"></i> Pengeluaran</span><b>'+rp(exp)+'</b></div>'+
          '<div class="sum-item"><span><i class="dot" style="background:#1d4ed8"></i> Target</span><b>'+rp(tgt)+'</b></div>'+
        '</div>'+
      '</div>';

    return topBar+
      '<div class="desktop-home-grid">'+
        '<div>'+heroCard+qaCard+'</div>'+
        '<div>'+donutCard+summaryCard+'</div>'+
      '</div>';
  },

  add:function(){
    var cs=Object.keys(CAT[st.type]);
    var curTypeVal=P.formType!==undefined?P.formType:"";
    return '<div class="auth-box">'+
      hdr("Tambah transaksi","home")+
      '<div class="mm-card">'+
        (st.err?'<div class="err">'+st.err+'</div>':'')+
        '<label class="form-lbl" for="tp">Jenis</label>'+
        '<div class="pill'+invCls("type")+'"><select id="tp" onchange="P.formType=this.value;st.type=(this.value===\'in\'?\'in\':\'out\');render()"><option value=""'+(curTypeVal===""?" selected":"")+'>Pilih</option><option value="in"'+(curTypeVal==="in"?" selected":"")+'>Pemasukan</option><option value="out"'+(curTypeVal==="out"?" selected":"")+'>Pengeluaran</option></select></div>'+
        fErr("type")+
        '<label class="form-lbl" for="am">Jumlah (Rp)</label>'+
        '<div class="pill'+invCls("amount")+'"><input id="am" type="number" inputmode="numeric" placeholder="0" value="'+(P.formAmt||"")+'"></div>'+
        fErr("amount")+
        '<label class="form-lbl" for="ct">Kategori</label>'+
        '<div class="pill'+invCls("category")+'"><select id="ct"><option value="">Pilih</option>'+cs.map(function(c){return '<option value="'+c+'"'+(P.formCat===c?" selected":"")+'>'+c+'</option>'}).join("")+'</select></div>'+
        fErr("category")+
        '<label class="form-lbl" for="dd">Tanggal</label>'+
        '<div class="pill'+invCls("date")+'"><input id="dd" type="date" value="'+(P.formDate!==undefined?P.formDate:TODAY.toISOString().slice(0,10))+'"></div>'+
        fErr("date")+
        '<label class="form-lbl" for="nt">Catatan (opsional)</label>'+
        '<div class="pill ta-wrap"><textarea id="nt" placeholder="Tulis catatan singkat...">'+esc(P.formNote)+'</textarea></div>'+
        '<div class="mt-3">'+
          '<button class="btn-mm btn-primary-mm" style="padding:10px 24px;font-size:16px;border-radius:12px" onclick="doAdd()">Simpan</button>'+
        '</div>'+
      '</div>'+
    '</div>';
  },

  hist:function(){
    var periods=["Semua","Harian","Mingguan","Bulanan","Tahunan"];
    var sel=TX.slice();
    if(st.per=="Harian")sel=TX.filter(function(x){return days(x.d)<7});
    else if(st.per=="Mingguan")sel=TX.filter(function(x){return days(x.d)<28});
    else if(st.per=="Bulanan")sel=TX.filter(function(x){return days(x.d)<30});
    else if(st.per=="Tahunan")sel=TX.filter(function(x){return dt(x.d).getFullYear()==TODAY.getFullYear()});

    var expOnly=sel.filter(function(x){return x.type=="out"});
    var totExp=expOnly.reduce(function(a,x){return a+x.amount},0);

    var chartHtml="";
    if(st.per=="Harian"){
      var lab=["Sen","Sel","Rab","Kam","Jum","Sab","Min"], val=[0,0,0,0,0,0,0];
      expOnly.forEach(function(x){val[(dt(x.d).getDay()+6)%7]+=x.amount});
      var mx=Math.max.apply(null,val.concat([1]));
      chartHtml='<div style="display:flex;align-items:flex-end;gap:10px;height:175px;margin:14px 0 6px;padding:0 4px">'+
        val.map(function(v,idx){
          var hPct=Math.max(Math.round(v/mx*100),8);
          return '<div style="flex:1;display:flex;flex-direction:column;align-items:center;height:100%;justify-content:flex-end" title="'+lab[idx]+': '+rp(v)+'">'+
            '<div style="width:100%;height:'+hPct+'%;background:#f97316;border-radius:10px 10px 4px 4px;display:flex;align-items:flex-start;justify-content:center;padding-top:6px;color:#111;font-family:Arial,sans-serif;font-weight:700;font-size:11px">'+lab[idx]+'</div>'+
          '</div>';
        }).join("")+
      '</div>';
    }else if(st.per=="Mingguan"){
      var wLab=["Minggu 1","Minggu 2","Minggu 3","Minggu 4"], wVal=[0,0,0,0];
      expOnly.forEach(function(x){var idx=Math.min(3,Math.max(0,3-Math.floor(days(x.d)/7)));wVal[idx]+=x.amount});
      var wMx=Math.max.apply(null,wVal.concat([1]));
      chartHtml='<div style="display:flex;align-items:flex-end;gap:12px;height:175px;margin:14px 0 6px">'+
        wVal.map(function(v,idx){
          var hPct=Math.max(Math.round(v/wMx*100),12);
          return '<div style="flex:1;display:flex;flex-direction:column;align-items:center;height:100%;justify-content:flex-end" title="'+wLab[idx]+': '+rp(v)+'">'+
            '<div style="width:100%;height:'+hPct+'%;background:#f97316;border-radius:10px 10px 4px 4px;padding:8px 4px;text-align:center;color:#111;font-family:Arial,sans-serif;font-weight:700;font-size:12px">'+wLab[idx]+'</div>'+
          '</div>';
        }).join("")+
      '</div>';
    }else if(st.per=="Bulanan"){
      var cs={};expOnly.forEach(function(x){cs[x.category]=(cs[x.category]||0)+x.amount});
      var ck=Object.keys(cs).sort(function(a,b){return cs[b]-cs[a]});
      var segs=ck.map(function(k,i){return {value:cs[k],color:COL[i%COL.length]}});
      chartHtml='<div class="my-3">'+renderDonut(segs,195,24,'<div style="font-family:Arial,sans-serif;font-weight:800;font-size:14px">'+rp(totExp)+'</div>')+'</div>'+
        '<div class="sum-list">'+ck.map(function(k,i){
          var pct=totExp>0?Math.round(cs[k]/totExp*100):0;
          return '<div class="sum-item"><span><i class="dot" style="background:'+COL[i%COL.length]+'"></i> '+k+' ('+pct+'%)</span><b>'+rp(cs[k])+'</b></div>';
        }).join("")+'</div>';
    }else if(st.per=="Tahunan"){
      var mLab=["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"], mVal=mLab.map(function(){return 0});
      expOnly.forEach(function(x){mVal[dt(x.d).getMonth()]+=x.amount});
      var mMx=Math.max.apply(null,mVal.concat([1]));
      var pts=mVal.map(function(v,i){
        var x=16+(i/11)*268;
        var y=126-((v/mMx)*104);
        return x.toFixed(1)+","+y.toFixed(1);
      }).join(" ");
      chartHtml='<div class="mt-3"><svg viewBox="0 0 300 145" style="width:100%;height:155px;display:block">'+
        '<polyline fill="none" stroke="#16a34a" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" points="'+pts+'"/>'+
        '</svg><div style="font-family:Arial,sans-serif;font-size:13px;color:#555269;margin-top:4px">Januari sampai Desember</div></div>';
    }

    return hdr("Riwayat transaksi","home")+
      '<div class="filter-tabs">'+
        periods.map(function(p){return '<button class="'+(st.per==p?"on":"")+'" onclick="st.per=\''+p+'\';render()">'+p+'</button>'}).join("")+
      '</div>'+
      '<div class="desktop-two-col">'+
        '<div class="mm-card">'+
          '<div style="font-family:Arial,sans-serif;font-size:14px;color:#555269">Total pengeluaran ('+st.per.toLowerCase()+')</div>'+
          '<div style="font-family:Arial,sans-serif;font-weight:800;font-size:24px;margin-top:2px">'+rp(totExp)+'</div>'+
          chartHtml+
        '</div>'+
        '<div class="mm-card">'+
          '<div style="font-family:Arial,sans-serif;font-weight:800;font-size:17px;margin-bottom:6px">Daftar transaksi ('+st.per+')</div>'+
          (sel.length?sel.map(rowTx).join(""):'<p class="text-muted small my-3">Belum ada transaksi pada periode ini.</p>')+
        '</div>'+
      '</div>';
  },

  goal:function(){
    var h=hdr("Target keuangan","home")+
      '<div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">'+
        '<div><div style="font-family:Arial,sans-serif;font-weight:800;font-size:18px">Capai targetmu</div><small style="font-family:Arial,sans-serif;color:#555269">Menabung untuk hal penting di masa depan.</small></div>'+
        '<button class="btn-mm btn-primary-mm" style="padding:9px 18px;font-size:15px;border-radius:12px" onclick="go(\'newgoal\')">Tambah target</button>'+
      '</div>';
    if(!G.length)return h+'<div class="mm-card text-center py-4"><p class="text-muted mb-3">Belum ada target keuangan.</p><button class="btn-mm btn-primary-mm" onclick="go(\'newgoal\')">Tambah target</button></div>';
    h+='<div class="goal-grid">';
    G.forEach(function(g,i){
      var p=Math.min(100,Math.round(g.saved/(g.target||1)*100));
      h+='<div class="goal-card">'+
        '<div>'+
          '<div class="d-flex align-items-center gap-3">'+
            iconImg(ICON_IMG.goal,"Target","goal-icon",34)+
            '<div><div style="font-family:Arial,sans-serif;font-weight:800;font-size:17px">'+esc(g.name)+'</div><div style="font-family:Arial,sans-serif;font-weight:700;font-size:15px;color:var(--mm-purple)">'+rp(g.target)+'</div></div>'+
          '</div>'+
          '<div class="d-flex align-items-center gap-2 mt-3"><div class="bar"><i style="width:'+p+'%"></i></div><b style="font-family:Arial,sans-serif;font-size:14px">'+p+'%</b></div>'+
          '<div style="font-family:Arial,sans-serif;font-size:13px;color:#555269;margin-top:6px">Terkumpul '+rp(g.saved)+' ('+p+'%)</div>'+
        '</div>'+
        '<div class="d-flex flex-wrap gap-2">'+
          '<button class="btn-mm btn-primary-mm" style="padding:8px 16px;font-size:15px;border-radius:10px" onclick="go(\'detail\',{i:'+i+'})">Lihat tabungan</button>'+
          '<button class="btn-mm btn-soft-mm" style="padding:8px 14px;font-size:14px;border-radius:10px" onclick="go(\'newgoal\')">Tambah target</button>'+
        '</div>'+
      '</div>';
    });
    return h+'</div>';
  },

  newgoal:function(){
    return '<div class="auth-box">'+
      hdr("Tambah target","goal")+
      '<div class="mm-card">'+
        (st.err?'<div class="err">'+st.err+'</div>':'')+
        '<label class="form-lbl" for="gn">Nama target</label>'+
        '<div class="pill'+invCls("name")+'"><input id="gn" placeholder="Masukkan nama target" value="'+(P.gName||"")+'"></div>'+
        fErr("name")+
        '<label class="form-lbl" for="ga">Jumlah target (Rp)</label>'+
        '<div class="pill'+invCls("target")+'"><input id="ga" type="number" inputmode="numeric" placeholder="0" value="'+(P.gAmt||"")+'"></div>'+
        fErr("target")+
        '<label class="form-lbl" for="gd">Target waktu (opsional)</label>'+
        '<div class="pill"><input id="gd" type="date" value="'+(P.gDue||"")+'"></div>'+
        '<div class="mt-3">'+
          '<button class="btn-mm btn-primary-mm" style="padding:10px 24px;font-size:16px;border-radius:12px" onclick="doGoal()">Simpan target</button>'+
        '</div>'+
      '</div>'+
    '</div>';
  },

  detail:function(){
    var g=G[P.i]||G[0];
    var pct=Math.min(100,Math.round(g.saved/(g.target||1)*100));
    var remPct=Math.max(0,100-pct);
    return hdr("Detail tabungan","goal")+
      '<div class="desktop-two-col">'+
        '<div class="mm-card text-center">'+
          '<div style="font-family:Arial,sans-serif;font-weight:800;font-size:18px;margin-bottom:10px">'+esc(g.name)+'</div>'+
          renderDonut([{value:pct,color:"#16a34a"},{value:remPct,color:"#dcfce7"}],200,24,'<div style="font-family:Arial,sans-serif;font-weight:800;font-size:26px">'+pct+'%</div>')+
          '<p style="font-family:Arial,sans-serif;font-size:14px;color:#555269;margin-top:12px">'+rp(g.saved)+' dari '+rp(g.target)+'. Belum terkumpul '+remPct+'%.</p>'+
          '<button class="btn-mm btn-primary-mm mt-2" style="padding:10px 22px;font-size:16px;border-radius:12px" onclick="go(\'dep\',{i:'+P.i+'})">Tambah menabung</button>'+
        '</div>'+
        '<div class="mm-card">'+
          '<div style="font-family:Arial,sans-serif;font-weight:800;font-size:17px;margin-bottom:8px">Riwayat menabung</div>'+
          (g.hist&&g.hist.length?g.hist.map(function(x){
            return '<div class="row-tx"><div class="c">🐷</div><div class="t">'+esc(x.note||"Setoran tabungan")+'<small>'+esc(x.source||"Tabungan")+'</small></div><span class="pos">+'+rp(+x.amount)+'</span></div>';
          }).join(""):'<p class="text-muted small my-3">Belum ada riwayat setoran.</p>')+
        '</div>'+
      '</div>';
  },

  dep:function(){
    var curSrc=P.s||"";
    return '<div class="auth-box">'+
      hdr("Setor tabungan","detail")+
      '<div class="mm-card">'+
        (st.err?'<div class="err">'+st.err+'</div>':'')+
        '<label class="form-lbl" for="sa">Jumlah setoran (Rp)</label>'+
        '<div class="pill'+invCls("amount")+'"><input id="sa" type="number" inputmode="numeric" placeholder="0" value="'+(P.a||"")+'"></div>'+
        fErr("amount")+
        '<label class="form-lbl" for="sb">Sumber dana</label>'+
        '<div class="pill'+invCls("source")+'"><select id="sb"><option value=""'+(curSrc===""?" selected":"")+'>Pilih</option><option value="Bank BRI"'+(curSrc==="Bank BRI"?" selected":"")+'>Bank BRI</option><option value="Bank BCA"'+(curSrc==="Bank BCA"?" selected":"")+'>Bank BCA</option><option value="Bank Mandiri"'+(curSrc==="Bank Mandiri"?" selected":"")+'>Bank Mandiri</option><option value="Tunai"'+(curSrc==="Tunai"?" selected":"")+'>Tunai</option></select></div>'+
        fErr("source")+
        '<label class="form-lbl" for="sm">Pesan (opsional)</label>'+
        '<div class="pill ta-wrap"><textarea id="sm" placeholder="Tambahkan pesan...">'+esc(P.m)+'</textarea></div>'+
        '<div class="mt-3">'+
          '<button class="btn-mm btn-primary-mm" style="padding:10px 22px;font-size:16px;border-radius:12px" onclick="doDep()">Konfirmasi setoran</button>'+
        '</div>'+
      '</div>'+
    '</div>';
  },

  pin:function(){
    var d="";
    for(var i=0;i<6;i++){
      var filled=!!st.pin[i];
      d+='<i class="'+(filled?"filled":"")+'">'+(filled?"•":"")+'</i>';
    }
    return '<div class="auth-box">'+
      hdr("Verifikasi PIN","dep")+
      '<div class="mm-card text-center">'+
        '<div style="font-family:Arial,sans-serif;font-size:14px;color:#555269">Masukkan 6 digit PIN untuk konfirmasi setoran.</div>'+
        '<div class="pin">'+d+'</div>'+
        (st.err?'<div class="err">'+st.err+'</div>':'')+
        '<div class="pad">'+
          [1,2,3,4,5,6,7,8,9,0,"Hapus"].map(function(k){return '<button type="button" onclick="key(\''+k+'\')">'+k+'</button>'}).join("")+
        '</div>'+
        '<div class="mt-3"><span class="link" onclick="go(\'dep\',P)">Kembali</span></div>'+
      '</div>'+
    '</div>';
  },

  ok:function(){
    var r=P.r||{amount:0,goal:"-",source:"-",date:"-",id:"-"};
    return '<div class="auth-box">'+
      '<div class="mm-card text-center">'+
        '<div class="big">✓</div>'+
        '<h1 style="font-size:28px">Setoran berhasil!</h1>'+
        '<div class="rc">'+
          '<div><span>Nominal</span><span>'+rp(r.amount)+'</span></div>'+
          '<div><span>Ke target</span><span>'+esc(r.goal)+'</span></div>'+
          '<div><span>Sumber dana</span><span>'+r.source+'</span></div>'+
          '<div><span>Tanggal</span><span>'+r.date+'</span></div>'+
          '<div><span>ID transaksi</span><span>'+r.id+'</span></div>'+
        '</div>'+
        '<div class="d-flex flex-wrap justify-content-center gap-2">'+
          '<button class="btn-mm btn-primary-mm" style="padding:10px 20px;font-size:15px;border-radius:12px" onclick="go(\'goal\')">Lihat target</button>'+
          '<button class="btn-mm btn-soft-mm" style="padding:10px 20px;font-size:15px;border-radius:12px" onclick="go(\'home\')">Kembali ke beranda</button>'+
        '</div>'+
      '</div>'+
    '</div>';
  },

  prof:function(){
    var nm=(U&&U.name)?U.name:"Pengguna";
    var em=(U&&U.email)?U.email:"";
    return hdr("Profil","home")+
      '<div class="mm-card">'+
        '<div class="d-flex align-items-center gap-3 mb-4 flex-wrap">'+
          renderAvatar(60)+
          '<div>'+
            '<div style="font-family:Arial,sans-serif;font-weight:800;font-size:20px">'+esc(nm)+'</div>'+
            '<div style="font-family:Arial,sans-serif;font-size:14px;color:#555269">'+(em?esc(em)+", ":"")+'Mahasiswa</div>'+
          '</div>'+
        '</div>'+
        '<div class="d-flex flex-column gap-2">'+
          '<button type="button" class="menu" onclick="go(\'acc_set\')">Pengaturan akun <b>›</b></button>'+
          '<button type="button" class="menu" onclick="showModal({icon:\'🔔\',title:\'Notifikasi\',message:\'Pengingat anggaran aktif.\'})">Notifikasi <b>›</b></button>'+
          '<button type="button" class="menu" onclick="showModal({icon:\'ℹ️\',title:\'Tentang aplikasi\',message:\'Money Mate, pencatat keuangan mahasiswa.\'})">Tentang aplikasi <b>›</b></button>'+
          '<button type="button" class="menu" onclick="showModal({icon:\'❓\',title:\'Bantuan\',message:\'Hubungi tim Money Mate.\'})">Bantuan <b>›</b></button>'+
          '<button type="button" class="menu" style="color:#dc2626" onclick="confirmLogout()">Keluar</button>'+
        '</div>'+
      '</div>';
  },

  acc_set:function(){
    var nm=(U&&U.name)?U.name:"";
    var pwType=st.showPw?"text":"password";
    return '<div class="auth-box">'+
      hdr("Pengaturan akun","prof")+
      '<div class="mm-card">'+
        (st.err?'<div class="err">'+st.err+'</div>':'')+
        (st.okMsg?'<div class="ok-msg">'+st.okMsg+'</div>':'')+

        '<div class="d-flex align-items-center gap-3 mb-3 flex-wrap">'+
          renderAvatar(72)+
          '<div>'+
            '<div style="font-family:Arial,sans-serif;font-weight:800;font-size:16px">Foto Profil (PP)</div>'+
            '<div class="d-flex flex-wrap gap-2 mt-2">'+
              '<label class="btn-soft-mm" style="border:0;border-radius:10px;padding:7px 12px;font-family:Arial,sans-serif;font-weight:700;font-size:13px;cursor:pointer;margin:0">Upload Foto<input id="ppFile" type="file" accept="image/*" style="display:none" onchange="handlePpUpload(this)"></label>'+
              (st.avatar?'<button type="button" class="btn-ghost-mm" onclick="st.avatar=\'\';render()">Hapus foto</button>':'')+
            '</div>'+
          '</div>'+
        '</div>'+

        '<div style="font-family:Arial,sans-serif;font-size:13px;color:#555269">Atau pilih ikon avatar:</div>'+
        '<div class="avatar-presets">'+
          AVATAR_PRESETS.map(function(av){
            var act=(!st.avatar&&st.avatarPreset===av)?" active":"";
            return '<button type="button" class="avatar-preset'+act+'" onclick="st.avatar=\'\';st.avatarPreset=\''+av+'\';render()">'+av+'</button>';
          }).join("")+
        '</div>'+

        '<label class="form-lbl mt-3" for="pn">Nama lengkap</label>'+
        '<div class="pill'+invCls("name")+'"><input id="pn" placeholder="Masukkan nama lengkap" value="'+nm.replace(/"/g,"&quot;")+'"></div>'+
        fErr("name")+

        '<label class="form-lbl" for="ppw">Password baru (kosongkan jika tidak diubah)</label>'+
        '<div class="pill'+invCls("pass")+'"><input id="ppw" type="'+pwType+'" placeholder="Masukkan password baru"></div>'+
        fErr("pass")+

        '<label class="form-lbl" for="ppwc">Konfirmasi password baru</label>'+
        '<div class="pill'+invCls("conf")+'"><input id="ppwc" type="'+pwType+'" placeholder="Konfirmasi password baru"></div>'+
        fErr("conf")+

        '<div class="d-flex flex-wrap align-items-center gap-2 mt-3">'+
          '<button class="btn-mm btn-primary-mm" style="padding:10px 22px;font-size:16px;border-radius:12px" onclick="doSaveAccount()">Simpan perubahan</button>'+
          '<button type="button" id="btnToggleAccPw" class="btn-ghost-mm" onclick="togglePasswordVisibility([\'ppw\',\'ppwc\'],\'btnToggleAccPw\')">Lihat / sembunyikan password</button>'+
        '</div>'+
      '</div>'+
    '</div>';
  }
};

function handlePpUpload(inp){
  var file=inp.files&&inp.files[0];
  if(!file)return;
  if(file.size>1500000){
    st.err="Ukuran foto maksimal 1,5 MB.";
    return render();
  }
  var reader=new FileReader();
  reader.onload=function(ev){
    st.avatar=ev.target.result;
    st.err="";
    render();
  };
  reader.readAsDataURL(file);
}

function doSaveAccount(){
  var nm=$("#pn").value.trim();
  var pw=$("#ppw").value;
  var pwc=$("#ppwc").value;
  st.fieldErr={};st.err="";st.okMsg="";

  if(!nm)st.fieldErr.name="Nama lengkap wajib diisi.";
  if(pw||pwc){
    if(pw.length<6)st.fieldErr.pass="Password minimal 6 karakter.";
    if(pw!==pwc)st.fieldErr.conf="Konfirmasi password tidak sama.";
  }

  if(Object.keys(st.fieldErr).length){
    st.err="Periksa isian yang ditandai merah.";
    return render();
  }

  if(!U)U={name:nm,email:""};
  U.name=nm;
  saveLocalProfile({name:nm});

  var payload={name:nm,avatar:st.avatar,avatarPreset:st.avatarPreset};
  if(pw)payload.pass=pw;

  api("profile_update",payload).then(function(res){
    if(res&&res.user)U=Object.assign({},U,res.user);
    st.okMsg="Perubahan profil berhasil disimpan.";
    render();
  }).catch(fail);
}

function doAdd(){
  var tp=$("#tp").value, am=$("#am").value.trim(), ct=$("#ct").value, dd=$("#dd").value, nt=$("#nt").value.trim();
  st.fieldErr={};st.err="";
  if(!tp)st.fieldErr.type="Jenis wajib diisi.";
  if(!am||+am<=0)st.fieldErr.amount="Jumlah (Rp) wajib diisi.";
  if(!ct)st.fieldErr.category="Kategori wajib diisi.";
  if(!dd)st.fieldErr.date="Tanggal wajib diisi.";
  if(Object.keys(st.fieldErr).length){
    st.err="Periksa isian yang ditandai merah.";
    return render();
  }
  api("tx_add",{type:tp,amount:+am,category:ct,date:dd,note:nt}).then(function(){
    showModal({
      icon:"✅",
      title:"Transaksi tersimpan",
      message:"Semua data sudah diterima.",
      buttons:[{label:"Lanjutkan",primary:true,onClick:"closeModal();load().then(function(){go('home')})"}]
    });
  }).catch(fail);
}

function doGoal(){
  var gn=$("#gn").value.trim(), ga=$("#ga").value.trim(), gd=$("#gd").value;
  st.fieldErr={};st.err="";
  if(!gn)st.fieldErr.name="Nama target wajib diisi.";
  if(!ga||+ga<=0)st.fieldErr.target="Jumlah target (Rp) wajib diisi.";
  if(Object.keys(st.fieldErr).length){
    st.err="Periksa isian yang ditandai merah.";
    return render();
  }
  api("goal_add",{name:gn,target:+ga,due:gd}).then(function(){
    showModal({
      icon:"✅",
      title:"Target tersimpan",
      message:"Semua data sudah diterima.",
      buttons:[{label:"Lanjutkan",primary:true,onClick:"closeModal();load().then(function(){go('goal')})"}]
    });
  }).catch(fail);
}

function doDep(){
  var a=+$("#sa").value, sb=$("#sb").value, sm=$("#sm").value.trim();
  st.fieldErr={};st.err="";
  if(!(a>0))st.fieldErr.amount="Jumlah setoran (Rp) wajib diisi.";
  if(!sb)st.fieldErr.source="Sumber dana wajib diisi.";
  if(Object.keys(st.fieldErr).length){
    st.err="Periksa isian yang ditandai merah.";
    return render();
  }
  P.a=a;P.s=sb;P.m=sm;
  go("pin",P);
}

function confirmLogout(){
  showModal({
    icon:"❓",
    title:"Keluar dari akun?",
    message:"Kamu perlu masuk lagi nanti.",
    buttons:[
      {label:"Batal",primary:false,onClick:"closeModal()"},
      {label:"Ya, keluar",primary:true,onClick:"closeModal();api('logout',{}).then(function(){location.replace('index.html')})"}
    ]
  });
}

function key(k){
  if(k=="Hapus"||k=="⌫"){
    st.pin=st.pin.slice(0,-1);
    st.err="";
    return render();
  }
  if(st.pin.length<6)st.pin+=String(k);
  st.err="";
  if(st.pin.length==6){
    var entered=st.pin;
    var gObj=G[P.i]||G[0]||{id:0,name:"-"};
    api("deposit",{goal_id:gObj.id,amount:P.a,source:P.s,note:P.m,pin:entered}).then(function(r){
      st.pin="";
      return load().then(function(){go("ok",{r:r})});
    }).catch(function(e){
      st.pin="";
      st.err=(e&&e.error)?e.error:"PIN salah. Coba lagi.";
      render();
    });
    return;
  }
  render();
}

document.addEventListener("keydown",function(e){
  if(view!=="pin")return;
  if(e.key>="0"&&e.key<="9")key(e.key);
  else if(e.key==="Backspace")key("Hapus");
});

function render(){
  var showNav=["home","hist","goal","prof","acc_set","add","detail","newgoal","dep","pin","ok"].indexOf(view)>-1;
  $("#app").innerHTML=
    '<div class="shell'+(showNav?" has-nav":"")+'">'+
      (showNav?navDesktop():"")+
      '<div class="main-area">'+
        '<div class="scr">'+V[view]()+'</div>'+
        (showNav?navMobile():"")+
      '</div>'+
    '</div>';
  var s=$(".scr");if(s)s.scrollTop=0;
}

api("me").then(after).catch(function(){location.replace("index.html")});