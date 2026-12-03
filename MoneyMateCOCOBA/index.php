<?php
session_start();header('Content-Type: application/json');
// Konfigurasi XAMPP default: user root tanpa password
$db=new PDO('mysql:host=localhost;dbname=moneymate;charset=utf8mb4','root','',[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
$in=json_decode(file_get_contents('php://input'),true)?:[];$a=$_GET['a']??'';
function out($d,$c=200){http_response_code($c);echo json_encode($d);exit;}
function q($s,$p=[]){global $db;$st=$db->prepare($s);$st->execute($p);return $st;}
function uid(){if(empty($_SESSION['u']))out(['error'=>'Silakan masuk dulu.'],401);return $_SESSION['u'];}
function g($k){global $in;return trim($in[$k]??'');}
try{switch($a){
case 'register':
 $n=g('name');$e=strtolower(g('email'));$p=$in['pass']??'';
 if(!$n||!filter_var($e,FILTER_VALIDATE_EMAIL)||strlen($p)<6)out(['error'=>'Isi nama, email valid, dan password min. 6 karakter.'],422);
 if(q('SELECT id FROM users WHERE email=?',[$e])->fetch())out(['error'=>'Email sudah terdaftar.'],409);
 q('INSERT INTO users(name,email,pass_hash,pin_hash)VALUES(?,?,?,?)',[$n,$e,password_hash($p,PASSWORD_DEFAULT),password_hash('654321',PASSWORD_DEFAULT)]);
 $_SESSION['u']=$db->lastInsertId();out(['name'=>$n,'email'=>$e]);
case 'login':
 $u=q('SELECT * FROM users WHERE email=?',[strtolower(g('email'))])->fetch();
 if(!$u||!password_verify($in['pass']??'',$u['pass_hash']))out(['error'=>'Email atau password salah.'],401);
 $_SESSION['u']=$u['id'];out(['name'=>$u['name'],'email'=>$u['email']]);
case 'logout':session_destroy();out(['ok'=>1]);
case 'me':$u=q('SELECT name,email FROM users WHERE id=?',[uid()])->fetch();out($u?:['error'=>'x'],$u?200:401);
case 'tx_list':out(q('SELECT id,type,amount,category,tx_date AS d,note FROM transactions WHERE user_id=? ORDER BY tx_date DESC,id DESC',[uid()])->fetchAll());
case 'tx_add':
 $u=uid();$amt=(int)($in['amount']??0);$t=$in['type']??'';
 if($amt<=0||!in_array($t,['in','out']))out(['error'=>'Jumlah dan jenis transaksi tidak valid.'],422);
 q('INSERT INTO transactions(user_id,type,amount,category,tx_date,note)VALUES(?,?,?,?,?,?)',[$u,$t,$amt,g('category'),g('date')?:date('Y-m-d'),g('note')]);out(['ok'=>1]);
case 'goals':
 $u=uid();$gs=q('SELECT id,name,target,due FROM goals WHERE user_id=?',[$u])->fetchAll();
 foreach($gs as &$x)$x['hist']=q('SELECT amount,note FROM deposits WHERE goal_id=? ORDER BY id',[$x['id']])->fetchAll();out($gs);
case 'goal_add':
 $u=uid();$amt=(int)($in['target']??0);if(!g('name')||$amt<=0)out(['error'=>'Isi nama dan jumlah target.'],422);
 q('INSERT INTO goals(user_id,name,target,due)VALUES(?,?,?,?)',[$u,g('name'),$amt,g('due')?:null]);out(['ok'=>1]);
case 'deposit':
 $u=uid();$amt=(int)($in['amount']??0);
 $row=q('SELECT u.pin_hash,g.name FROM goals g JOIN users u ON u.id=g.user_id WHERE g.id=? AND g.user_id=?',[(int)($in['goal_id']??0),$u])->fetch();
 if(!$row||$amt<=0)out(['error'=>'Data setoran tidak valid.'],422);
 if(!password_verify($in['pin']??'',$row['pin_hash']))out(['error'=>'PIN salah. Coba lagi.'],403);
 $code='#TRX'.random_int(10000,99999);
 q('INSERT INTO deposits(goal_id,amount,source,note,trx_code)VALUES(?,?,?,?,?)',[(int)$in['goal_id'],$amt,g('source'),g('note')?:'Menabung Rutin',$code]);
 out(['amount'=>$amt,'goal'=>$row['name'],'source'=>g('source'),'date'=>date('d M Y'),'id'=>$code]);
default:out(['error'=>'Aksi tidak dikenal.'],404);
}}catch(Throwable $e){out(['error'=>'Kesalahan server: '.$e->getMessage()],500);}
