(() => {
  const canvas=document.getElementById("cloth");
  if(!canvas||!window.THREE)return;
  const THREE=window.THREE,reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const BW=4.4,BH=2.75,GX=40,GY=26,DT=.016;
  const scene=new THREE.Scene();
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:"high-performance"});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.setClearColor(0x000000,0);
  const c=document.createElement("canvas");c.width=1280;c.height=800;const x=c.getContext("2d");
  const g=x.createLinearGradient(0,0,0,800);g.addColorStop(0,"#efe6d4");g.addColorStop(.5,"#e9dfca");g.addColorStop(1,"#e3d7bf");x.fillStyle=g;x.fillRect(0,0,1280,800);
  x.strokeStyle="#a5202c";x.lineWidth=10;x.strokeRect(46,46,1188,708);x.lineWidth=3;x.strokeStyle="#7c1622";x.strokeRect(66,66,1148,668);
  x.fillStyle="#a5202c";x.textAlign="center";x.textBaseline="middle";x.font='bold 78px Georgia,"Times New Roman",serif';x.fillText("M E",640,190);
  x.font="normal 20px Arial,sans-serif";x.fillStyle="#7c1622";x.fillText("· MOSHIM ·",640,246);
  x.fillStyle="#9e1e2a";x.font='bold 118px Georgia,"Times New Roman",serif';x.fillText("MOSHIM",640,400);x.fillText("ENTERPRISE",640,520);
  x.fillStyle="#7c1622";x.font="600 30px Arial,sans-serif";x.fillText("P R E M I U M   T E X T I L E S",640,626);
  for(let y=0;y<800;y+=3){x.strokeStyle="rgba(60,30,20,.05)";x.lineWidth=1;x.beginPath();x.moveTo(0,y+.5);x.lineTo(1280,y+.5);x.stroke();}
  for(let xx=0;xx<1280;xx+=3){x.strokeStyle="rgba(255,250,235,.06)";x.lineWidth=1;x.beginPath();x.moveTo(xx+.5,0);x.lineTo(xx+.5,800);x.stroke();}
  const im=x.getImageData(0,0,1280,800),d=im.data;for(let i=0;i<d.length;i+=4){const n=(Math.random()*2-1)*10;d[i]+=n;d[i+1]+=n;d[i+2]+=n;}x.putImageData(im,0,0);
  const tex=new THREE.CanvasTexture(c);tex.anisotropy=4;tex.colorSpace=THREE.SRGBColorSpace;
  const geo=new THREE.PlaneGeometry(BW,BH,GX,GY),mat=new THREE.MeshPhongMaterial({map:tex,side:THREE.DoubleSide,shininess:6,specular:0x2a1410,color:0xffffff});
  scene.add(new THREE.Mesh(geo,mat));scene.add(new THREE.AmbientLight(0xffe9d0,.62));
  const key=new THREE.DirectionalLight(0xfff0dc,1.15);key.position.set(-3,3.5,3.2);scene.add(key);
  const rim=new THREE.DirectionalLight(0xb02330,.42);rim.position.set(3,-1.5,2);scene.add(rim);
  const pos=geo.attributes.position,N=(GX+1)*(GY+1),cur=new Float32Array(N*3),prev=new Float32Array(N*3),rest=new Float32Array(N*3),pinned=new Uint8Array(N);
  for(let i=0;i<N;i++){const px=pos.getX(i),py=pos.getY(i);cur[i*3]=prev[i*3]=rest[i*3]=px;cur[i*3+1]=prev[i*3+1]=rest[i*3+1]=py;}
  for(let ix=0;ix<=GX;ix++)pinned[ix]=1;
  const idx=(ix,iy)=>ix+iy*(GX+1),rh=BW/GX,rv=BH/GY,GRAV=-3.1,DAMP=.985;
  function wind(ix,iy,t){const cx=ix/GX,cy=iy/GY,travel=t*1.7-cy*4.2,gust=.6+.42*Math.sin(t*.6)+.18*Math.sin(t*1.9+1.3),amp=4.3*cy;return [Math.sin(t*.9+cy*2.2)*.6*cy,-.4*cy,(Math.sin(travel+cx*3.3)+.5*Math.sin(travel*1.7+cx*6))*amp*gust];}
  function solve(a,b,rl){let dx=cur[b*3]-cur[a*3],dy=cur[b*3+1]-cur[a*3+1],dz=cur[b*3+2]-cur[a*3+2];const dist=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-6,diff=(dist-rl)/dist*.5;dx*=diff;dy*=diff;dz*=diff;const pa=pinned[a],pb=pinned[b];if(!pa&&!pb){cur[a*3]+=dx;cur[a*3+1]+=dy;cur[a*3+2]+=dz;cur[b*3]-=dx;cur[b*3+1]-=dy;cur[b*3+2]-=dz;}else if(pa&&!pb){cur[b*3]-=dx*2;cur[b*3+1]-=dy*2;cur[b*3+2]-=dz*2;}else if(!pa&&pb){cur[a*3]+=dx*2;cur[a*3+1]+=dy*2;cur[a*3+2]+=dz*2;}}
  function step(t){for(let iy=0;iy<=GY;iy++)for(let ix=0;ix<=GX;ix++){const i=idx(ix,iy);if(pinned[i])continue;const f=wind(ix,iy,t);for(let k=0;k<3;k++){const j=i*3+k,a=k===0?f[0]:k===1?f[1]+GRAV:f[2],v=(cur[j]-prev[j])*DAMP;prev[j]=cur[j];cur[j]+=v+a*DT*DT;}}for(let it=0;it<3;it++){for(let iy=0;iy<=GY;iy++)for(let ix=0;ix<GX;ix++)solve(idx(ix,iy),idx(ix+1,iy),rh);for(let iy=0;iy<GY;iy++)for(let ix=0;ix<=GX;ix++)solve(idx(ix,iy),idx(ix,iy+1),rv);}for(let ix=0;ix<=GX;ix++){const i=ix;for(let k=0;k<3;k++){cur[i*3+k]=rest[i*3+k];prev[i*3+k]=rest[i*3+k];}}}
  function commit(){for(let i=0;i<N;i++)pos.setXYZ(i,cur[i*3],cur[i*3+1],cur[i*3+2]);pos.needsUpdate=true;geo.computeVertexNormals();}
  let camera,raf=0,running=false,t=0;
  function fit(){const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight),aspect=w/h;renderer.setSize(w,h,false);camera=new THREE.PerspectiveCamera(42,aspect,.1,100);const vf=(BH/2)/Math.tan(42*Math.PI/360),hf=(BW/2)/Math.tan(42*Math.PI/360)/aspect;camera.position.set(0,.05,Math.max(vf,hf)*1.16+.4);camera.lookAt(0,0,0);renderer.render(scene,camera);}
  function loop(){if(!running)return;t+=DT;step(t);commit();renderer.render(scene,camera);raf=requestAnimationFrame(loop);}
  function start(){if(running||document.hidden)return;running=true;raf=requestAnimationFrame(loop);}
  function stop(){running=false;cancelAnimationFrame(raf);}
  fit();window.addEventListener("resize",fit,{passive:true});document.addEventListener("visibilitychange",()=>document.hidden?stop():(!reduce&&start()));
  if(reduce){for(let i=0;i<220;i++)step(i*DT);commit();renderer.render(scene,camera);}else{for(let i=0;i<40;i++)step(i*DT);t=40*DT;start();}
  canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();stop();});
  window.addEventListener("pagehide",()=>{stop();window.removeEventListener("resize",fit);geo.dispose();mat.dispose();tex.dispose();renderer.dispose();},{once:true});
})();