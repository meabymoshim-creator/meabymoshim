(()=>{
"use strict";
const $=s=>document.querySelector(s),money=n=>"₹"+Number(n||0).toLocaleString("en-IN");
const note=(s,t)=>{const e=$(s);if(e)e.textContent=t};
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;", "'":"&#39;"}[c]));
const products=(()=>{try{return JSON.parse(localStorage.getItem("meaProducts")||"[]")}catch(_){return []}})();
const buyNow=(()=>{try{return JSON.parse(localStorage.getItem("meaBuyNow")||"null")}catch(_){return null}})();
const bag=(()=>{try{return JSON.parse(localStorage.getItem("moshimBag")||"[]")}catch(_){return []}})();
const isBuyNow=new URLSearchParams(location.search).get("mode")==="buy-now"&&buyNow;
const items=isBuyNow?[buyNow]:bag.map(x=>{const p=products.find(y=>String(y.id)===String(x.id));return p?{...x,name:p.name,price:p.price,image:(p.colorImages&&p.colorImages[x.color])||p.image}:null}).filter(Boolean);
const total=items.reduce((n,x)=>n+Number(x.price||0)*Math.max(1,Number(x.qty||1)),0);
const summary=$("#checkout-summary");
if(summary){summary.innerHTML=items.map(x=>'<div class="checkout-line"><span>'+esc(x.name)+' · '+esc(x.color||"")+' · '+esc(x.size||"")+' × '+Math.max(1,Number(x.qty||1))+'</span><strong>'+money(Number(x.price||0)*Math.max(1,Number(x.qty||1)))+'</strong></div>').join("")+'<div class="checkout-line"><strong>Order total</strong><strong>'+money(total)+'</strong></div>'}
const authBox=$("#checkout-auth"),content=$("#checkout-content");
let orderPlaced=false;
if(!items.length&&authBox){authBox.innerHTML='<p>Your shopping bag is empty.</p><a class="checkout-btn" href="collection.html">CONTINUE SHOPPING</a>';}
async function showCustomer(user){if(authBox)authBox.hidden=true;if(content)content.hidden=false;const f=$("#place-order");if(f){try{const profile=await MEACLOUD.getCustomerProfile();f.elements.fullName.value=profile.name||user.displayName||"";f.elements.phone.value=profile.phone||"";}catch(_){f.elements.fullName.value=user.displayName||"";}}}
function init(){const user=window.MEACLOUD?.currentCustomer?.();if(user)showCustomer(user)}
$("#checkout-login")?.addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget;try{await MEACLOUD.customerSignIn(f.elements.email.value.trim(),f.elements.password.value);init();note("#checkout-auth-note","Signed in successfully.")}catch(err){note("#checkout-auth-note",err.message)}});
$("#checkout-reset")?.addEventListener("click",async()=>{const email=$("#checkout-login")?.elements.email.value.trim();if(!email){note("#checkout-auth-note","Enter your email address above, then choose Forgot password.");return}try{await MEACLOUD.resetCustomerPassword(email);note("#checkout-auth-note","Password reset email sent. Check your inbox and spam folder.")}catch(err){note("#checkout-auth-note",err.message)}});
$("#checkout-signup")?.addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget;try{await MEACLOUD.customerSignUp(f.elements.name.value.trim(),f.elements.email.value.trim(),f.elements.password.value,f.elements.phone.value.trim());init();note("#checkout-auth-note","Account created successfully.")}catch(err){note("#checkout-auth-note",err.message)}});
$("#place-order")?.addEventListener("submit",async e=>{e.preventDefault();if(orderPlaced)return;if(!items.length){note("#order-note","Your bag is empty.");return}const f=e.currentTarget,b=f.querySelector('button[type="submit"]');b.disabled=true;try{const order={items:items.map(x=>({productId:x.id||null,name:String(x.name||""),size:String(x.size||""),color:String(x.color||""),quantity:Math.max(1,Number(x.qty||1)),unitPrice:Number(x.price||0),image:String(x.image||"")})),total,customer:{name:f.elements.fullName.value.trim(),phone:f.elements.phone.value.trim(),address:f.elements.address.value.trim(),city:f.elements.city.value.trim(),pincode:f.elements.pincode.value.trim(),state:f.elements.state.value.trim()},currency:"INR"};const id=await MEACLOUD.createOrder(order);orderPlaced=true;localStorage.removeItem("meaBuyNow");if(!isBuyNow)localStorage.removeItem("moshimBag");note("#order-note","Order placed successfully. Your order ID is "+id+". You can track it in My Account.");f.reset();b.textContent="ORDER PLACED ✓";b.disabled=true}catch(err){note("#order-note",err.message)}finally{if(!orderPlaced)b.disabled=false}});
if(window.MEACLOUD?.onCustomerChange)MEACLOUD.onCustomerChange(user=>{if(user)showCustomer(user)});else setTimeout(init,700);
})();