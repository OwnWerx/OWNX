import {sha256,generateSigningIdentity,createStatement,createReceipt,verifyReceipt,signProof} from "./lib/procont.mjs";
const $=id=>document.getElementById(id);
const MAX_ARTIFACT=256*1024*1024, MAX_RECEIPT=1024*1024;
const keyPattern=/^urn:ownwerx:key:sha256:[a-f0-9]{64}$/;
const orcidPattern=/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/;
const labels={Authorship:"Authorship",PeerReview:"Peer review",Editorial:"Editorial",Replication:"Replication",Dataset:"Dataset",Software:"Software",Other:"Other","self-declared":"Self-declared","independently-attested":"Independently attested","institutionally-verified":"Institutionally verified",disputed:"Disputed"};
let created=null, verified=null, localIdentity=null, identityPromise=null, persistent=false, fileGeneration=0, verifyGeneration=0;
const errorText=e=>e instanceof Error?e.message:"The operation could not be completed.";
function status(id,message,failed=false){const el=$(id);el.textContent=message;el.classList.toggle("error",failed);}
function node(tag,value,cls){const el=document.createElement(tag);if(value!==undefined)el.textContent=String(value);if(cls)el.className=cls;return el;}
function row(dl,label,value,mono=false){dl.append(node("dt",label),node("dd",value,mono?"mono":""));}
function printReceipt(kind){document.body.classList.remove("print-create","print-verify");document.body.classList.add("print-"+kind);window.print();}
window.addEventListener("afterprint",()=>document.body.classList.remove("print-create","print-verify"));
function openPanel(which,focus=false){
  const create=which==="create";
  for(const [id,active] of [["create",create],["verify",!create]]){
    $(id).hidden=!active;const t=$("tab-"+id);t.setAttribute("aria-selected",String(active));t.tabIndex=active?0:-1;
  }
  if(focus)$("tab-"+which).focus();
}
for(const id of ["create","verify"]){
  $("tab-"+id).addEventListener("click",()=>openPanel(id));
  $("tab-"+id).addEventListener("keydown",e=>{
    let next;if(e.key==="ArrowRight"||e.key==="ArrowLeft")next=id==="create"?"verify":"create";
    else if(e.key==="Home")next="create";else if(e.key==="End")next="verify";else return;
    e.preventDefault();openPanel(next,true);
  });
}
for(const a of document.querySelectorAll("[data-open]"))a.addEventListener("click",()=>openPanel(a.dataset.open));
if(location.hash==="#verify")openPanel("verify");
window.addEventListener("hashchange",()=>{if(location.hash==="#verify")openPanel("verify");if(location.hash==="#create")openPanel("create");});
// Private signing keys are non-extractable Web Crypto objects. IndexedDB stores
// only the local key object and public material; no server or wallet is involved.
function openDB(){
  return new Promise((resolve,reject)=>{
    if(!globalThis.indexedDB)return reject(Error("Local storage unavailable"));
    const req=indexedDB.open("ownwerx-receipt-keys",1);
    req.onupgradeneeded=()=>req.result.createObjectStore("identity");
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error("Local key store is blocked"));
  });
}
function readKey(db){
  return new Promise((resolve,reject)=>{const req=db.transaction("identity","readonly").objectStore("identity").get("default");req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
}
function addKey(db,value){
  return new Promise((resolve,reject)=>{const tx=db.transaction("identity","readwrite");tx.objectStore("identity").add(value,"default");tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error);tx.onerror=()=>reject(tx.error);});
}
function identityShape(i){return i?.privateKey?.type==="private"&&!i.privateKey.extractable&&keyPattern.test(i.identity?.keyId||"")&&i.publicKeyJwk?.crv==="P-256";}
async function prepareIdentity(){
  if(!globalThis.crypto?.subtle)throw Error("A secure HTTPS browser context is required for signing.");
  let db;try{
    db=await openDB();let saved=await readKey(db);
    if(!saved){const fresh=await generateSigningIdentity();try{await addKey(db,fresh);saved=fresh;}catch{saved=await readKey(db);}}
    if(!identityShape(saved))throw Error("Invalid saved key");
    persistent=true;return saved;
  }catch{persistent=false;return generateSigningIdentity();}
  finally{db?.close();}
}
async function identity(orcid){
  if(!localIdentity){identityPromise??=prepareIdentity().catch(e=>{identityPromise=null;throw e;});localIdentity=await identityPromise;}
  return {...localIdentity,identity:{keyId:localIdentity.identity.keyId,...(orcid?{orcid}:{})}};
}
function normalizeOrcid(value){
  if(!value.trim())return undefined;
  const bare=value.trim().replace(/^https:\/\/orcid\.org\//i,"").toUpperCase();
  if(!orcidPattern.test(bare))throw Error("Enter a valid ORCID iD or https://orcid.org/ URI.");
  let total=0;for(const digit of bare.replaceAll("-","").slice(0,15))total=(total+Number(digit))*2;
  const check=(12-(total%11))%11;if(bare.at(-1)!==(check===10?"X":String(check)))throw Error("ORCID check digit does not match.");
  return "https://orcid.org/"+bare;
}
function fillSummary(container,receipt,result){
  container.replaceChildren();
  const s=receipt.statement;
  row(container,"Contribution",labels[s.contributionType]||s.contributionType);
  row(container,"Lifecycle",labels[result.status]||result.status||"Not verified");
  row(container,"Artifact SHA-256",s.artifact.sha256,true);
  if(s.artifact.identifier)row(container,"Identifier",s.artifact.identifier);
  if(s.subject.orcid)row(container,"ORCID (claimed)",s.subject.orcid);
  row(container,"Subject key",s.subject.keyId,true);
  row(container,"Claim issued",s.issuedAt);
  row(container,"Statement SHA-256",result.statementSha256,true);
  if(s.description)row(container,"Contribution note",s.description);
}
function renderProofs(result){
  const box=$("proof-list");box.replaceChildren();
  for(const p of result.proofs){const line=node("div",undefined,"proof");line.append(node("strong",p.valid?"✓ Signature valid · ":"✕ Signature invalid · "),node("span",p.role+" · "+(p.keyId||"unknown key")));box.append(line);}
}
function exportFile(receipt,digest){
  const blob=new Blob([JSON.stringify(receipt,null,2)+"\n"],{type:"application/json"}),url=URL.createObjectURL(blob),a=node("a");
  a.href=url;a.download="ownwerx-receipt-"+digest.slice(0,16)+".json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
$("artifact-file").addEventListener("change",async()=>{
  const generation=++fileGeneration;const file=$("artifact-file").files[0];
  if(!file){$("digest").value="";$("create-submit").disabled=false;status("hash-status","No file selected.");return;}
  $("digest").value="";$("create-submit").disabled=true;status("hash-status","Computing local SHA-256 digest…");
  try{if(file.size>MAX_ARTIFACT)throw Error("The file exceeds 256 MB. Enter its independently computed SHA-256 digest instead.");
    const digest=await sha256(await file.arrayBuffer());
    if(generation!==fileGeneration)return;$("digest").value=digest;status("hash-status","SHA-256 computed on this device.");
  }catch(e){if(generation===fileGeneration){$("artifact-file").value="";status("hash-status",errorText(e),true);}}
  finally{if(generation===fileGeneration)$("create-submit").disabled=false;}
});
$("digest").addEventListener("input",()=>{++fileGeneration;if($("artifact-file").files.length){$("artifact-file").value="";status("hash-status","Manual digest entered; file selection cleared.");}$("create-submit").disabled=false;});
$("create-form").addEventListener("submit",async e=>{
  e.preventDefault();$("create-submit").disabled=true;$("create-result").hidden=true;created=null;status("create-status","Signing locally…");
  try{
    const digest=$("digest").value.trim().toLowerCase();if(!/^[a-f0-9]{64}$/.test(digest))throw Error("A SHA-256 digest must contain exactly 64 hexadecimal characters.");
    const identifier=$("identifier").value.trim(), description=$("description").value.trim(), orcid=normalizeOrcid($("orcid").value);
    const signer=await identity(orcid);
    const s=createStatement({artifact:{sha256:digest,...(identifier?{identifier}:{})},contributionType:$("type").value,subject:signer.identity,...(description?{description}:{})});
    const receipt=await createReceipt(s,signer);const result=await verifyReceipt(receipt);
    if(!result.valid||!result.subjectSigned)throw Error("Local signature self-check failed.");
    created={receipt,result};fillSummary($("created-summary"),receipt,result);
    $("key-note").textContent=persistent?"The non-exportable signing key is stored in this browser. Clearing site data loses that identity; exported receipts remain verifiable.":"This browser could not persist the signing key. It is available only in this session; exported receipts remain verifiable.";
    $("create-result").hidden=false;status("create-status","Receipt created and verified.");$("create-result").scrollIntoView({block:"nearest",behavior:"smooth"});
  }catch(e){status("create-status",errorText(e),true);}
  finally{$("create-submit").disabled=false;}
});
$("download-created").addEventListener("click",()=>{if(created)exportFile(created.receipt,created.result.statementSha256);});
$("copy-created").addEventListener("click",async()=>{if(!created)return;try{await navigator.clipboard.writeText(JSON.stringify(created.receipt,null,2));status("create-status","Receipt JSON copied.");}catch{status("create-status","Clipboard unavailable. Use Download JSON.",true);}});
$("print-created").addEventListener("click",()=>{if(created)printReceipt("create");});
function invalidate(){++verifyGeneration;verified=null;$("verify-result").hidden=true;$("valid-actions").hidden=true;$("attest-form").hidden=true;status("attest-status","");}
function policyKeys(id){
  const parts=$(id).value.trim().split(/[\s,]+/).filter(Boolean);
  if(parts.some(x=>!keyPattern.test(x)))throw Error("Trust policy entries must be complete OwnWerx key IDs.");
  if(parts.length>64)throw Error("A trust policy supports up to 64 keys per role.");return [...new Set(parts)];
}
function currentPolicy(){return {trustedIndependentKeys:policyKeys("trusted-independent"),trustedInstitutionKeys:policyKeys("trusted-institution"),trustedDisputeKeys:policyKeys("trusted-dispute")};}
function showVerification(receipt,result){
  $("verify-result").hidden=false;$("verify-result").classList.toggle("invalid",!result.valid);
  $("verify-mark").textContent=result.valid?"✓":"×";$("verified-title").textContent=result.valid?"Signed claim verified":"Verification failed";
  $("verified-status").textContent=result.valid?"Cryptographic verification passed. Lifecycle: "+(labels[result.status]||result.status)+". This does not establish scientific validity.":"A proof, statement or required trust binding could not be verified. The receipt is not accepted by this verifier.";
  $("verified-summary").replaceChildren();
  if(result.valid)fillSummary($("verified-summary"),receipt,result);
  renderProofs(result);$("valid-actions").hidden=!result.valid;$("attest-form").hidden=!result.valid;
}
async function verifyInput(){
  const generation=++verifyGeneration;verified=null;$("verify-result").hidden=true;status("verify-status","Checking receipt…");$("verify-submit").disabled=true;
  try{
    const raw=$("receipt-json").value;
    if(new TextEncoder().encode(raw).length>MAX_RECEIPT)throw Error("Receipt exceeds 1 MB.");
    const receipt=JSON.parse(raw);const policy=currentPolicy();const result=await verifyReceipt(receipt,policy);
    if(generation!==verifyGeneration)return;
    if(result.valid)verified={receipt,result};
    showVerification(receipt,result);status("verify-status",result.valid?"Verification complete.":"Receipt not accepted.",!result.valid);
  }catch(e){if(generation===verifyGeneration)status("verify-status",errorText(e),true);}
  finally{if(generation===verifyGeneration)$("verify-submit").disabled=false;}
}
$("receipt-json").addEventListener("input",()=>{invalidate();$("verify-submit").disabled=false;status("verify-status","Receipt changed. Verify again.");});
for(const id of ["trusted-independent","trusted-institution","trusted-dispute"])$(id).addEventListener("input",()=>{invalidate();$("verify-submit").disabled=false;status("verify-status","Trust policy changed. Verify again.");});
$("receipt-file").addEventListener("change",async()=>{
  invalidate();$("verify-submit").disabled=false;
  const file=$("receipt-file").files[0];if(!file){status("verify-status","No receipt selected.");return;}
  const generation=verifyGeneration;
  try{if(file.size>MAX_RECEIPT)throw Error("Receipt exceeds 1 MB.");const raw=await file.text();if(generation!==verifyGeneration)return;$("receipt-json").value=raw;status("verify-status","Receipt loaded.");await verifyInput();}
  catch(e){if(generation===verifyGeneration)status("verify-status",errorText(e),true);}
});
$("verify-form").addEventListener("submit",e=>{e.preventDefault();verifyInput();});
$("open-created").addEventListener("click",()=>{if(!created)return;invalidate();$("receipt-json").value=JSON.stringify(created.receipt,null,2);openPanel("verify",true);verifyInput();});
$("download-verified").addEventListener("click",()=>{if(verified)exportFile(verified.receipt,verified.result.statementSha256);});
$("print-verified").addEventListener("click",()=>{if(verified)printReceipt("verify");});
$("attest-form").addEventListener("submit",async e=>{
  e.preventDefault();if(!verified)return;const snapshot=verified;const button=e.submitter||$("attest-form").querySelector("button");button.disabled=true;status("attest-status","Signing local proof…");
  try{
    const signer=await identity(),role=$("attest-role").value;
    if(role!=="disputant"&&signer.identity.keyId===snapshot.receipt.statement.subject.keyId)throw Error("An independent or institutional attestation requires a distinct signing identity.");
    if(snapshot.receipt.proofs.some(p=>p.role===role&&p.signer.keyId===signer.identity.keyId))throw Error("This key has already signed this role.");
    const proof=await signProof(snapshot.receipt.statement,signer,role);
    if(verified!==snapshot)throw Error("Receipt changed while signing; verify it again.");
    const receipt=structuredClone(snapshot.receipt);receipt.proofs.push(proof);
    const result=await verifyReceipt(receipt,currentPolicy());if(verified!==snapshot)throw Error("Receipt or trust policy changed while signing; verify it again.");if(!result.valid)throw Error("The appended receipt failed verification.");
    receipt.assessment={status:result.status};$("receipt-json").value=JSON.stringify(receipt,null,2);verified={receipt,result};showVerification(receipt,result);$("attest-consent").checked=false;
    status("attest-status","Proof appended. Download the updated receipt. Readers independently evaluate trust.");
  }catch(e){status("attest-status",errorText(e),true);}
  finally{button.disabled=false;}
});
async function manifest(){
  try{
    const response=await fetch("./.well-known/ownwerx.json",{cache:"no-store"});
    if(!response.ok)throw Error("Manifest unavailable.");
    const m=await response.json();
    if(m.protocol!=="OwnWerx"||m.schemaVersion!=="0.1.0"||!["specification","testnet","mainnet"].includes(m.status)||!Array.isArray(m.deployments)||m.canonicalOrigin!=="https://ownwerx.com"||!Array.isArray(m.foundingStewards)||m.foundingStewards.join("|")!=="ScienceWerx Inc.|KNOWDYN"||m.repository!=="https://github.com/OwnWerx/OWNX")throw Error("Invalid reference manifest.");
    if((m.status==="specification"&&m.deployments.length)||(m.status==="testnet"&&(!m.deployments.length||m.deployments.some(d=>d.networkKind!=="testnet")))||(m.status==="mainnet"&&!m.deployments.some(d=>d.networkKind==="mainnet"&&d.chainId===1&&d.role==="OWNX")))throw Error("Manifest deployment state is inconsistent.");
    for(const d of m.deployments){if(!Number.isSafeInteger(d.chainId)||d.chainId<1||!["testnet","mainnet"].includes(d.networkKind)||typeof d.role!=="string"||!/^0x[a-fA-F0-9]{40}$/.test(d.address)||!["transactionHash","runtimeBytecodeKeccak256","abiSha256"].every(k=>/^0x[a-fA-F0-9]{64}$/.test(d[k]))||!/^([a-f0-9]{40})$/.test(d.sourceCommit))throw Error("Malformed deployment entry.");}
    $("manifest-status").textContent=m.status==="specification"?"Specification":m.status==="testnet"?"Testnet reported":"Mainnet reported";
    const dl=$("manifest-details");dl.replaceChildren();row(dl,"Protocol",m.protocol);row(dl,"Schema version",m.schemaVersion);row(dl,"Canonical origin",m.canonicalOrigin);row(dl,"Founding stewards",m.foundingStewards.join(" · "));row(dl,"Deployment records",m.deployments.length);
    $("deployment-list").replaceChildren();
    for(const d of m.deployments){const article=node("article");article.append(node("h3",d.role+" · Chain "+d.chainId));const details=node("dl",undefined,"manifest-details");row(details,"Network",d.networkKind);row(details,"Address",d.address,true);row(details,"Transaction",d.transactionHash,true);row(details,"Runtime Keccak-256",d.runtimeBytecodeKeccak256,true);row(details,"ABI SHA-256",d.abiSha256,true);row(details,"Source commit",d.sourceCommit,true);article.append(details);$("deployment-list").append(article);}
    status("manifest-message",m.deployments.length?"Deployment records are manifest claims. Independently verify on the reported chain and compare the released artefact hashes.":"No live OWNX contract or funded vault is recorded. Receipts work independently of token deployment.");
  }catch(e){$("manifest-status").textContent="Unavailable";$("manifest-details").replaceChildren();$("deployment-list").replaceChildren();status("manifest-message",errorText(e),true);}
}
manifest();
