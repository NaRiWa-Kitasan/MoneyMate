var API="api.php?a=";
var $=function(s){return document.querySelector(s)};
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return "&#"+c.charCodeAt(0)+";"})}
function logo(){return '<div class="logo"><div class="ico"></div><b><span>MONEY</span> MATE</b></div>'}
function api(a,b){
  return fetch(API+a,{
    method:b?"POST":"GET",
    headers:{"Content-Type":"application/json"},
    body:b?JSON.stringify(b):undefined
  }).then(function(r){
    return r.json().then(function(d){if(!r.ok)throw d;return d});
  },function(){
    throw{error:"Server tidak terjangkau. Pastikan server dan database aktif."};
  });
}

function showModal(opts){
  var root=$("#mm-modal-root");
  if(!root)return;
  var btns=(opts.buttons||[{label:"Tutup",primary:true,onClick:"closeModal()"}]).map(function(b){
    var cls=b.primary?"btn-mm btn-primary-mm":"btn-mm btn-soft-mm";
    return '<button class="'+cls+'" style="font-size:15px;padding:9px 20px;border-radius:10px" onclick="'+b.onClick+'">'+b.label+'</button>';
  }).join("");
  root.innerHTML=
    '<div class="mm-modal-backdrop" role="dialog" aria-modal="true" onclick="if(event.target===this)closeModal()">'+
      '<div class="mm-modal-card">'+
        '<div class="mm-modal-icon">'+(opts.icon||"i")+'</div>'+
        '<div class="mm-modal-title">'+(opts.title||"Informasi")+'</div>'+
        '<div class="mm-modal-msg">'+(opts.message||"")+'</div>'+
        '<div class="mm-modal-actions">'+btns+'</div>'+
      '</div>'+
    '</div>';
}
function closeModal(){var root=$("#mm-modal-root");if(root)root.innerHTML="";}

