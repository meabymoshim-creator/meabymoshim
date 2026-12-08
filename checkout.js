(async()=>{
"use strict";
const $=s=>document.querySelector(s),money=n=>"₹"+Number(n||0).toLocaleString("en-IN");
const note=(s,t)=>{const e=$(s);if(e)e.textContent=t};
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const products=(()=>{try{return JSON.parse(localStorage.getItem("meaProducts")||"[]")}catch(_){return []}})();
const buyNow=(()=>{try{return JSON.parse(localStorage.getItem("meaBuyNow")||"null")}catch(_){return null}})();
const bag=(()=>{try{return JSON.parse(localStorage.getItem("moshimBag")||"[]")}catch(_){return []}})();
const isBuyNow=new URLSearchParams(location.search).get("mode")==="buy-now"&&buyNow;
const items=isBuyNow?[buyNow]:bag.map(x=>{const p=products.find(y=>String(y.id)===String(x.id));return p?{...x,id:p.id,name:p.name,price:p.price,image:(p.colorImages&&p.colorImages[x.color])||p.image}:x.productName?{...x,name:x.productName,price:x.productPrice,image:x.productImage||"",id:x.id}:null}).filter(Boolean);
const invalidItems=items.filter(x=>!x.size||!Number.isFinite(Number(x.price))||Number(x.price)<=0);
const total=items.reduce((n,x)=>n+Number(x.price||0)*Math.max(1,Number(x.qty||1)),0);
const summary=$("#checkout-summary");
if(summary){summary.innerHTML='<h2>Your order</h2>'+(items.length?items.map(x=>'<div class="checkout-product"><img src="'+esc(x.image||"")+'" alt=""><div class="checkout-product-info"><strong>'+esc(x.name||"Product")+'</strong><p>Size: '+esc(x.size||"")+(x.color?' · Colour: '+esc(x.color):"")+' · Qty: '+Math.max(1,Number(x.qty||1))+'</p><span>'+money(Number(x.price||0))+'</span></div><b>'+money(Number(x.price||0)*Math.max(1,Number(x.qty||1)))+'</b></div>').join(""):'<p>Your shopping bag is empty. Return to your bag to add products.</p>')+'<div class="checkout-line"><strong>Order total</strong><strong>'+money(total)+'</strong></div>'}
const authBox=$("#checkout-auth"),content=$("#checkout-content");
let orderPlaced=false,profileLoad=0;
if((!items.length||invalidItems.length)&&authBox){authBox.innerHTML='<p>'+(invalidItems.length?'One or more items are missing a valid size or price. Please return to the product page and select a size again.':'Your shopping bag is empty or unavailable.')+'</p><a class="checkout-btn" href="collection.html">CONTINUE SHOPPING</a>';}
function showSignedOut(){
 if(!authBox||!items.length||invalidItems.length)return;
 authBox.hidden=false;
 authBox.innerHTML='<h2>Sign in to continue</h2><p>Your MEA account keeps your orders and delivery details together.</p><a class="checkout-btn" href="account.html?return=checkout">SIGN IN TO YOUR ACCOUNT ↗</a>';
 if(content)content.hidden=true;
}
async function showCustomer(user){
 if(!user)return showSignedOut();
 if(authBox)authBox.hidden=true;
 if(content)content.hidden=false;
 const f=$("#place-order");
 if(!f)return;
 const request=++profileLoad;
 f.elements.fullName.value=user.displayName||"";
 try{
  const profile=await Promise.race([
   MEACLOUD.getCustomerProfile(),
   new Promise((_,reject)=>setTimeout(()=>reject(new Error("profile-timeout")),6000))
  ]);
  if(request!==profileLoad)return;
  f.elements.fullName.value=profile.name||user.displayName||"";
  f.elements.phone.value=profile.phone||"";
 }catch(_){/* Profile prefill is optional; delivery form remains usable. */}
}
if(items.length&&invalidItems.length===0&&authBox)authBox.hidden=true;
if(window.MEACLOUD?.onCustomerChange){
 MEACLOUD.onCustomerChange(user=>{if(user)showCustomer(user);else showSignedOut()});
}else{
 showSignedOut();
}
$("#place-order")?.addEventListener("submit",async e=>{
 e.preventDefault();
 if(orderPlaced)return;
 if(!items.length||invalidItems.length){note("#order-note","Your order has an item with a missing size or price. Please return to the product page and select a valid size.");return}
 const f=e.currentTarget,b=f.querySelector('button[type="submit"]');
 if(!MEACLOUD.currentCustomer()){showSignedOut();note("#order-note","Please sign in to your MEA account before placing the order.");return}
 b.disabled=true;note("#order-note","Placing your order…");
 try{
  const order={items:items.map(x=>({productId:x.id||null,name:String(x.name||""),size:String(x.size||""),color:String(x.color||""),quantity:Math.max(1,Number(x.qty||1)),unitPrice:Number(x.price||0),image:String(x.image||"")})),total,customer:{name:f.elements.fullName.value.trim(),phone:f.elements.phone.value.trim(),address:f.elements.address.value.trim(),city:f.elements.city.value.trim(),pincode:f.elements.pincode.value.trim(),state:f.elements.state.value.trim()},currency:"INR"};
  const id=await MEACLOUD.createOrder(order);
  orderPlaced=true;localStorage.removeItem("meaBuyNow");if(!isBuyNow)localStorage.removeItem("moshimBag");
  location.href="thank-you.html?order="+encodeURIComponent(id);
 }catch(err){
  const code=String(err?.code||"").toLowerCase();
  const message=code.includes("permission-denied")?"Firebase security rules blocked this order. Firestore rules need to be published.":code.includes("unauthenticated")?"Your session expired. Please sign in again.":code.includes("unavailable")||code.includes("network")?"Firebase could not reach Firestore. This can be a Firebase/network endpoint issue even when other websites load. Please retry once.":err.message||"Order could not be saved. Please try again.";
  note("#order-note",message);
 }finally{if(!orderPlaced)b.disabled=false}
});
})();