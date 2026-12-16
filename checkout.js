(()=> {
"use strict";
const $=s=>document.querySelector(s);
const money=n=>"₹"+Number(n||0).toLocaleString("en-IN");
const note=t=>{const e=$("#order-note");if(e)e.textContent=t};
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||"null")??fallback}catch(_){return fallback}};
const products=read("meaProducts",[]);
const buyNow=read("meaBuyNow",null);
const bag=read("moshimBag",[]);
const isBuyNow=new URLSearchParams(location.search).get("mode")==="buy-now"&&buyNow;
const items=isBuyNow?[buyNow]:(Array.isArray(bag)?bag:[]).map(x=>{
 const p=products.find(y=>String(y.id)===String(x.id));
 return p?{...x,id:p.id,name:p.name,price:Number(p.price),image:(p.colorImages&&p.colorImages[x.color])||p.image||""}:
  x&&x.productName?{...x,name:x.productName,price:Number(x.productPrice),image:x.productImage||"",id:x.id}:null;
}).filter(Boolean);
const qty=x=>Math.max(1,Math.min(20,Number.parseInt(x.qty,10)||1));
const invalidItems=items.filter(x=>!x||!String(x.size||"").trim()||!Number.isFinite(Number(x.price))||Number(x.price)<=0);
const total=items.reduce((n,x)=>n+Number(x.price||0)*qty(x),0);
const summary=$("#checkout-summary");
if(summary){
 summary.innerHTML='<h2>Your order</h2>'+
 (items.length?items.map(x=>'<div class="checkout-product"><img src="'+esc(x.image||"")+'" alt=""><div class="checkout-product-info"><strong>'+esc(x.name||"Product")+'</strong><p>Size: '+esc(x.size)+(x.color?' · Colour: '+esc(x.color):'')+' · Qty: '+qty(x)+'</p><span>'+money(x.price)+'</span></div><b>'+money(Number(x.price)*qty(x))+'</b></div>').join(""):'<p>Your shopping bag is empty. Return to the collection to add products.</p>')+
 '<div class="checkout-line"><strong>Payment</strong><span>Cash on Delivery</span></div><div class="checkout-line"><strong>Order total</strong><strong>'+money(total)+'</strong></div>';
}
const authBox=$("#checkout-auth"),content=$("#checkout-content"),form=$("#place-order");
let orderPlaced=false,profileLoad=0;
function showSignedOut(){
 if(!authBox||!items.length||invalidItems.length)return;
 authBox.hidden=false;
 authBox.innerHTML='<h2>Create your MEA account first</h2><p>To place an order, please create an account or sign in. Your selected products will stay saved in your bag.</p><a class="checkout-btn" href="account.html?return=checkout'+(isBuyNow?'&amp;mode=buy-now':'')+'">CREATE ACCOUNT / SIGN IN ↗</a>';
 if(content)content.hidden=true;
}
function showBlocked(message){
 if(authBox){authBox.hidden=false;authBox.innerHTML='<h2>Unable to continue</h2><p>'+esc(message)+'</p><a class="checkout-btn" href="collection.html">CONTINUE SHOPPING</a>';}
 if(content)content.hidden=true;
}
async function showCustomer(user){
 if(!user)return showSignedOut();
 if(authBox)authBox.hidden=true;
 if(content)content.hidden=false;
 if(!form)return;
 const request=++profileLoad;
 form.elements.fullName.value=user.displayName||"";
 try{
  const profile=await Promise.race([MEACLOUD.getCustomerProfile(),new Promise((_,reject)=>setTimeout(()=>reject(new Error("profile-timeout")),6000))]);
  if(request!==profileLoad)return;
  form.elements.fullName.value=profile.name||user.displayName||"";
  form.elements.phone.value=profile.phone||"";
 }catch(_){/* Profile prefill is optional; customer can enter delivery details. */}
}
if(!items.length)showBlocked("Your bag is empty. Add a product before checkout.");
else if(invalidItems.length)showBlocked("A product is missing a valid size or price. Return to the product page, choose a size and try again.");
if(window.MEACLOUD?.onCustomerChange){
 MEACLOUD.onCustomerChange(user=>{if(user)showCustomer(user);else showSignedOut()});
}else showSignedOut();

function validateDelivery(f){
 const name=f.elements.fullName.value.trim(),phone=f.elements.phone.value.replace(/\D/g,"");
 const address=f.elements.address.value.trim(),city=f.elements.city.value.trim();
 const pincode=f.elements.pincode.value.replace(/\D/g,""),state=f.elements.state.value.trim();
 if(name.length<2)return "Please enter your full name.";
 if(!/^[6-9]\d{9}$/.test(phone))return "Enter a valid 10-digit Indian mobile number.";
 if(address.length<8)return "Please enter your complete house, street and area.";
 if(city.length<2)return "Please enter your city.";
 if(!/^\d{6}$/.test(pincode))return "Enter a valid 6-digit PIN code.";
 if(state.length<2)return "Please enter your state.";
 return "";
}
form?.addEventListener("submit",async e=>{
 e.preventDefault();
 if(orderPlaced)return;
 if(!items.length||invalidItems.length){note("Your order has an item with a missing size or price. Return to the product page and select a valid size.");return;}
 const f=e.currentTarget,b=f.querySelector('button[type="submit"]');
 const user=MEACLOUD?.currentCustomer?.();
 if(!user){showSignedOut();note("Please sign in to your MEA account before placing the order.");return;}
 const validation=validateDelivery(f);
 if(validation){note(validation);return;}
 const customer={name:f.elements.fullName.value.trim(),phone:f.elements.phone.value.replace(/\D/g,""),address:f.elements.address.value.trim(),city:f.elements.city.value.trim(),pincode:f.elements.pincode.value.replace(/\D/g,""),state:f.elements.state.value.trim()};
 const order={items:items.map(x=>({productId:x.id??null,name:String(x.name||"").trim(),size:String(x.size||"").trim(),color:String(x.color||""),quantity:qty(x),unitPrice:Number(x.price),image:String(x.image||"")})),total,customer,currency:"INR"};
 b.disabled=true;b.setAttribute("aria-busy","true");b.textContent="PLACING ORDER…";note("Saving your order securely. Please do not refresh this page.");
 try{
  const id=await MEACLOUD.createOrder(order);
  orderPlaced=true;
  localStorage.removeItem("meaBuyNow");
  if(!isBuyNow)localStorage.removeItem("moshimBag");
  location.href="thank-you.html?order="+encodeURIComponent(id);
 }catch(err){
  const code=String(err?.code||"").toLowerCase();
  const message=code.includes("permission-denied")?"Firebase security rules blocked this order (permission-denied). Check the published rules and signed-in customer UID.":
   code.includes("unauthenticated")?"Your MEA sign-in session expired. Sign in again, then retry.":
   code==="mea/timeout"?(err?.message||"Firestore could not confirm the order save. Check Manage → Orders before retrying; the same order ID is retained."):
   code.includes("unavailable")||code.includes("network")||code.includes("failed-precondition")?"Firebase could not complete the connection ("+code+"). Your bag is still saved; please try again after the connection is restored.":
   (err?.code?err.code+": ":"")+(err?.message||"The order could not be saved. Your bag has been kept.");
  note(message);
 }finally{
  if(!orderPlaced){b.disabled=false;b.removeAttribute("aria-busy");b.innerHTML='PLACE ORDER <b aria-hidden="true">↗</b>';}
 }
});
})();