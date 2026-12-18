/* Shared MEA navbar scroll animation — initialize before page features. */
(function(){
 const update=()=>document.querySelectorAll(".site-header.mea-header").forEach(header=>header.classList.toggle("is-scrolled",window.scrollY>45));
 update();
 window.addEventListener("scroll",update,{passive:true});
 window.addEventListener("pageshow",update);
 window.addEventListener("resize",update);
})();

const defaultProducts = [
 {id:1,name:"The Sculpt Bra",category:"Bras",price:1499,oldPrice:1899,tag:"BESTSELLER",color:"Midnight wine",sizes:["32B","34B","36B","34C","36C"],image:"https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=900&q=85",description:"A considered everyday silhouette with a smooth finish and a supportive feel."},
 {id:2,name:"Soft Form Bralette",category:"Bras",price:1199,tag:"EVERYDAY",color:"Soft rose",sizes:["XS","S","M","L","XL"],image:"https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=900&q=85",description:"A relaxed essential made for easy layering and all-day comfort."},
 {id:3,name:"Second Skin Brief",category:"Panties",price:599,tag:"NEW",color:"Nude",sizes:["XS","S","M","L","XL"],image:"https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=85",description:"A clean, lightweight brief designed to become part of your everyday rotation."},
 {id:4,name:"The Signature Set",category:"Lingerie Sets",price:2199,oldPrice:2599,tag:"SIGNATURE",color:"Burgundy",sizes:["32B / S","34B / M","36B / L"],image:"https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=85",description:"A coordinated set that brings together considered details and a confident fit."},
 {id:5,name:"Everyday Comfort Bra",category:"Bras",price:999,tag:"ESSENTIAL",color:"Warm beige",sizes:["32B","34B","36B","34C","36C"],image:"https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=900&q=85",description:"A dependable wardrobe staple with a soft hand-feel and timeless shape."},
 {id:6,name:"Contour Lace Brief",category:"Panties",price:699,tag:"DETAIL EDIT",color:"Black",sizes:["XS","S","M","L","XL"],image:"https://images.unsplash.com/photo-1590736969955-71cc94901144?auto=format&fit=crop&w=900&q=85",description:"An elevated brief with delicate visual texture and a comfortable fit."},
 {id:7,name:"After Hours Set",category:"Lingerie Sets",price:2499,tag:"LIMITED EDIT",color:"Deep plum",sizes:["32B / S","34B / M","36B / L"],image:"https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=85",description:"A statement pairing for the moments you want to make your own."},
 {id:8,name:"Barely There Brief",category:"Panties",price:549,tag:"SOFT TOUCH",color:"Ivory",sizes:["XS","S","M","L","XL"],image:"https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=85",description:"A soft, uncomplicated piece with a barely-there feel."}
];
const readMEA=(key,fallback)=>{try{const v=JSON.parse(localStorage.getItem(key)||"null");return v??fallback}catch(_){return fallback}};
let products=readMEA("meaProducts",defaultProducts);
let categories=readMEA("meaCategories",["Bras","Panties","Lingerie Sets"]);
let featuredCategories=readMEA("meaFeaturedCategories",categories.slice(0,3));
let categoryCovers=readMEA("meaCategoryCovers",{});
if(!Array.isArray(products)||!products.length)products=defaultProducts;
if(!Array.isArray(readMEA("meaProducts",null))||!readMEA("meaProducts",null).length)localStorage.setItem("meaProducts",JSON.stringify(products));
if(!Array.isArray(categories)||!categories.length)categories=["Bras","Panties","Lingerie Sets"];
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const rates={INR:1,USD:.012,GBP:.0095,EUR:.011};
const symbols={INR:"₹",USD:"$",GBP:"£",EUR:"€"};
let currency="INR";localStorage.setItem("meaCurrency","INR");
const requestedCategory=new URLSearchParams(location.search).get("category");
let activeFilter=categories.includes(requestedCategory)?requestedCategory:"All";
let activeProduct=null,activeDetailColor="",bag=[],productAutoScrollTimer=null;
try{bag=JSON.parse(localStorage.getItem("moshimBag")||"[]")}catch{bag=[]}
/* Preserve product details for checkout, including items already in the bag. */
bag.forEach(item=>{const p=products.find(product=>String(product.id)===String(item.id));if(p){item.productName=p.name;item.productPrice=Number(p.price)||0;item.productImage=(p.colorImages&&((Array.isArray(p.colorImages[item.color])?p.colorImages[item.color][0]:p.colorImages[item.color])))||p.image||""}});
try{localStorage.setItem("moshimBag",JSON.stringify(bag))}catch(_){}
function money(n){return symbols[currency]+(n*rates[currency]).toLocaleString(currency==="INR"?"en-IN":"en-US",{minimumFractionDigits:currency==="INR"?0:2,maximumFractionDigits:currency==="INR"?0:2})}
function meaSlug(value){return String(value||"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"")||"piece"}
function meaProductUrl(p){const raw=String(p.category||"").toLowerCase();const category=raw==="bras"?"bras":raw==="panties"?"panties":raw.includes("lingerie")?"lingerie-sets":"collection";return "/underwear/women/"+category+"/"+meaSlug(p.name)+"/MEA-"+encodeURIComponent(String(p.id))+".html"}
function toast(msg){const el=$("#toast");if(!el)return;el.textContent=msg;el.classList.add("show");clearTimeout(window.meaToastTimer);window.meaToastTimer=setTimeout(()=>el.classList.remove("show"),2600)}
function renderShopCategories(){
 const host=$("#shop-category-menu");if(!host)return;
 const list=Array.isArray(categories)?categories:[];
 const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
 const all='<a class="shop-all-link" href="collection.html">ALL PIECES</a>';
 const items=list.map(c=>'<a href="collection.html?category='+encodeURIComponent(c)+'">'+esc(c)+'</a>').join("");
 host.innerHTML=all+items;
}
function renderCategoryFilters(){
 renderShopCategories();
 const host=$("#filters");if(!host)return;
 const signature=JSON.stringify(categories);
 if(host.dataset.meaCategories===signature)return;
 host.dataset.meaCategories=signature;
 host.innerHTML='<button class="filter-chip active" data-filter="All">ALL PIECES</button>'+categories.map(c=>'<button class="filter-chip" data-filter="'+String(c).replace(/&/g,"&amp;").replace(/"/g,"&quot;")+'">'+String(c).toUpperCase().replace(/&/g,"&amp;")+'</button>').join("");
}
function renderFeaturedCategories(){
 const host=$("#featured-category-track");if(!host)return;
 const chosen=(Array.isArray(featuredCategories)?featuredCategories:[]).filter(c=>categories.includes(c));
 const fallback=[
 "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=1200&q=90",
 "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=1200&q=90",
 "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=1200&q=90"
 ];
 host.innerHTML=chosen.map((c,i)=>{
  const p=products.find(x=>x.category===c&&(x.image||(x.images&&x.images[0])));
  const src=categoryCovers&&categoryCovers[c] ? categoryCovers[c] : (p?(p.image||(p.images&&p.images[0])):fallback[i%fallback.length]);
  const safe=String(c).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  return '<a class="category-tile" href="collection.html?category='+encodeURIComponent(c)+'"><img src="'+src+'" alt="'+safe+' collection" loading="lazy" decoding="async"><span class="category-name">'+safe.toUpperCase()+'</span><span class="category-explore">EXPLORE ↗</span></a>';
 }).join("")||'<p class="no-products">Explore the MEA collection soon.</p>';
}
function colourHex(name){
 const key=String(name||"").trim().toLowerCase().replace(/[-_]/g," ");
 const palette={"black":"#171717","white":"#ffffff","ivory":"#f4efdf","cream":"#f2e6cf","beige":"#d7c2a3","nude":"#c99f7b","tan":"#b98255","brown":"#795548","chocolate":"#4e2b24","red":"#c62828","wine":"#722f37","burgundy":"#800020","maroon":"#800000","pink":"#e7a3b5","soft rose":"#d99aa9","rose":"#c77b89","blush":"#e8b9bd","coral":"#f08080","orange":"#e88935","yellow":"#e7c84b","gold":"#c7a45b","green":"#4e795b","olive":"#777342","sage":"#a6ad91","mint":"#a8c9b7","blue":"#527ba8","navy":"#172c4d","sky blue":"#91b9d7","light blue":"#a8c8df","dark blue":"#24466d","midnight blue":"#172c4d","royal blue":"#4169e1","powder blue":"#b0cde0","cobalt":"#2455a4","forest green":"#285943","dark green":"#17352b","olive green":"#777342","charcoal":"#3b3b3b","off white":"#f5f1e8","off-white":"#f5f1e8","champagne":"#d9c5a1","taupe":"#9b8978","peach":"#f2b89b","rust":"#a64b32","mustard":"#c7a333","aqua":"#78c6c6","teal":"#397e7b","purple":"#79518d","lavender":"#b9a6cf","plum":"#67334f","deep plum":"#51263f","grey":"#929292","gray":"#929292","silver":"#bfc2c5","midnight wine":"#512b3b","warm beige":"#cdb99d","soft rose":"#d99aa9"};
 return palette[key]||(/^(#[0-9a-f]{3,8}|rgba?\(|hsla?\()/i.test(key)?key:key);
}
function colourSwatches(colours,compact=false){
 if(!Array.isArray(colours)||!colours.length)return "";
 return '<div class="product-colour-palette'+(compact?' compact':'')+'"><span class="colour-palette-heading">COLOUR OPTIONS</span><div class="colour-palette-dots">'+colours.map(c=>'<span class="colour-dot-wrap" title="'+String(c).replace(/&/g,"&amp;").replace(/"/g,"&quot;")+'"><i class="colour-dot" style="--swatch:'+colourHex(c)+'"></i>'+(compact?'':'<small>'+String(c).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")+'</small>')+'</span>').join("")+'</div></div>';
}

function renderProducts(){
 renderCategoryFilters();
 renderFeaturedCategories();
 const grid=$("#product-grid");if(!grid)return;
 const search=$("#search-input"),term=search?search.value.trim().toLowerCase():"";
 const filters=$("#filters");
 if(filters)filters.querySelectorAll(".filter-chip").forEach(x=>x.classList.toggle("active",x.dataset.filter===activeFilter));
 const list=products.filter(p=>(activeFilter==="All"||p.category===activeFilter)&&(!term||p.name.toLowerCase().includes(term)||p.category.toLowerCase().includes(term)));
 const cardMarkup=list.map(p=>'<article class="product-card"><a class="product-detail-link" href="'+meaProductUrl(p)+'" aria-label="View details for '+p.name+'"><div class="product-image"><img loading="lazy" src="'+(p.mainProductImage||p.image||(p.images&&p.images[0])||"")+'" alt="'+p.name+'" decoding="async"><span class="product-tag">'+p.tag+'</span><span class="quick-view">VIEW DETAILS +</span></div><div class="product-meta"><h3>'+p.name+'</h3><p>'+p.category+'</p>'+colourSwatches(Array.isArray(p.colors)&&p.colors.length?p.colors:[p.color].filter(Boolean),true)+'<div class="product-price">'+(p.oldPrice?'<del>'+money(p.oldPrice)+'</del>':'')+money(p.price)+'</div></div></a></article>').join("");
 grid.innerHTML=cardMarkup||'<p class="no-products">No pieces found. Try another search.</p>';
 clearInterval(productAutoScrollTimer);
 if(list.length>1){
  // Repeat the same sequence once so the next products enter from the right forever.
  grid.insertAdjacentHTML("beforeend",cardMarkup);
  productAutoScrollTimer=window.setInterval(()=>{
   if(document.hidden||grid.matches(":hover")||grid.contains(document.activeElement))return;
   const first=grid.querySelector(".product-card"),secondSet=grid.querySelectorAll(".product-card")[list.length];
   if(!first||!secondSet||grid.scrollWidth<=grid.clientWidth+4)return;
   const gap=parseFloat(getComputedStyle(grid).columnGap||getComputedStyle(grid).gap)||0;
   const step=first.getBoundingClientRect().width+gap;
   const loopWidth=secondSet.offsetLeft-first.offsetLeft;
   if(loopWidth<=grid.clientWidth+4)return;
   if(grid.scrollLeft>=loopWidth-4){
    grid.style.scrollBehavior="auto";
    grid.scrollLeft-=loopWidth;
    grid.style.scrollBehavior="";
   }
   grid.scrollBy({left:step,top:0,behavior:"smooth"});
  },3000);
 }
}
function openQuick(id){activeProduct=products.find(p=>p.id===id);if(!activeProduct)return;
 const image=$("#quick-image"),name=$("#quick-name"),price=$("#quick-price"),desc=$("#quick-description"),size=$("#quick-size"),modal=$("#quick-modal");
 if(!modal)return;
 if(image){image.src=activeProduct.mainProductImage||activeProduct.image||(activeProduct.images&&activeProduct.images[0])||"";image.alt=activeProduct.name}
 if(name)name.textContent=activeProduct.name;if(price)price.textContent=money(activeProduct.price);if(desc)desc.textContent=activeProduct.description;
 if(size)size.innerHTML='<option value="">Choose your size</option>'+activeProduct.sizes.map(s=>'<option>'+s+'</option>').join("");
 modal.classList.add("open");modal.setAttribute("aria-hidden","false");
}
function renderProductDetail(){
 const host=$("#product-detail");if(!host)return;
 const pathParts=decodeURIComponent(location.pathname).split("/").filter(Boolean);
  const filePart=pathParts[pathParts.length-1]||"";
  const pathId=(filePart.match(/^MEA-(.+)\.html$/i)||[])[1];
  const id=new URLSearchParams(location.search).get("id")||pathId;
  const p=products.find(x=>String(x.id)===String(id));
 if(!p){host.innerHTML='<div class="product-not-found"><p class="micro-label">MEA COLLECTION</p><h1>Piece not found.</h1><a class="underlined-link" href="collection.html">BACK TO COLLECTION ↗</a></div>';return}
 const colors=Array.isArray(p.colors)&&p.colors.length?p.colors:[p.color].filter(Boolean);
 activeDetailColor=colors[0]||"";
 const colorImages=p.colorImages&&typeof p.colorImages==="object"?p.colorImages:{};
 const colourPhotoList=v=>Array.isArray(v)?v.filter(Boolean):v?[v]:[];const photosForColor=c=>{const assigned=colourPhotoList(colorImages[c]);return [...new Set((assigned.length?assigned:[mainProductImage||p.image||""]).filter(Boolean))].slice(0,20)};
 const mainProductImage=p.mainProductImage||"";const initialPhotos=[...new Set([mainProductImage,...colourPhotoList(colorImages[activeDetailColor])].filter(Boolean))];if(!initialPhotos.length&&p.image)initialPhotos.push(p.image);
 let currentPhotos=initialPhotos,activeGalleryIndex=0,lightboxIndex=0;
 const sizes=Array.isArray(p.sizes)?p.sizes:[];
 const esc=v=>String(v??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
 const galleryMarkup=(pics,c)=>!pics.length?'<div class="detail-gallery-empty">Product photos coming soon.</div>':'<figure class="detail-photo"><img class="detail-main-image" src="'+esc(pics[0])+'" alt="'+esc(p.name)+' — '+esc(c||"")+' — view 1" loading="eager" decoding="async"><span class="detail-image-hint">VIEW DETAILS</span></figure>'+(pics.length>1?'<div class="detail-gallery-thumbnails" aria-label="More product photos">'+pics.map((src,i)=>'<button type="button" class="detail-gallery-thumb'+(i===0?' active':'')+'" data-gallery-index="'+i+'" aria-label="Show product photo '+(i+1)+'" aria-pressed="'+(i===0?'true':'false')+'"><img src="'+esc(src)+'" alt="" loading="lazy" decoding="async"></button>').join("")+'</div>':'');
 const colourMarkup=colors.map((c,i)=>'<button type="button" class="detail-colour-option'+(i===0?" active":"")+'" data-detail-colour="'+esc(c)+'" aria-label="Choose '+esc(c)+' colour" title="'+esc(c)+'" aria-pressed="'+(i===0?"true":"false")+'"><i class="colour-dot" style="--swatch:'+esc(colourHex(c))+'"></i><span class="detail-colour-name">'+esc(c)+'</span></button>').join("");
 const sizeMarkup=sizes.map(s=>'<button type="button" class="detail-size-option" data-detail-size="'+esc(s)+'" aria-pressed="false">'+esc(s)+'</button>').join("");
 host.innerHTML='<div class="detail-breadcrumb"><a href="collection.html">COLLECTION</a><span>/</span><span>'+esc(p.category)+'</span></div><div class="product-detail-layout"><div class="detail-gallery">'+galleryMarkup(currentPhotos,activeDetailColor)+'</div><section class="detail-information"><p class="detail-category">'+esc(p.category)+' / MEA INTIMATES</p><h1>'+esc(p.name)+'</h1><div class="detail-price">'+(p.oldPrice?'<del>'+money(p.oldPrice)+'</del>':"")+money(p.price)+'</div><p class="detail-description">'+esc(p.description||"Thoughtfully considered details, designed for comfort and confidence.")+'</p>'+(colors.length?'<div class="detail-colours"><div class="detail-option-heading"><label>COLOURS</label><span id="detail-colour-label">'+esc(activeDetailColor)+'</span></div><div class="detail-colour-options">'+colourMarkup+'</div></div>':"")+'<div class="detail-size-block"><div class="detail-option-heading"><label for="detail-size">SIZE</label><button type="button" class="detail-size-guide" id="detail-size-guide-open" aria-haspopup="dialog">SIZE GUIDE</button></div><div class="detail-size-options">'+sizeMarkup+'</div><select id="detail-size" aria-label="Choose size"><option value="">Choose your size</option>'+sizes.map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join("")+'</select></div><div class="detail-quantity"><label for="detail-qty">QUANTITY</label><div class="quantity-control"><button type="button" id="detail-qty-minus" aria-label="Decrease quantity">−</button><input id="detail-qty" type="number" min="1" max="20" value="1"><button type="button" id="detail-qty-plus" aria-label="Increase quantity">+</button></div></div><p class="detail-stock-note">Designed for comfort. Made to be lived in.</p><div class="detail-actions"><button class="checkout-btn" id="detail-add" type="button">ADD TO BAG</button><button class="checkout-btn buy-now-btn" id="detail-buy" type="button">BUY NOW</button></div><p class="detail-note">Complimentary care, considered details and comfort in every layer.</p><a class="detail-back" href="collection.html">← BACK TO COLLECTION</a></section></div><div class="detail-lightbox" id="detail-lightbox" aria-hidden="true"><button type="button" class="detail-lightbox-close" aria-label="Close image">×</button><button type="button" class="detail-lightbox-prev" aria-label="Previous image">‹</button><img class="detail-lightbox-image" alt="Product image enlarged"><button type="button" class="detail-lightbox-next" aria-label="Next image">›</button><span class="detail-lightbox-count"></span></div><div class="detail-size-guide-modal" id="detail-size-guide-modal" aria-hidden="true"><div class="detail-size-guide-card" role="dialog" aria-modal="true" aria-labelledby="detail-size-guide-title"><button type="button" class="detail-size-guide-close" aria-label="Close size guide">×</button><p class="detail-size-guide-kicker">MEA / FIT GUIDE</p><h2 id="detail-size-guide-title">Find your fit.</h2><p>For the most comfortable fit, use a soft measuring tape and keep it level without pulling tight.</p><ol><li><strong>Bras:</strong> Measure around your ribcage directly under the bust, then around the fullest part of your bust.</li><li><strong>Panties:</strong> Measure around the fullest part of your hips, keeping the tape level.</li><li><strong>Choose:</strong> Compare your measurements with the size information on the garment or contact MEA if you are between sizes.</li></ol><p class="detail-size-guide-note">Fit can vary by style. If you are unsure, email <a href="mailto:meabymoshim@gmail.com">meabymoshim@gmail.com</a> and we’ll help you choose.</p></div></div>';
 document.title=p.name+" — MEA";
 const meta=document.querySelector('meta[name="description"]');if(meta)meta.content=p.description||p.name+" from MEA";
 const gallery=host.querySelector(".detail-gallery"),lightbox=$("#detail-lightbox"),lightboxImage=lightbox?.querySelector(".detail-lightbox-image");
 const qtyInput=$("#detail-qty"),sizeSelect=$("#detail-size");
 const qty=()=>Math.max(1,Math.min(20,parseInt(qtyInput?.value,10)||1));
 const setQty=n=>{if(qtyInput)qtyInput.value=String(Math.max(1,Math.min(20,parseInt(n,10)||1)))};
 const openLightbox=index=>{if(!currentPhotos.length||!lightbox||!lightboxImage)return;lightboxIndex=(index+currentPhotos.length)%currentPhotos.length;lightboxImage.src=currentPhotos[lightboxIndex];lightboxImage.alt=p.name+" — "+(activeDetailColor||"")+" — view "+(lightboxIndex+1);const count=lightbox.querySelector(".detail-lightbox-count");if(count)count.textContent=(lightboxIndex+1)+" / "+currentPhotos.length;lightbox.classList.add("open");lightbox.setAttribute("aria-hidden","false");document.body.classList.add("mea-lightbox-open")};
 const closeLightbox=()=>{if(!lightbox)return;lightbox.classList.remove("open");lightbox.setAttribute("aria-hidden","true");document.body.classList.remove("mea-lightbox-open")};
 const moveLightbox=step=>openLightbox(lightboxIndex+step);
 const chooseColour=c=>{activeDetailColor=c;const label=$("#detail-colour-label");if(label)label.textContent=c;host.querySelectorAll("[data-detail-colour]").forEach(b=>{const on=b.dataset.detailColour===c;b.classList.toggle("active",on);b.setAttribute("aria-pressed",String(on))});currentPhotos=photosForColor(c);activeGalleryIndex=0;if(gallery)gallery.innerHTML=galleryMarkup(currentPhotos,c)};
 const selected=()=>{const size=sizeSelect?.value||"";if(!sizes.length){toast("This product has no sizes set yet. Please contact MEA.");return null}if(!size){toast("Please choose a size first");sizeSelect?.focus();return null}return {size,color:activeDetailColor||p.color||"",qty:qty()}};
 host.onclick=e=>{
  const colour=e.target.closest("[data-detail-colour]");if(colour){chooseColour(colour.dataset.detailColour);return}
  const size=e.target.closest("[data-detail-size]");if(size){if(sizeSelect)sizeSelect.value=size.dataset.detailSize;host.querySelectorAll("[data-detail-size]").forEach(b=>{const on=b===size;b.classList.toggle("active",on);b.setAttribute("aria-pressed",String(on))});return}
  const thumb=e.target.closest("[data-gallery-index]");if(thumb){const i=Number(thumb.dataset.galleryIndex),main=gallery?.querySelector(".detail-main-image");if(main&&currentPhotos[i]){activeGalleryIndex=i;main.src=currentPhotos[i];main.alt=p.name+" — "+(activeDetailColor||"")+" — view "+(i+1);gallery.querySelectorAll("[data-gallery-index]").forEach(b=>{const on=b===thumb;b.classList.toggle("active",on);b.setAttribute("aria-pressed",String(on))})}return}
  if(e.target.closest(".detail-main-image")){openLightbox(activeGalleryIndex);return}
  if(e.target.closest("#detail-qty-minus")){setQty(qty()-1);return}
  if(e.target.closest("#detail-qty-plus")){setQty(qty()+1);return}
  if(e.target.closest("#detail-add")){const v=selected();if(v)addToBag(p,v.size,v.color,v.qty);return}
  if(e.target.closest("#detail-buy")){const v=selected();if(!v)return;localStorage.setItem("meaBuyNow",JSON.stringify({id:p.id,size:v.size,color:v.color,qty:v.qty,name:p.name,price:p.price,image:(p.colorImages&&((Array.isArray(p.colorImages[v.color])?p.colorImages[v.color][0]:p.colorImages[v.color])))||p.mainProductImage||p.image,oldPrice:p.oldPrice||0}));const customer=window.MEACLOUD?.currentCustomer?.();if(!customer){alert("Please create your MEA account or sign in first to place an order. Your selected product has been saved.");location.href="account.html?return=checkout&mode=buy-now";return;}location.href="checkout.html?mode=buy-now"}
 };
 sizeSelect?.addEventListener("change",()=>host.querySelectorAll("[data-detail-size]").forEach(b=>{const on=b.dataset.detailSize===sizeSelect.value;b.classList.toggle("active",on);b.setAttribute("aria-pressed",String(on))}));
 qtyInput?.addEventListener("change",()=>setQty(qtyInput.value));
 qtyInput?.addEventListener("input",()=>{if(Number(qtyInput.value)>20)setQty(20)});
 const sizeGuideModal=$("#detail-size-guide-modal"),sizeGuideOpen=$("#detail-size-guide-open");
 const closeSizeGuide=()=>{if(!sizeGuideModal)return;sizeGuideModal.classList.remove("open");sizeGuideModal.setAttribute("aria-hidden","true")};
 sizeGuideOpen?.addEventListener("click",()=>{sizeGuideModal?.classList.add("open");sizeGuideModal?.setAttribute("aria-hidden","false");sizeGuideModal?.querySelector(".detail-size-guide-close")?.focus()});
 sizeGuideModal?.querySelector(".detail-size-guide-close")?.addEventListener("click",closeSizeGuide);
 sizeGuideModal?.addEventListener("click",e=>{if(e.target===sizeGuideModal)closeSizeGuide()});
 document.addEventListener("keydown",e=>{if(e.key==="Escape")closeSizeGuide()});
 lightbox?.querySelector(".detail-lightbox-close")?.addEventListener("click",closeLightbox);
 lightbox?.querySelector(".detail-lightbox-prev")?.addEventListener("click",()=>moveLightbox(-1));
 lightbox?.querySelector(".detail-lightbox-next")?.addEventListener("click",()=>moveLightbox(1));
 lightbox?.addEventListener("click",e=>{if(e.target===lightbox)closeLightbox()});
 document.addEventListener("keydown",e=>{if(!lightbox?.classList.contains("open"))return;if(e.key==="Escape")closeLightbox();if(e.key==="ArrowLeft")moveLightbox(-1);if(e.key==="ArrowRight")moveLightbox(1)});
}
function closeQuick(){const m=$("#quick-modal");if(m){m.classList.remove("open");m.setAttribute("aria-hidden","true")}}
function saveBag(){localStorage.setItem("moshimBag",JSON.stringify(bag));renderBag()}
function ensureBagDrawer(){
 if($("#bag-drawer"))return;
 const wrap=document.createElement("div");
 wrap.innerHTML='<div class="drawer-backdrop" id="drawer-backdrop"></div><aside class="bag-drawer" id="bag-drawer" aria-label="Shopping bag" aria-hidden="true"><div class="drawer-head"><div><h2>Shopping Bag <span id="drawer-count">(0)</span></h2></div><button class="close-drawer" aria-label="Close bag">×</button></div><div class="bag-items" id="bag-items"><p class="empty-bag">Your bag is waiting for something lovely.</p></div><div class="bag-summary"><div><span>Subtotal</span><strong id="bag-subtotal">₹0</strong></div><small>Shipping and taxes calculated at checkout.</small><button class="checkout-btn" id="checkout-btn">VIEW SHOPPING BAG</button><a class="bag-checkout-link" href="checkout.html">Go to checkout</a></div></aside>';
 while(wrap.firstChild)document.body.appendChild(wrap.firstChild);
 $("#drawer-backdrop")?.addEventListener("click",closeBag);
 $(".close-drawer")?.addEventListener("click",closeBag);
 $("#checkout-btn")?.addEventListener("click",()=>{if(!bag.length){toast("Your bag is empty.");return}localStorage.removeItem("meaBuyNow");location.href="checkout.html"});
 $("#bag-items")?.addEventListener("click",handleBagItemAction);
}
function handleBagItemAction(e){
 const q=e.target.closest("[data-qty-change]");
 if(q){const item=bag.find(x=>x.id===Number(q.dataset.id)&&x.size===q.dataset.size&&(x.color||"")===q.dataset.color);if(item){item.qty=Math.max(1,Math.min(20,(Number(item.qty)||1)+Number(q.dataset.qtyChange)));saveBag()}return}
 const b=e.target.closest("[data-remove]");if(!b)return;
 bag=bag.filter(x=>!(x.id===Number(b.dataset.remove)&&x.size===b.dataset.size&&(x.color||"")===b.dataset.color));saveBag();
}
function addToBag(product,size,color,quantity){
 if(!product)return;
 if(!Array.isArray(product.sizes)||!product.sizes.includes(size)){toast("Please choose a valid size.");return;}
 const snapshot={productName:product.name,productPrice:Number(product.price)||0,productImage:(product.colorImages&&((Array.isArray(product.colorImages[color])?product.colorImages[color][0]:product.colorImages[color])))||product.image||""};
 const found=bag.find(x=>String(x.id)===String(product.id)&&x.size===size&&(x.color||"")===(color||""));
 if(found){found.qty=Math.min(20,Math.max(1,Number(found.qty)||1)+Math.max(1,Number(quantity)||1));Object.assign(found,snapshot)}
 else bag.push({id:product.id,size,color:color||product.color||"",qty:Math.min(20,Math.max(1,Number(quantity)||1)),...snapshot});
 saveBag();closeQuick();openBag();
}
function renderBag(){
 const count=bag.reduce((n,x)=>n+(x.qty||0),0),total=bag.reduce((n,x)=>{const p=products.find(y=>y.id===x.id);return n+(p?p.price*x.qty:0)},0);
 const bc=$("#bag-count"),dc=$("#drawer-count"),sub=$("#bag-subtotal"),items=$("#bag-items");
 if(bc)bc.textContent=count;if(dc)dc.textContent="("+count+")";if(sub)sub.textContent=money(total);
 if(items){const valid=bag.filter(x=>products.some(p=>p.id===x.id));items.innerHTML=valid.length?valid.map(x=>{const p=products.find(y=>y.id===x.id);return '<div class="bag-line"><img src="'+((p.colorImages&&((Array.isArray(p.colorImages[x.color])?p.colorImages[x.color][0]:p.colorImages[x.color])))||p.image)+'" alt="" loading="lazy" decoding="async"><div><h4>'+p.name+'</h4><p>Size: '+x.size+(x.color?' · Colour: '+x.color:"")+' · Qty: '+x.qty+'</p><div class="bag-quantity"><button type="button" data-qty-change="-1" data-id="'+p.id+'" data-size="'+x.size+'" data-color="'+(x.color||"")+'">−</button><span>'+x.qty+'</span><button type="button" data-qty-change="1" data-id="'+p.id+'" data-size="'+x.size+'" data-color="'+(x.color||"")+'">+</button></div><button data-remove="'+p.id+'" data-size="'+x.size+'" data-color="'+(x.color||"")+'">REMOVE</button></div><strong>'+money(p.price*x.qty)+'</strong></div>'}).join(""):'<p class="empty-bag">Your bag is waiting for something lovely.</p>'}
}
function openBag(){const d=$("#bag-drawer"),b=$("#drawer-backdrop");if(d)d.classList.add("open");if(b)b.classList.add("open");if(d)d.setAttribute("aria-hidden","false")}
function closeBag(){const d=$("#bag-drawer"),b=$("#drawer-backdrop");if(d)d.classList.remove("open");if(b)b.classList.remove("open");if(d)d.setAttribute("aria-hidden","true")}
function setCurrency(value){if(!symbols[value])return;currency=value;localStorage.setItem("meaCurrency",currency);["#currency-select","#footer-currency-select"].forEach(s=>{const e=$(s);if(e)e.value=currency});renderProducts();renderBag();if(activeProduct&&$("#quick-modal")?.classList.contains("open")){$("#quick-price").textContent=money(activeProduct.price)}const detailPrice=$("#product-detail .detail-price");if(detailPrice){const p=products.find(x=>String(x.id)===new URLSearchParams(location.search).get("id"));if(p)detailPrice.innerHTML=(p.oldPrice?'<del>'+money(p.oldPrice)+'</del>':"")+money(p.price)}}
$("#filters")?.addEventListener("click",e=>{const btn=e.target.closest("[data-filter]");if(!btn)return;activeFilter=btn.dataset.filter;renderProducts()});
$("#clear-filter")?.addEventListener("click",e=>{if($(".collection-page-main")){e.preventDefault();activeFilter="All";renderProducts();}});
const productGrid=$("#product-grid");
const quickAdd=$("#quick-add");if(quickAdd)quickAdd.addEventListener("click",()=>{const size=$("#quick-size")?.value;if(!size){toast("Please choose a size first");return}addToBag(activeProduct,size)});
ensureBagDrawer();$(".bag-toggle")?.addEventListener("click",openBag);$(".close-drawer")?.addEventListener("click",closeBag);$("#drawer-backdrop")?.addEventListener("click",closeBag);$(".quick-close")?.addEventListener("click",closeQuick);
$("#quick-modal")?.addEventListener("click",e=>{if(e.target.id==="quick-modal")closeQuick()});
$("#bag-items")?.addEventListener("click",handleBagItemAction);
$("#checkout-btn")?.addEventListener("click",()=>{if(!bag.length){toast("Your bag is empty.");return}localStorage.removeItem("meaBuyNow");location.href="checkout.html"});
$(".search-toggle")?.addEventListener("click",()=>{$("#search-panel")?.classList.toggle("open");$("#search-input")?.focus()});
$("#search-close")?.addEventListener("click",()=>{$("#search-panel")?.classList.remove("open");if($("#search-input"))$("#search-input").value="";renderProducts()});
$("#search-input")?.addEventListener("input",renderProducts);
$("#currency-select")?.addEventListener("change",e=>setCurrency(e.target.value));
$("#footer-currency-select")?.addEventListener("change",e=>setCurrency(e.target.value));
document.addEventListener("keydown",e=>{if(e.key==="Escape"){closeBag();closeQuick();$("#search-panel")?.classList.remove("open")}});
/* Responsive navigation */
const nav=$(".desktop-nav"),menu=$(".menu-toggle");
menu?.addEventListener("click",()=>{const open=nav?.dataset.open==="yes";if(nav)nav.dataset.open=open?"no":"yes";menu.setAttribute("aria-expanded",String(!open))});
nav?.querySelectorAll("a").forEach(link=>link.addEventListener("click",()=>{if(innerWidth<=700){nav.dataset.open="no";menu?.setAttribute("aria-expanded","false")}}));
/* Hero collage transitions */
let heroSlides=readMEA('meaHeroSlides',null);
function applyHeroMedia(media){
 const img=$("#meaHeroImage"),video=$("#meaHeroVideo");
 if(!img||!video)return;
 video.pause();video.removeAttribute("src");video.load();
 if(media&&media.type==="video"&&media.url){img.style.display="none";video.style.display="block";video.src=media.url;video.muted=true;video.loop=true;video.playsInline=true;video.play().catch(()=>{});}
 else{video.style.display="none";img.style.display="block";img.src=media&&media.url?media.url:"https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1800&q=90";}
}
applyHeroMedia(heroSlides);
const heroHost=$("#meaHeroMedia");
window.addEventListener("mea:catalogue-ready",()=>{
 heroSlides=readMEA("meaHeroSlides",heroSlides);
 applyHeroMedia(heroSlides);
 heroHost?.classList.add("mea-media-ready");
},{once:true});
window.setTimeout(()=>heroHost?.classList.add("mea-media-ready"),1800);
/* Experience selector */
$$("[data-experience]").forEach(btn=>btn.addEventListener("click",()=>{$$("[data-experience]").forEach(x=>x.classList.toggle("active",x===btn));document.body.classList.toggle("mea-experience",btn.dataset.experience==="mea");localStorage.setItem("meaExperience",btn.dataset.experience)}));
if(localStorage.getItem("meaExperience")==="mea"){$(".experience-option[data-experience='mea']")?.classList.add("active");document.body.classList.add("mea-experience");$(".experience-option[data-experience='classic']")?.classList.remove("active")}
/* Newsletter: validates and opens a pre-addressed email so the request can be sent without a third-party service. */
$("#newsletter-form")?.addEventListener("submit",e=>{e.preventDefault();const input=$("#newsletter-email"),note=$("#newsletter-note");if(!input?.checkValidity()){input?.reportValidity();return}const email=input.value.trim();if(note)note.textContent="Your email is ready to send. Your mail app will open to complete the subscription.";window.location.href="mailto:meabymoshim@gmail.com?subject=MEA%20Newsletter%20Subscription&body=Please%20add%20this%20email%20to%20the%20MEA%20newsletter:%20"+encodeURIComponent(email);});
/* Product gallery supports touch, trackpad and mouse-wheel horizontal movement. */
productGrid?.addEventListener("wheel",e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){productGrid.scrollLeft+=e.deltaY;e.preventDefault()}},{passive:false});
/* First render */
setCurrency(currency);renderProducts();renderProductDetail();renderBag();
/* Elegant scroll reveals */
(function(){const reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches;if(reduce||!window.gsap||!$(".mea-hero"))return;gsap.registerPlugin(ScrollTrigger);
 gsap.from(".hero-center-mark",{opacity:0,y:25,duration:1.2,ease:"power3.out",delay:.2});
 gsap.utils.toArray(".mea-intro > *, .collectibles-heading, .category-heading, .story-copy > *, .new-wave-caption > *, .commission-copy > *, .gifting-copy > *, .newsletter-section > *, .footer-columns > *").forEach(el=>gsap.from(el,{y:28,opacity:0,duration:.8,ease:"power3.out",scrollTrigger:{trigger:el,start:"top 88%",once:true}}));
 gsap.utils.toArray(".story-image img,.new-wave-image img,.gift-visual img").forEach(img=>gsap.fromTo(img,{scale:1.08},{scale:1,ease:"none",scrollTrigger:{trigger:img,start:"top bottom",end:"bottom top",scrub:1}}));
})();



/* Scroll palette trigger (kept in sync with the page-level fallback). */
(function(){
 const intro=$(".mea-intro");
 if(!intro||!document.body.classList.contains("mea-editorial"))return;
 const syncTheme=()=>document.body.classList.toggle("mea-dark-theme",intro.getBoundingClientRect().bottom<=window.innerHeight*.72);
 syncTheme();
 window.addEventListener("scroll",syncTheme,{passive:true});
 window.addEventListener("resize",syncTheme,{passive:true});
})();

/* MEA shared catalogue updates: keep the storefront in sync without changing its design. */
window.addEventListener("mea:catalogue-updated",event=>{
 const d=event.detail||{};
 if(Array.isArray(d.meaProducts)){products=d.meaProducts;localStorage.setItem("meaProducts",JSON.stringify(products));}
 if(Array.isArray(d.meaCategories)){categories=d.meaCategories;localStorage.setItem("meaCategories",JSON.stringify(categories));if(!categories.includes(activeFilter))activeFilter="All";}
 if(Array.isArray(d.meaFeaturedCategories)){featuredCategories=d.meaFeaturedCategories;localStorage.setItem("meaFeaturedCategories",JSON.stringify(featuredCategories));}
 if(d.meaCategoryCovers&&typeof d.meaCategoryCovers==="object"){categoryCovers=d.meaCategoryCovers;localStorage.setItem("meaCategoryCovers",JSON.stringify(categoryCovers));}
 if(d.meaHeroSlides){heroSlides=d.meaHeroSlides;localStorage.setItem("meaHeroSlides",JSON.stringify(heroSlides));applyHeroMedia(heroSlides);}
 renderProducts();renderProductDetail();renderBag();
});
