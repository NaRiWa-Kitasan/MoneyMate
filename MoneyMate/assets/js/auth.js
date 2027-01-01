function msg(t){$("#msg").textContent=t||""}
function enter(){location.replace("beranda.html")}
function fail(e){msg(e.error||"Terjadi kesalahan.")}
var reg=false;
function done(title){showModal({icon:"✓",title:title,message:"Semua data sudah diterima.",buttons:[{label:"Lanjutkan",primary:true,onClick:"enter()"}]})}
function form(r){
  reg=r;msg("");$("#sOpen").hidden=true;$("#sForm").hidden=false;
  var f=[["em","Email","email"],["pw","Password","password"]];
  if(r){f.unshift(["rn","Nama lengkap","text"]);f.push(["rc","Konfirmasi password","password"])}
  $("#fields").innerHTML=f.map(function(x){return '<label class="form-lbl" for="'+x[0]+'">'+x[1]+'</label><div class="pill"><input id="'+x[0]+'" type="'+x[2]+'"></div><div class="field-err" data-l="'+x[1]+'"></div>'}).join("");
  $("#title").textContent=r?"Daftar akun":"Selamat datang!";
  $("#submit").textContent=r?"Daftar":"Masuk";
  $("#switch").textContent=r?"Sudah punya akun? Masuk":"Belum punya akun? Daftar di sini";
  $("#extra").hidden=r;
}
$("#start").onclick=function(){form(false)};
$("#switch").onclick=function(){form(!reg)};
$("#showPw").onclick=function(){["pw","rc"].forEach(function(id){var el=$("#"+id);if(el)el.type=el.type==="password"?"text":"password"})};
$("#forgot").onclick=function(){showModal({icon:"✉️",title:"Lupa password",message:"Atur ulang password lewat email belum tersedia. Hubungi tim Money Mate."})};
$("#sForm").onsubmit=function(e){
  e.preventDefault();msg("");
  var bad=false;
  document.querySelectorAll("#fields input").forEach(function(i){
    var err=i.parentNode.nextSibling,empty=!i.value.trim();
    err.textContent=empty?err.dataset.l+" wajib diisi.":"";
    i.parentNode.classList.toggle("invalid",empty);bad=bad||empty;
  });
  if(bad)return msg("Periksa isian yang ditandai merah.");
  if(reg&&$("#pw").value!==$("#rc").value)return msg("Konfirmasi password tidak sama.");
  var d={email:$("#em").value.trim(),pass:$("#pw").value};
  if(reg)d.name=$("#rn").value.trim();
  api(reg?"register":"login",d).then(function(){done(reg?"Akun berhasil dibuat":"Berhasil masuk")},fail);
};
api("me").then(enter,function(){});

/* Login dengan Google */
function initGoogle(clientId){
  var s=document.createElement("script");
  s.src="https://accounts.google.com/gsi/client";
  s.onload=function(){
    google.accounts.id.initialize({client_id:clientId,callback:function(r){
      api("google",{credential:r.credential}).then(enter,fail);
    }});
    google.accounts.id.renderButton($("#googleBtn"),{theme:"outline",size:"large",text:"continue_with",width:220,locale:"id"});
  };
  document.head.appendChild(s);
}
function googleOff(){
  $("#googleBtn").innerHTML='<button type="button" class="btn-mm btn-soft-mm ">Masuk dengan Google</button>';
  $("#googleBtn button").onclick=function(){msg("Login Google belum aktif. Isi Client ID di config.php.")};
}
api("google_config").then(function(c){c.clientId?initGoogle(c.clientId):googleOff()},googleOff);

