/* MEA catalogue sync + verified owner access. Uses MEA’s separate Firebase project. */
(function(){
"use strict";
const cfg={apiKey:"AIzaSyCuT_HxREF5tHOeLOZMgyxR-IIhAE0d5yM",authDomain:"mea-store-bymoshim.firebaseapp.com",projectId:"mea-store-bymoshim",storageBucket:"mea-store-bymoshim.firebasestorage.app",messagingSenderId:"541768353326",appId:"1:541768353326:web:2bf105783f95ba8e4701bf"};
const ADMIN="meabymoshim@gmail.com",KEYS=["meaProducts","meaCategories","meaHeroSlides","meaFeaturedCategories","meaCategoryCovers","meaAboutPhotos","meaFounderPhoto","meaFounderName","meaFounderDescription","meaOtherPhotos"];
let auth,db,admin=null,ready=false;
function localSet(k,v){localStorage.setItem(k,JSON.stringify(v))}
function restValue(v){
 if(v===null)return {nullValue:"NULL_VALUE"};
 if(typeof v==="string")return {stringValue:v};
 if(typeof v==="boolean")return {booleanValue:v};
 if(typeof v==="number")return Number.isInteger(v)?{integerValue:String(v)}:{doubleValue:v};
 if(Array.isArray(v))return {arrayValue:{values:v.map(restValue)}};
 if(v&&typeof v==="object"){const fields={};Object.keys(v).forEach(k=>{if(v[k]!==undefined)fields[k]=restValue(v[k])});return {mapValue:{fields}};}
 return {nullValue:null};
}
function fromRestValue(v){
 if(!v||typeof v!=="object")return null;
 if("stringValue"in v)return v.stringValue;
 if("integerValue"in v)return Number(v.integerValue);
 if("doubleValue"in v)return Number(v.doubleValue);
 if("booleanValue"in v)return v.booleanValue;
 if("nullValue"in v)return null;
 if("timestampValue"in v)return v.timestampValue;
 if("arrayValue"in v)return (v.arrayValue.values||[]).map(fromRestValue);
 if("mapValue"in v){const o={};Object.keys(v.mapValue.fields||{}).forEach(k=>o[k]=fromRestValue(v.mapValue.fields[k]));return o;}
 return null;
}
function fromRestDocument(doc){
 const out={};Object.keys(doc&&doc.fields||{}).forEach(k=>out[k]=fromRestValue(doc.fields[k]));
 const name=String(doc&&doc.name||"");const parts=name.split("/");out.id=parts.pop();const customerIndex=parts.lastIndexOf("customers");if(customerIndex>=0)out.customerUid=parts[customerIndex+1]||"";return out;
}
async function restCall(path,token,options={}){
 const url="https://firestore.googleapis.com/v1/projects/"+cfg.projectId+"/databases/(default)/documents"+(String(path).startsWith(":")?path:"/"+path)+(options.query||"");
 const controller=typeof AbortController!=="undefined"?new AbortController():null;
 const timer=controller?setTimeout(()=>controller.abort(),15000):null;
 let response;
 try{
  response=await fetch(url,{method:options.method||"GET",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:options.body?JSON.stringify(options.body):undefined,signal:controller?controller.signal:options.signal});
 }catch(e){
  const x=new Error("Firestore HTTPS connection failed: "+(e&&e.name==="AbortError"?"request timed out after 15 seconds":e&&e.message||"Network request failed."));
  x.code="mea/rest-network";throw x;
 }finally{if(timer)clearTimeout(timer)}
 let data={};try{data=await response.json()}catch(_){}
 if(!response.ok){
  const status=data.error&&data.error.status||"HTTP_"+response.status;
  const e=new Error(data.error&&data.error.message||("Firestore REST request failed ("+response.status+")."));
  e.code=status==="PERMISSION_DENIED"?"permission-denied":status==="UNAUTHENTICATED"?"unauthenticated":status==="NOT_FOUND"?"not-found":status==="ALREADY_EXISTS"?"already-exists":status==="FAILED_PRECONDITION"?"failed-precondition":status==="INVALID_ARGUMENT"?"invalid-argument":status==="UNAVAILABLE"?"unavailable":"mea/rest-"+String(status).toLowerCase();
  throw e;
 }
 return data;
}
async function restCreateOrder(uid,id,payload,token){
 const path="customers/"+encodeURIComponent(uid)+"/orders/"+encodeURIComponent(id);
 const body={fields:{}};Object.keys(payload).forEach(k=>{if(payload[k]!==undefined)body.fields[k]=restValue(payload[k])});
 try{
  await restCall(path,token,{method:"PATCH",query:"?currentDocument.exists=false",body});
  return id;
 }catch(e){
  if(e.code!=="already-exists"&&e.code!=="failed-precondition")throw e;
  const existing=await restCall(path,token);
  const saved=fromRestDocument(existing);
  if(saved.uid===uid&&saved.id===id&&Number(saved.total)===Number(payload.total))return id;
  throw Object.assign(new Error("This order ID already exists with different order details. Please contact MEA before retrying."),{code:"mea/order-id-conflict"});
 }
}
async function restQueryOrders(token,uid){
 const structuredQuery={from:[{collectionId:"orders",allDescendants:true}],orderBy:[{field:{fieldPath:"createdAt"},direction:"DESCENDING"}],limit:200};
 if(uid)structuredQuery.where={fieldFilter:{field:{fieldPath:"uid"},op:"EQUAL",value:{stringValue:uid}}};
 const rows=await restCall(":runQuery",token,{method:"POST",body:{structuredQuery}});
 return (Array.isArray(rows)?rows:[]).filter(x=>x.document).map(x=>fromRestDocument(x.document));
}
async function restUpdateOrder(uid,orderId,status,token){
 const path="customers/"+encodeURIComponent(uid)+"/orders/"+encodeURIComponent(orderId);
 const body={fields:{status:restValue(status),updatedAt:restValue(new Date().toISOString())}};
 return restCall(path,token,{method:"PATCH",query:"?updateMask.fieldPaths=status&updateMask.fieldPaths=updatedAt",body});
}

const OTHER_PHOTO_TARGETS={approach:["meaOther-approach",".story-image"],campaign:["meaOther-campaign",".new-wave-image"],manifesto:["meaOther-manifesto",".manifesto-backdrop"],gift:["meaOther-gift",".gift-visual"]};
function applyOtherPhotos(){
 let data={};try{data=JSON.parse(localStorage.getItem("meaOtherPhotos")||"{}")||{}}catch(_){}
 Object.keys(OTHER_PHOTO_TARGETS).forEach(key=>{
  const target=OTHER_PHOTO_TARGETS[key],img=document.getElementById(target[0]);if(!img)return;
  const has=Object.prototype.hasOwnProperty.call(data,key),wrap=img.closest(target[1]);
  if(wrap)wrap.style.display=has&&!data[key]?"none":"";
  if(has&&data[key]){if(img.getAttribute("src")!==data[key])img.src=data[key]}
  else if(!has)img.style.display="";
 });
}
applyOtherPhotos();
window.addEventListener("mea:catalogue-ready",applyOtherPhotos);
window.addEventListener("mea:catalogue-updated",applyOtherPhotos);

async function read(){
 if(!db){window.dispatchEvent(new CustomEvent("mea:catalogue-ready"));return;}
 try{const s=await db.collection("site").doc("catalogue").get();if(s.exists){const d=s.data()||{};let changed=false;
 KEYS.forEach(k=>{if(Object.prototype.hasOwnProperty.call(d,k)){const v=JSON.stringify(d[k]);if(localStorage.getItem(k)!==v){localStorage.setItem(k,v);changed=true}}});
 if(changed)window.dispatchEvent(new CustomEvent("mea:catalogue-updated",{detail:d}));
 }}catch(e){console.warn("MEA catalogue sync:",e.message||e)}
 finally{window.dispatchEvent(new CustomEvent("mea:catalogue-ready"))}
}
const api={
 get admin(){return admin},
 async signIn(email,password){await ready;if(String(email).toLowerCase()!==ADMIN)throw Error("This account is not authorised for MEA management.");const c=await auth.signInWithEmailAndPassword(email,password);if(!c.user.emailVerified){try{await c.user.sendEmailVerification()}catch(e){await auth.signOut();throw Error("Could not send verification email: "+(e.message||"Please try again."))}await auth.signOut();throw Error("Verification email sent to "+ADMIN+". Open the email and verify your address, then sign in again.")}if(c.user.email.toLowerCase()!==ADMIN){await auth.signOut();throw Error("Owner account only.")}admin=c.user;return c.user},
 async signOut(){await auth.signOut();admin=null},
 async reset(email){await ready;if(String(email).toLowerCase()!==ADMIN)throw Error("Enter the owner email address.");return auth.sendPasswordResetEmail(email)},
 async save(values){
  await ready;
  if(!admin||!admin.emailVerified||admin.email.toLowerCase()!==ADMIN)throw Error("Verified owner sign-in required.");
  const user=auth.currentUser;
  if(!user)throw Error("Your owner session expired. Sign in again.");
  const clean={updatedAt:new Date().toISOString()};
  KEYS.forEach(k=>{if(Object.prototype.hasOwnProperty.call(values,k))clean[k]=values[k]});
  const body={fields:{}};
  Object.keys(clean).forEach(k=>{body.fields[k]=restValue(clean[k])});
  const mask=Object.keys(clean).map(k=>"updateMask.fieldPaths="+encodeURIComponent(k)).join("&");
  const token=await user.getIdToken();
  // Use authenticated Firestore REST PATCH with an explicit 15-second timeout.
  // This avoids an SDK write that can remain pending indefinitely when WebChannel is offline.
  await restCall("site/catalogue",token,{method:"PATCH",query:"?"+mask,body});
  KEYS.forEach(k=>{if(k in clean)localSet(k,clean[k])});
  window.dispatchEvent(new CustomEvent("mea:catalogue-updated",{detail:clean}));
  return true
 },
 async customerSignUp(name,email,password,phone){await ready;const c=await auth.createUserWithEmailAndPassword(email,password);await c.user.updateProfile({displayName:name});await db.collection("customers").doc(c.user.uid).set({name,email,phone,createdAt:firebase.firestore.FieldValue.serverTimestamp()},{merge:true});return c.user},
 async customerSignIn(email,password){await ready;const c=await auth.signInWithEmailAndPassword(email,password);return c.user},
 async customerSignInWithGoogle(){await ready;const provider=new firebase.auth.GoogleAuthProvider();provider.setCustomParameters({prompt:"select_account"});try{const result=await auth.signInWithPopup(provider);return result.user}catch(e){if(["auth/popup-blocked","auth/operation-not-supported-in-this-environment","auth/web-storage-unsupported"].includes(e.code)){await auth.signInWithRedirect(provider);return null}throw e}},
 async resetCustomerPassword(email){await ready;const value=String(email||"").trim();if(!value)throw Error("Enter your Gmail address first.");if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))throw Error("Enter a valid email address.");return auth.sendPasswordResetEmail(value,{url:location.origin+"/account.html",handleCodeInApp:false})},
 async getCustomerProfile(){await ready;const u=auth.currentUser;if(!u)throw Error("Please sign in to continue.");const snap=await db.collection("customers").doc(u.uid).get();return snap.exists?snap.data():{name:u.displayName||"",email:u.email||""}},
 async customerSignOut(){await auth.signOut()},
 currentCustomer(){return auth&&auth.currentUser?auth.currentUser:null},
 onCustomerChange(callback){if(!auth)return ()=>{};return auth.onAuthStateChanged(callback)},
 async createOrder(order){
  await ready;
  const u=auth.currentUser;
  if(!u)throw Object.assign(new Error("Please sign in or create an account before placing the order."),{code:"auth/unauthenticated"});
  if(!order||!Array.isArray(order.items)||order.items.length<1||order.items.length>30)throw Object.assign(new Error("Your order must contain between 1 and 30 items."),{code:"mea/invalid-order"});
  if(!order.customer||typeof order.customer!=="object")throw Object.assign(new Error("Delivery details are incomplete."),{code:"mea/invalid-order"});
  const pendingKey="meaPendingOrder:"+u.uid;
  let pending=null;
  try{pending=JSON.parse(localStorage.getItem(pendingKey)||"null")}catch(_){}
  if(!pending||!pending.id||JSON.stringify(pending.order)!==JSON.stringify(order)){
   pending={id:db.collection("customers").doc(u.uid).collection("orders").doc().id,order};
   localStorage.setItem(pendingKey,JSON.stringify(pending));
  }
  const ref=db.collection("customers").doc(u.uid).collection("orders").doc(pending.id);
  const now=new Date().toISOString();
  const payload={...order,uid:u.uid,email:u.email||"",status:"New",paymentMethod:"Cash on Delivery",createdAt:now,updatedAt:now};
  try{
   const token=await u.getIdToken();
   // Use Firestore's authenticated HTTPS document API first. It still enforces
   // the published Firestore Security Rules, but avoids a stalled SDK WebChannel.
   await restCreateOrder(u.uid,pending.id,payload,token);
   localStorage.removeItem(pendingKey);
   return pending.id;
  }catch(restError){
   // Keep the SDK path as a fallback for browsers/networks where REST is blocked.
   if(restError.code==="permission-denied"||restError.code==="unauthenticated"||restError.code==="mea/order-id-conflict")throw restError;
   console.warn("MEA Firestore REST order save unavailable; trying SDK:",restError.code||restError.message);
   let timer;
   try{
    await db.enableNetwork();
    const write=ref.set(payload);
    const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{const e=new Error("Both Firestore HTTPS and SDK writes failed to confirm. Last HTTPS error: "+(restError.message||restError));e.code="mea/timeout";reject(e)},20000)});
    await Promise.race([write,timeout]);
    localStorage.removeItem(pendingKey);
    return ref.id;
   }catch(e){
    console.error("MEA Firestore order write error:",e.code||"unknown",e.message||e,"REST attempt:",restError.code||"unknown",restError.message||restError);
    throw e;
   }finally{if(timer)clearTimeout(timer)}
  }
 },
 async listAllOrders(){await ready;if(!admin||!admin.emailVerified||String(admin.email||"").toLowerCase()!==ADMIN)throw Error("Verified owner sign-in required.");try{const snap=await db.collectionGroup("orders").orderBy("createdAt","desc").limit(200).get({source:"server"});return snap.docs.map(d=>({...d.data(),id:d.id,customerUid:d.ref.parent.parent?d.ref.parent.parent.id:""}))}catch(sdkError){console.warn("MEA SDK order list unavailable; trying authenticated REST:",sdkError.code||sdkError.message);const token=await auth.currentUser.getIdToken();return restQueryOrders(token,null)}},
 async updateOrderStatus(customerUid,orderId,status){await ready;if(!admin||!admin.emailVerified||String(admin.email||"").toLowerCase()!==ADMIN)throw Error("Verified owner sign-in required.");const allowed=["New","Confirmed","Packed","Shipped","Delivered","Cancelled"];if(!allowed.includes(status))throw Error("Invalid order status.");if(!customerUid||!orderId)throw Error("Order reference is missing.");try{await db.collection("customers").doc(customerUid).collection("orders").doc(orderId).update({status,updatedAt:firebase.firestore.FieldValue.serverTimestamp()})}catch(sdkError){console.warn("MEA SDK order update unavailable; trying authenticated REST:",sdkError.code||sdkError.message);const token=await auth.currentUser.getIdToken();await restUpdateOrder(customerUid,orderId,status,token)}return true},
 async listCustomerOrders(){await ready;const u=auth.currentUser;if(!u)throw Error("Please sign in to view your orders.");try{const s=await db.collection("customers").doc(u.uid).collection("orders").orderBy("createdAt","desc").get({source:"server"});return s.docs.map(d=>({id:d.id,...d.data()}))}catch(sdkError){console.warn("MEA SDK customer orders unavailable; trying authenticated REST:",sdkError.code||sdkError.message);const token=await u.getIdToken();return restQueryOrders(token,u.uid)}},
 async refresh(){await ready;await read()}
};
window.MEACLOUD=api;
const boot=(async()=>{if(!window.firebase)throw Error("Firebase libraries did not load.");if(!firebase.apps.length)firebase.initializeApp(cfg);auth=firebase.auth();db=firebase.firestore();
// Keep the Firestore SDK default transport; do not override host or polling settings.
auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(e=>console.warn("MEA auth persistence:",e.message||e));auth.onAuthStateChanged(u=>{admin=u&&u.emailVerified&&String(u.email||"").toLowerCase()===ADMIN?u:null;window.dispatchEvent(new CustomEvent("mea:admin-state",{detail:{admin:!!admin}}))});return true})();
ready=boot;
boot.then(()=>read()).catch(e=>{console.error("MEA Firebase startup:",e);window.dispatchEvent(new CustomEvent("mea:cloud-error",{detail:{message:e.message||"Firebase could not start."}}))});
})();