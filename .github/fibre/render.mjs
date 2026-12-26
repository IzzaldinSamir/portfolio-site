import { launchChromium } from './browser-safety.cjs';
// Renders the optical fibre masters as 16-bit PNG. The path tracer is fibre.glsl, run in WebGL2.
//
//   npm install --no-save playwright-core      (uses the installed Microsoft Edge; ffmpeg must be on PATH)
//   node render.mjs <output folder> [name filter] [samples per pixel]
//
// Seeds are fixed, so the same GPU and driver give the same pixels.
import { chromium } from "playwright-core"; import fs from "fs"; import path from "path"; import { spawnSync } from "child_process";

const [folder, filter = "", samples] = process.argv.slice(2);
if (!folder) { console.error("node render.mjs <output folder> [name filter] [samples per pixel]"); process.exit(1); }
fs.mkdirSync(folder, { recursive: true });

const BASE = { yaw: 27, pitch: 9, dist: 30, fov: 47, cx: -3.4, cy: -.55, ap: .2, fz: 0, gap: .8, tilt: .8, sigma: 9, rough: .05, glow: 1, couple: .3, oz: .55, exp: 1, flagk: .8, spill: 1, front: .3 };
const THEME = { light: { exp: 1.02, flagk: .7, front: .12 }, dark: { exp: 1.75, spill: 6 } };
const PHONE = { cx: -3.2, cy: -.3, fov: 21 };      // closer, framed on the break
const STATE = { broken: {}, spliced: { gap: -1 } }; // a negative gap leaves one continuous fibre
const jobs = [];
for (const phone of [false, true]) for (const state of ["broken", "spliced"]) for (const theme of ["light", "dark"]) {
  const name = `fibre-${state}${phone ? "-phone" : ""}-${theme}`;
  if (name.includes(filter)) jobs.push({ L: theme === "light", out: path.join(folder, name + ".png"), W: phone ? 1320 : 3840, H: 720, SPP: +samples || (phone ? 3000 : 4000), o: { ...BASE, ...THEME[theme], ...(phone && PHONE), ...STATE[state] } });
}

const F=fs.readFileSync(new URL('fibre.glsl',import.meta.url),'utf8');const b=await launchChromium(chromium, import.meta.url, {channel:'msedge',args:['--use-angle='+(process.env.ANGLE||'d3d11'),'--enable-gpu','--ignore-gpu-blocklist']});
try {const g=await b.newPage();const t0=Date.now();const lg=m=>process.env.V&&console.error(((Date.now()-t0)/1000).toFixed(1),m);g.on('console',m=>lg(m.text().slice(0,300)));setTimeout(async()=>{console.log('TIMEOUT');await b.close();process.exit(1)},+(process.env.MAX||1800)*1000).unref();
await g.evaluate(async F=>{const c=document.createElement('canvas');const g=c.getContext('webgl2');g.getExtension('EXT_color_buffer_float');g.getExtension('EXT_float_blend');
 const sh=(t,s)=>{const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(x));return x};
 const P=g.createProgram();g.attachShader(P,sh(g.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}'));g.attachShader(P,sh(g.FRAGMENT_SHADER,F));g.linkProgram(P);if(!g.getProgramParameter(P,g.LINK_STATUS))throw new Error(g.getProgramInfoLog(P));
 window.run=async({W,H,SPP,L,o})=>{const Tx=[];const fb=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,fb);[0,1,2].forEach(i=>{const T=g.createTexture();Tx.push(T);g.bindTexture(g.TEXTURE_2D,T);g.texStorage2D(g.TEXTURE_2D,1,g.RGBA32F,W,H);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0+i,g.TEXTURE_2D,T,0)});g.drawBuffers([0,1,2].map(i=>g.COLOR_ATTACHMENT0+i));g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);
 const rad=Math.PI/180,Y=o.yaw*rad,X=o.pitch*rad,tg=[o.cx,o.cy,0],dir=[Math.sin(Y)*Math.cos(X),Math.sin(X),Math.cos(Y)*Math.cos(X)],ro=tg.map((v,i)=>v+dir[i]*o.dist),fw=dir.map(v=>-v),n=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)},cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],rt=n(cr(fw,[0,1,0])),up=cr(rt,fw);
 // focus on the cut itself
 const G=[-Math.max(o.gap,0)/2,0,.2],fd=G.reduce((s,v,i)=>s+(v-ro[i])*fw[i],0)+o.fz;
 console.log('linked');g.useProgram(P);const u=n=>g.getUniformLocation(P,n);g.uniform2f(u('R'),W,H);g.uniform3fv(u('ro_'),ro);g.uniform3fv(u('fw'),fw);g.uniform3fv(u('rt'),rt);g.uniform3fv(u('up'),up);g.uniform1f(u('tanf'),Math.tan(o.fov*rad/2));for(const k of['ap','tilt','sigma','rough','glow','couple','oz','flagk','front'])g.uniform1f(u(k),o[k]);g.uniform1f(u('fd'),fd);g.uniform1f(u('gap'),o.gap/2);g.uniform1i(u('L'),L);
 g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);g.viewport(0,0,W,H);g.enable(g.SCISSOR_TEST);const px=new Float32Array(4);
 for(let i=0;i<SPP;i++){g.uniform1i(u('fr'),i);for(let y=0;y<H;y+=320)for(let x=0;x<W;x+=1024){g.scissor(x,y,1024,320);g.drawArrays(g.TRIANGLES,0,3)}if(i%4==3){console.log('sample '+i+' err '+g.getError()+' lost '+g.isContextLost());g.readBuffer(g.COLOR_ATTACHMENT0);g.readPixels(0,0,1,1,g.RGBA,g.FLOAT,px);await new Promise(r=>setTimeout(r,0))}}
 const D=[0,1,2].map(i=>{g.readBuffer(g.COLOR_ATTACHMENT0+i);const a=new Float32Array(W*H*4);g.readPixels(0,0,W,H,g.RGBA,g.FLOAT,a);return a});
 console.log('read back');const bg=(L?[244,242,243]:[15,13,14]).map(v=>v/255),out=new Uint16Array(W*H*3);
 const S=x=>x<=.0031308?12.92*x:1.055*Math.pow(x,1/2.4)-.055;
 // Khronos PBR Neutral: keeps the material's own hue, only rolls off the highlights
 const tone=c=>{c=c.map(v=>v*o.exp);const p=Math.max(...c);if(p>=.76){const d=.24,n=1-d*d/(p+d-.76);c=c.map(v=>v*n/p);const g=1-1/(.15*(p-n)+1);c=c.map(v=>v+(n-v)*g)}return c.map(v=>S(Math.min(1,Math.max(0,v))))};
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=((H-1-y)*W+x)*4,n0=D[0][k+3],n1=D[1][k+3],N=n0+n1,t=n0?tone([D[0][k]/n0,D[0][k+1]/n0,D[0][k+2]/n0]):0;for(let c=0;c<3;c++){let v=0;if(n0)v+=n0/N*t[c];if(n1){let q=D[1][k+c]/Math.max(D[2][k+c],1e-6);q=Math.max(0,1+(q>0?q*o.spill:q));v+=n1/N*Math.min(1,bg[c]*Math.pow(q,1/2.2))}out[(y*W+x)*3+c]=Math.round(v*65535)}}
 let s='';const B=new Uint8Array(out.buffer);const parts=[];for(let i=0;i<B.length;i+=49152)parts.push(btoa(String.fromCharCode.apply(null,B.subarray(i,i+49152))));Tx.forEach(t=>g.deleteTexture(t));g.deleteFramebuffer(fb);return parts.join('|')}},F);
for(const {out,W,H,SPP,L,o} of jobs){const t1=Date.now();const r=await g.evaluate(j=>run(j),{W,H,SPP,L,o});const raw=Buffer.concat(r.split('|').map(x=>Buffer.from(x,'base64')));
const f=spawnSync('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgb48le','-s',`${W}x${H}`,'-i','-','-pix_fmt','rgb48be',out],{input:raw,maxBuffer:1e9});if(f.status)console.log(String(f.stderr));console.log(out,((Date.now()-t1)/1000).toFixed(1)+'s')}
await b.close();console.log('total',((Date.now()-t0)/1000).toFixed(1)+'s');
} finally { await b.close(); }
