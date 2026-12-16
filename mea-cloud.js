/* MEA catalogue sync + verified owner access. Uses MEA’s separate Firebase project. */
(function(){
"use strict";
const cfg={apiKey:"AIzaSyCuT_HxREF5tHOeLOZMgyxR-IIhAE0d5yM",authDomain:"mea-store-bymoshim.firebaseapp.com",projectId:"mea-store-bymoshim",storageBucket:"mea-store-bymoshim.firebasestorage.app",messagingSenderId:"541768353326",appId:"1:541768353326:web:2bf105783f95ba8e4701bf"};
const ADMIN="meabymoshim@gmail.com",KEYS=["meaProducts","meaCategories","meaHeroSlides","meaFeaturedCategories","meaCategoryCovers","meaAboutPhotos","meaFounderPhoto","meaFounderName","meaFounderDescription","meaOtherPhotos"];
let auth,db,admin=null,ready=false;
function localSet(k,v){localStorage.setItem(k,JSON.stringify(v))}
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
 async save(values){await ready;if(!admin||!admin.emailVerified||admin.email.toLowerCase()!==ADMIN)throw Error("Verified owner sign-in required.");const clean={updatedAt:firebase.firestore.FieldValue.serverTimestamp()};KEYS.forEach(k=>{if(Object.prototype.hasOwnProperty.call(values,k))clean[k]=values[k]});await db.collection("site").doc("catalogue").set(clean,{merge:true});KEYS.forEach(k=>{if(k in clean)localSet(k,clean[k])});window.dispatchEvent(new CustomEvent("mea:catalogue-updated",{detail:clean}));return true},
 async customerSignUp(name,email,password,phone){await ready;const c=await auth.createUserWithEmailAndPassword(email,password);await c.user.updateProfile({displayName:name});await db.collection("customers").doc(c.user.uid).set({name,email,phone,createdAt:firebase.firestore.FieldValue.serverTimestamp()},{merge:true});return c.user},
 async customerSignIn(email,password){await ready;const c=await auth.signInWithEmailAndPassword(email,password);return c.user},
 async resetCustomerPassword(email){await ready;const value=String(email||"").trim();if(!value)throw Error("Enter your email address first.");return auth.sendPasswordResetEmail(value)},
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
  const payload={...order,uid:u.uid,email:u.email||"",status:"New",paymentMethod:"Cash on Delivery",createdAt:firebase.firestore.FieldValue.serverTimestamp(),updatedAt:firebase.firestore.FieldValue.serverTimestamp()};
  let timer;
  try{
   // Use the SDK's default transport. Do not override Firestore host/long-polling settings.
   await db.enableNetwork();
   // Refresh the signed-in user's token before sending the protected write.
   await u.getIdToken();
   const write=ref.set(payload);
   const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{
    const e=new Error("Firestore did not confirm the order within 30 seconds. The order ID is saved for a safe retry; check Manage → Orders before trying again.");
    e.code="mea/timeout";
    reject(e);
   },30000)});
   await Promise.race([write,timeout]);
   localStorage.removeItem(pendingKey);
   return ref.id;
  }catch(e){
   console.error("MEA Firestore order write error:",e.code||"unknown",e.message||e);
   throw e;
  }finally{if(timer)clearTimeout(timer)}
 },
 async listAllOrders(){await ready;if(!admin||!admin.emailVerified||String(admin.email||"").toLowerCase()!==ADMIN)throw Error("Verified owner sign-in required.");const snap=await db.collectionGroup("orders").orderBy("createdAt","desc").limit(200).get();return snap.docs.map(d=>({...d.data(),id:d.id,customerUid:d.ref.parent.parent?d.ref.parent.parent.id:""}))},
 async updateOrderStatus(customerUid,orderId,status){await ready;if(!admin||!admin.emailVerified||String(admin.email||"").toLowerCase()!==ADMIN)throw Error("Verified owner sign-in required.");const allowed=["New","Confirmed","Packed","Shipped","Delivered","Cancelled"];if(!allowed.includes(status))throw Error("Invalid order status.");if(!customerUid||!orderId)throw Error("Order reference is missing.");await db.collection("customers").doc(customerUid).collection("orders").doc(orderId).update({status,updatedAt:firebase.firestore.FieldValue.serverTimestamp()});return true},
 async listCustomerOrders(){await ready;const u=auth.currentUser;if(!u)throw Error("Please sign in to view your orders.");const s=await db.collection("customers").doc(u.uid).collection("orders").orderBy("createdAt","desc").get();return s.docs.map(d=>({id:d.id,...d.data()}))},
 async refresh(){await ready;await read()}
};
window.MEACLOUD=api;
const boot=(async()=>{if(!window.firebase)throw Error("Firebase libraries did not load.");if(!firebase.apps.length)firebase.initializeApp(cfg);auth=firebase.auth();db=firebase.firestore();// Keep the Firestore SDK default transport; custom polling overrides caused host-setting warnings.auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(e=>console.warn("MEA auth persistence:",e.message||e));auth.onAuthStateChanged(u=>{admin=u&&u.emailVerified&&String(u.email||"").toLowerCase()===ADMIN?u:null;window.dispatchEvent(new CustomEvent("mea:admin-state",{detail:{admin:!!admin}}))});return true})();
ready=boot;
boot.then(()=>read()).catch(e=>{console.error("MEA Firebase startup:",e);window.dispatchEvent(new CustomEvent("mea:cloud-error",{detail:{message:e.message||"Firebase could not start."}}))});
})();