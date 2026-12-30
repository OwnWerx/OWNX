/* SPDX-License-Identifier: UNLICENSED
 * Portable ProCont receipt profile v0.1. No network, wallet, or external package.
 * This module verifies signed statements, not scientific merit or ORCID ownership.
 */
const encoder = new TextEncoder();
const version = "0.1.0";
const roles = ["subject","independent-verifier","institutional-verifier","disputant"];
const types = ["Authorship","PeerReview","Editorial","Replication","Dataset","Software","Other"];
const states = ["self-declared","independently-attested","institutionally-verified","disputed"];
const hashPattern = /^[0-9a-f]{64}$/;
const orcidPattern = /^https:\/\/orcid\.org\/[0-9]{4}-[0-9]{4}-[0-9]{4}-[0-9]{3}[0-9X]$/;
const keyPattern = /^urn:ownwerx:key:sha256:[0-9a-f]{64}$/;
const b64Pattern = /^[A-Za-z0-9_-]+$/;
const validString = s => typeof s === "string" && !/[\uD800-\uDFFF]/u.test(s);
const obj = o => o !== null && typeof o === "object" && !Array.isArray(o) && (Object.getPrototypeOf(o) === Object.prototype || Object.getPrototypeOf(o) === null);

function keys(o, required, optional=[]) {
  if (!obj(o) || required.some(k => !Object.hasOwn(o,k)) || Object.keys(o).some(k => !required.includes(k) && !optional.includes(k))) throw Error("Invalid object shape");
}
function str(s,max=512) {if (!validString(s)||!s.length||s.length>max) throw Error("Invalid string");}
function h(s) { if (typeof s!=="string" || !hashPattern.test(s)) throw Error("Invalid SHA-256 digest"); }
function id(i) {
  keys(i,["keyId"],["orcid"]); str(i.keyId,1024);
  if (!keyPattern.test(i.keyId)) throw Error("Unsupported browser key ID");
  if (Object.hasOwn(i,"orcid") && (typeof i.orcid!=="string"||!orcidPattern.test(i.orcid))) throw Error("Invalid ORCID URI");
}
function validStatement(s) {
  keys(s,["artifact","contributionType","subject","issuedAt","nonce"],["description"]);
  keys(s.artifact,["sha256"],["identifier"]); h(s.artifact.sha256);
  if (Object.hasOwn(s.artifact,"identifier")) str(s.artifact.identifier);
  if (!types.includes(s.contributionType)) throw Error("Unknown contribution type");
  id(s.subject);
  if (typeof s.issuedAt!=="string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(s.issuedAt) ||
      !Number.isFinite(Date.parse(s.issuedAt)) || new Date(s.issuedAt).toISOString()!==s.issuedAt) throw Error("Invalid timestamp; require UTC ISO milliseconds");
  h(s.nonce); if (Object.hasOwn(s,"description")) str(s.description,500);
}
function validAssessment(a) {
  keys(a,["status"],["policyUri","evidenceReceiptIds"]);
  if (!states.includes(a.status)) throw Error("Unknown assessment state");
  if (Object.hasOwn(a,"policyUri")) {str(a.policyUri,1024); if (!/^[A-Za-z][A-Za-z0-9+.-]*:/.test(a.policyUri)) throw Error("Invalid policy URI");}
  if (Object.hasOwn(a,"evidenceReceiptIds")) {
    if (!Array.isArray(a.evidenceReceiptIds) || new Set(a.evidenceReceiptIds).size!==a.evidenceReceiptIds.length) throw Error("Invalid evidence IDs");
    a.evidenceReceiptIds.forEach(h);
  }
}
function publicJwk(j) {
  keys(j,["kty","crv","x","y"]);
  if(j.kty!=="EC"||j.crv!=="P-256"||typeof j.x!=="string"||typeof j.y!=="string"||j.x.length!==43||j.y.length!==43||unb64(j.x).length!==32||unb64(j.y).length!==32) throw Error("Invalid public JWK");
  return j;
}
function b64(bytes) { return btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,""); }
function unb64(s) {
  if(typeof s!=="string"||!b64Pattern.test(s)||s.length%4===1) throw Error("Invalid base64url");
  const bytes=Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));
  if(b64(bytes)!==s) throw Error("Noncanonical base64url");
  return bytes;
}
function hex(bytes) { return Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join(""); }

/// RFC 8785 compatible for the profile's I-JSON data subset (no fractional
/// or unsafe numeric values, lone surrogates, undefined, sparse arrays).
export function canonicalize(v) {
  if (v===null || typeof v==="boolean") return JSON.stringify(v);
  if (typeof v==="string" && validString(v)) return JSON.stringify(v);
  if (Number.isSafeInteger(v)) return JSON.stringify(v);
  if (Array.isArray(v)) {
    if(Array.from({length:v.length},(_,i)=>i).some(i=>!Object.hasOwn(v,i))) throw Error("Sparse array");
    return "["+v.map(canonicalize).join(",")+"]";
  }
  if (obj(v)) return "{"+Object.keys(v).sort().map(k=>canonicalize(k)+":"+canonicalize(v[k])).join(",")+"}";
  throw Error("Unsupported canonical value");
}
export async function sha256(bytes) {
  if (!(bytes instanceof Uint8Array) && !(bytes instanceof ArrayBuffer)) throw Error("Expected bytes");
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)));
}
export async function statementDigest(statement) {validStatement(statement); return sha256(encoder.encode(canonicalize(statement)));}
async function keyId(jwk) { return "urn:ownwerx:key:sha256:"+await sha256(encoder.encode(canonicalize(publicJwk(jwk)))); }
export async function generateSigningIdentity(orcid) {
  const pair=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},false,["sign","verify"]);
  const {kty,crv,x,y}=await crypto.subtle.exportKey("jwk",pair.publicKey);
  const publicKeyJwk={kty,crv,x,y};
  const identity={keyId:await keyId(publicKeyJwk),...(orcid===undefined?{}:{orcid})};
  id(identity);
  return {identity,publicKeyJwk,privateKey:pair.privateKey};
}
export function createStatement({artifact,contributionType,subject,issuedAt=new Date().toISOString(),description}) {
  const statement={artifact,contributionType,subject,issuedAt,nonce:hex(crypto.getRandomValues(new Uint8Array(32))),...(description===undefined?{}:{description})};
  validStatement(statement);
  return structuredClone(statement);
}
function signingInput(digest,role,signer) {
  const header={alg:"ES256",kid:signer.keyId,typ:"ownwerx-procont+jws"};
  const payload={protocol:"OwnWerx.ProCont.Receipt",schemaVersion:version,statementSha256:digest,role,signer};
  return b64(encoder.encode(canonicalize(header)))+"."+b64(encoder.encode(canonicalize(payload)));
}
export async function signProof(statement,signingIdentity,role="subject") {
  const {identity:signer,publicKeyJwk,privateKey}=signingIdentity;
  id(signer);
  if(!roles.includes(role)||await keyId(publicKeyJwk)!==signer.keyId) throw Error("Invalid signer");
  const input=signingInput(await statementDigest(statement),role,signer);
  if(role==="subject" && canonicalize(signer)!==canonicalize(statement.subject)) throw Error("Subject mismatch");
  const signature=new Uint8Array(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},privateKey,encoder.encode(input)));
  if(signature.length!==64) throw Error("Unexpected ES256 signature encoding");
  const proof={role,signer:structuredClone(signer),format:"JWS-ES256",publicKeyJwk:structuredClone(publicKeyJwk),signature:input+"."+b64(signature)};
  if(!await verifyProof(statement,proof)) throw Error("Private key does not match identity");
  return proof;
}
export async function verifyProof(statement,proof) {
  try {
    keys(proof,["role","signer","format","publicKeyJwk","signature"]);
    if(proof.format!=="JWS-ES256"||!roles.includes(proof.role)) return false;
    id(proof.signer); publicJwk(proof.publicKeyJwk);
    if(await keyId(proof.publicKeyJwk)!==proof.signer.keyId) return false;
    if(proof.role==="subject" && canonicalize(proof.signer)!==canonicalize(statement.subject)) return false;
    str(proof.signature,16384);
    const parts=proof.signature.split(".");
    const expected=signingInput(await statementDigest(statement),proof.role,proof.signer);
    if(parts.length!==3 || parts[0]+"."+parts[1]!==expected) return false;
    const sig=unb64(parts[2]); if(sig.length!==64) return false;
    const key=await crypto.subtle.importKey("jwk",proof.publicKeyJwk,{name:"ECDSA",namedCurve:"P-256"},false,["verify"]);
    return await crypto.subtle.verify({name:"ECDSA",hash:"SHA-256"},key,sig,encoder.encode(expected));
  } catch {return false;}
}
export async function createReceipt(statement,signingIdentity) {
  return {schemaVersion:version,statement:structuredClone(statement),proofs:[await signProof(statement,signingIdentity)],assessment:{status:"self-declared"}};
}
/// Trust policy is supplied by the consuming application, never by the receipt.
/// No key ID or ORCID URI constitutes institutional accreditation by itself.
export async function verifyReceipt(receipt,policy={}) {
  const invalid={valid:false,status:null,subjectSigned:false,statementSha256:null,proofs:[]};
  try {
    keys(receipt,["schemaVersion","statement","proofs","assessment"]);
    if(receipt.schemaVersion!==version || !Array.isArray(receipt.proofs) || !receipt.proofs.length || receipt.proofs.length>64) return invalid;
    validAssessment(receipt.assessment);
    const digest=await statementDigest(receipt.statement);
    const proofs=await Promise.all(receipt.proofs.map(async proof=>({role:proof.role,keyId:proof.signer?.keyId,valid:await verifyProof(receipt.statement,proof)})));
    const subject=receipt.statement.subject.keyId;
    const subjectSigned=proofs.some(p=>p.valid&&p.role==="subject"&&p.keyId===subject);
    const trusted=(role,field)=>proofs.some(p=>p.valid&&p.role===role&&p.keyId!==subject&&Array.isArray(policy[field])&&policy[field].includes(p.keyId));
    const disputed=trusted("disputant","trustedDisputeKeys")||proofs.some(p=>p.valid&&p.role==="disputant"&&p.keyId===subject);
    const institutional=trusted("institutional-verifier","trustedInstitutionKeys");
    const independent=trusted("independent-verifier","trustedIndependentKeys");
    const valid=proofs.every(p=>p.valid)&&(subjectSigned||institutional||independent);
    return {valid,status:valid?(disputed?"disputed":institutional?"institutionally-verified":independent?"independently-attested":"self-declared"):null,subjectSigned,statementSha256:digest,proofs};
  } catch {return invalid;}
}
