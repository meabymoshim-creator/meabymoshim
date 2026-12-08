(()=>{
"use strict";
const $=s=>document.querySelector(s);
let orders=[],active="new";
const note=t=>{const e=$("#account-note");if(e)e.textContent=t};
const date=o=>{try{const d=o.createdAt&&o.createdAt.toDate?o.createdAt.toDate():o.createdAt?new Date(o.createdAt):null;return d?d.toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"}):"Recently placed"}catch(_){return"Recently placed"}};
function show(user){$("#account-auth").hidden=true;$("#account-orders").hidden=false;$("#account-name").textContent=user.displayName||"Your orders";$("#account-email").textContent=user.email||"";loadOrders()}
async function loadOrders(){const host=$("#account-order-list");host.textContent="Loading your orders…";try{orders=await MEACLOUD.listCustomerOrders();render()}catch(e){host.textContent=e.message}}
function render(){const host=$("#account-order-list");const oldStatuses=["delivered","cancelled","refunded"];const list=orders.filter(o=>active==="previous"?oldStatuses.includes(String(o.status||"").toLowerCase()):!oldStatuses.includes(String(o.status||"").toLowerCase()));host.innerHTML=list.length?list.map(o=>'<article class="order-card"><strong>ORDER #'+o.id+'</strong><span class="order-status">'+String(o.status||"New")+'</span><div>'+date(o)+'</div>'+(o.items||[]).map(x=>'<div>'+String(x.name)+' · '+String(x.color||"")+' · '+String(x.size||"")+' × '+Number(x.quantity||1)+'</div>').join("")+'<strong>Total: ₹'+Number(o.total||0).toLocaleString("en-IN")+'</strong><div>Payment: Cash on Delivery</div></article>').join(""):'<p>No '+(active==="new"?"new":"previous")+' orders yet.</p>'}
$("#account-login")?.addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget;try{const u=await MEACLOUD.customerSignIn(f.elements.email.value.trim(),f.elements.password.value);show(u)}catch(err){note(err.message)}});
$("#account-signup")?.addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget;try{const u=await MEACLOUD.customerSignUp(f.elements.name.value.trim(),f.elements.email.value.trim(),f.elements.password.value,f.elements.phone.value.trim());show(u)}catch(err){note(err.message)}});
$("#account-signout")?.addEventListener("click",async()=>{await MEACLOUD.customerSignOut();location.reload()});
document.querySelectorAll("[data-orders]").forEach(b=>b.addEventListener("click",()=>{active=b.dataset.orders;document.querySelectorAll("[data-orders]").forEach(x=>x.classList.toggle("active",x===b));render()}));
const init=()=>{const u=MEACLOUD.currentCustomer();if(u)show(u)};
if(window.MEACLOUD?.onCustomerChange)MEACLOUD.onCustomerChange(user=>{if(user)show(user);else{$("#account-auth").hidden=false;$("#account-orders").hidden=true}});else setTimeout(init,700);
})();