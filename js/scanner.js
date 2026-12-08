// Camera QR scanning (BarcodeDetector) and table linking.
let stream=null,tmr=null;
const TABLES=8;
// Accepts only the codes this app prints (ZAIKA-TABLE-<n>) for tables that exist; anything else is ignored.
function parseTable(raw){const x=/^ZAIKA-TABLE-(\d{1,2})$/i.exec(String(raw||'').trim());const n=x&&+x[1];return n>=1&&n<=TABLES?n:null}
function stopScan(){clearInterval(tmr);if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}}
function setTable(n){stopScan();S.table=+n;S.v='menu';toast('Linked to Table '+n);render()}
async function startScan(){const v=$('cam'),m=$('cm');if(!v)return;
 if(!('BarcodeDetector' in window)||!navigator.mediaDevices){m.textContent='Live scanning isn’t supported in this browser. Choose your table below.';return}
 try{const st=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
  if(S.v!=='scan'||!document.body.contains(v)){st.getTracks().forEach(t=>t.stop());return}
  stream=st;v.srcObject=stream;await v.play();const d=new BarcodeDetector({formats:['qr_code']});m.textContent='Point the camera at the QR on your table.';
  tmr=setInterval(async()=>{try{const r=await d.detect(v),n=r[0]&&parseTable(r[0].rawValue);if(n&&stream)setTable(n)}catch(e){}},400)}
 catch(e){m.textContent='Camera isn’t available here. Choose your table below.'}}
