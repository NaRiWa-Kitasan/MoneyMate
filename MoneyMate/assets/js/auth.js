function msg(t){$("#msg").textContent=t||""}
function enter(){location.replace("beranda.html")}
function fail(e){msg(e.error||"Terjadi kesalahan.")}

function tab(reg){
  $("#fLogin").hidden=reg;$("#fReg").hidden=!reg;
  $("#tabLogin").className=reg?"":"on";$("#tabReg").className=reg?"on":"";
  msg("");
}
$("#tabLogin").onclick=function(){tab(false)};
$("#tabReg").onclick=function(){tab(true)};
$("#showPw").onclick=function(){
  ["pw","rpw","rc"].forEach(function(id){var el=$("#"+id);el.type=el.type==="password"?"text":"password"});
};
$("#fLogin").onsubmit=function(e){
  e.preventDefault();msg("");
  api("login",{email:$("#em").value.trim(),pass:$("#pw").value}).then(enter,fail);
};
$("#fReg").onsubmit=function(e){
  e.preventDefault();msg("");
  if($("#rpw").value!==$("#rc").value)return msg("Konfirmasi password tidak sama.");
  api("register",{name:$("#rn").value.trim(),email:$("#re").value.trim(),pass:$("#rpw").value}).then(enter,fail);
};

/* Login dengan Google */
function initGoogle(clientId){
  var s=document.createElement("script");
  s.src="https://accounts.google.com/gsi/client";
  s.onload=function(){
    google.accounts.id.initialize({client_id:clientId,callback:function(r){
      api("google",{credential:r.credential}).then(enter,fail);
    }});
    google.accounts.id.renderButton($("#googleBtn"),{theme:"outline",size:"large",text:"continue_with",width:300,locale:"id"});
  };
  document.head.appendChild(s);
}
function googleOff(){
  $("#googleBtn").innerHTML='<button type="button" class="btn-mm btn-soft-mm w-100">Lanjutkan dengan Google</button>';
  $("#googleBtn button").onclick=function(){msg("Login Google belum aktif. Isi Client ID di config.php.")};
}
api("google_config").then(function(c){c.clientId?initGoogle(c.clientId):googleOff()},googleOff);
api("me").then(enter,function(){});
