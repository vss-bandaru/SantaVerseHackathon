"use strict";
/* SantaVerse original vector art (v1.2). Everything is generated in code for this project:
   no stock images, no copied artwork. One light source from the top left: lit faces lighter,
   shaded faces darker. All decorative SVG is aria-hidden. */
(function(){
const C={red:"#B22222",redHi:"#DC2525",redSh:"#A82323",green:"#347433",pine:"#1B4D3E",leaf:"#5B7E3C",
 cream:"#FEF9E1",ice:"#BAD7E9",goldD:"#F08C00",gold:"#FFC107",glint:"#FFD51E",
 pink:"#D84040",rose:"#D25353",navy:"#141E46",indigo:"#161853",mint:"#96E5D1"};
let uid=0;const nid=p=>p+(++uid);
const f=n=>Math.round(n*10)/10;
const svg=(vb,body,cls="",extra="")=>'<svg class="art '+cls+'" viewBox="'+vb+'" aria-hidden="true" focusable="false" '+extra+'>'+body+'</svg>';
function rng(seed){return()=>{seed=(seed*1664525+1013904223)%4294967296;return seed/4294967296}}
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(a,b,t)=>"#"+rgb(a).map((v,i)=>Math.round(v+(rgb(b)[i]-v)*t).toString(16).padStart(2,"0")).join("");
const lt=(c,t)=>mix(c,"#ffffff",t),dk=(c,t)=>mix(c,"#000000",t);
const P=p=>f(p[0])+","+f(p[1]);
const poly=(pts,fill,extra="")=>'<polygon points="'+pts.map(P).join(" ")+'" fill="'+fill+'" '+extra+'/>';

/* Shared gold gradients (per SVG so ids never collide). */
function goldDefs(g){return '<linearGradient id="'+g+'gl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+C.glint+'"/><stop offset=".55" stop-color="'+C.gold+'"/><stop offset="1" stop-color="'+C.goldD+'"/></linearGradient>'+
 '<linearGradient id="'+g+'gh" x1="0" x2="1"><stop offset="0" stop-color="'+C.goldD+'"/><stop offset=".35" stop-color="'+C.glint+'"/><stop offset=".6" stop-color="'+C.gold+'"/><stop offset="1" stop-color="'+C.goldD+'"/></linearGradient>'}

/* Five-point star with bevelled points: a lighter and a darker half on each point. */
function bevelStar(cx,cy,R,r){const pts=[];for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rad=i%2?r:R;pts.push([cx+rad*Math.cos(a),cy+rad*Math.sin(a)])}
 let s="";for(let i=0;i<5;i++){const tip=pts[2*i],right=pts[2*i+1],left=pts[(2*i+9)%10];const litLeft=i!==2;
  s+=poly([[cx,cy],left,tip],litLeft?C.glint:C.gold)+poly([[cx,cy],tip,right],litLeft?C.goldD:"#d97800")}
 return s+'<polygon points="'+pts.map(P).join(" ")+'" fill="none" stroke="#b86400" stroke-width="1.6" stroke-linejoin="round"/><circle cx="'+f(cx-R*.18)+'" cy="'+f(cy-R*.22)+'" r="'+f(R*.08)+'" fill="#fff" opacity=".8"/>'}

/* ---------- small decorations ---------- */
function snowflake(cls="",color=C.ice,w=1.6){let arms="";for(let i=0;i<6;i++)arms+='<g transform="rotate('+i*60+' 50 50)"><path d="M50 50V8M50 22l-9-9M50 22l9-9M50 34l-7-6M50 34l7-6"/><circle cx="50" cy="8" r="2.4" fill="'+color+'" stroke="none"/></g>';
 return svg("0 0 100 100",'<g fill="none" stroke="'+color+'" stroke-width="'+w+'" stroke-linecap="round">'+arms+'<circle cx="50" cy="50" r="6"/></g>',"flake "+cls)}
function burst(cls="",color=C.gold){let rays="";for(let i=0;i<16;i++)rays+='<line x1="50" y1="50" x2="50" y2="'+(i%2?22:6)+'" transform="rotate('+i*22.5+' 50 50)"/>';
 return svg("0 0 100 100",'<g stroke="'+color+'" stroke-width="1.3" stroke-linecap="round" stroke-dasharray="2 3">'+rays+'</g><circle cx="50" cy="50" r="4" fill="'+color+'"/>',"burst "+cls)}
const sparklePath='M20 0C21.5 13 27 18.5 40 20C27 21.5 21.5 27 20 40C18.5 27 13 21.5 0 20C13 18.5 18.5 13 20 0Z';
function sparkle(cls="",color=C.ice){return svg("0 0 40 40",'<path d="'+sparklePath+'" fill="'+color+'"/>',"sparkle "+cls)}
function star(cls=""){return svg("0 0 100 100",bevelStar(50,52,46,19),"star "+cls)}

/* ---------- ornaments ---------- */
const ORN={red:["#E11A45","#FEF9E1"],gold:["#FFC107","#E11A45"],cream:["#FEF9E1","#F70063"],pine:["#347433","#FFD51E"],ice:["#BAD7E9","#1F06AC"],pink:["#FF6082","#FEF9E1"],navy:["#1F06AC","#FFD51E"],mint:["#00B7CD","#FEF9E1"],magenta:["#F70063","#FFD51E"],blue:["#2373F4","#FEF9E1"],orange:["#FF9100","#B2054C"],purple:["#8140DC","#FFD51E"],teal:["#118AB2","#FEF9E1"],raspberry:["#D10056","#FEF9E1"],royal:["#030164","#00B7CD"]};
function ornament(o={}){const shape=o.shape||"round",color=o.color||"gold",pattern=o.pattern||"stripes",len=o.len||60,g=nid("o"),r=rng(len*7+shape.length*13+color.length);
 const [base,pc]=ORN[color]||ORN.gold,y0=len+18;
 const thread='<line x1="50" y1="0" x2="50" y2="'+(len-8)+'" stroke="'+C.gold+'" stroke-width="1.2"/><circle cx="50" cy="'+(len-4)+'" r="4.5" fill="none" stroke="url(#'+g+'gh)" stroke-width="1.8"/>';
 if(shape==="star"){return svg("0 0 100 "+(len+110),'<defs>'+goldDefs(g)+'<radialGradient id="'+g+'halo"><stop offset="0" stop-color="'+C.glint+'" stop-opacity=".75"/><stop offset="1" stop-color="'+C.glint+'" stop-opacity="0"/></radialGradient></defs>'+thread+'<circle class="star-halo" cx="50" cy="'+(len+34)+'" r="46" fill="url(#'+g+'halo)"/>'+bevelStar(50,len+34,32,13),"ornament orn-star",'preserveAspectRatio="xMidYMin meet"')}
 const bodies={round:'<circle cx="50" cy="'+(y0+40)+'" r="40"/>',
  tear:'<path d="M50 '+y0+'C18 '+(y0+18)+' 10 '+(y0+58)+' 30 '+(y0+84)+'Q50 '+(y0+110)+' 70 '+(y0+84)+'C90 '+(y0+58)+' 82 '+(y0+18)+' 50 '+y0+'Z"/>',
  finial:'<path d="M50 '+y0+'C18 '+y0+' 14 '+(y0+46)+' 38 '+(y0+64)+'L50 '+(y0+126)+'L62 '+(y0+64)+'C86 '+(y0+46)+' 82 '+y0+' 50 '+y0+'Z"/>'};
 const body=bodies[shape]||bodies.round,bottom={round:y0+74,tear:y0+92,finial:y0+58}[shape]||y0+74,mid={round:y0+40,tear:y0+52,finial:y0+30}[shape]||y0+40;
 let pat="";
 if(pattern==="stripes")for(let k=-4;k<8;k++)pat+='<rect x="'+(k*20)+'" y="'+(y0-30)+'" width="8" height="200" fill="'+pc+'" opacity=".85" transform="rotate(28 50 '+mid+')"/>';
 else if(pattern==="dots")for(let yy=y0;yy<y0+130;yy+=15)for(let xx=(yy/15)%2?6:14;xx<100;xx+=16)pat+='<circle cx="'+xx+'" cy="'+yy+'" r="3.6" fill="'+pc+'"/>';
 else if(pattern==="zigzag"){const zz=(yy,amp,w,c)=>{let d="M-5 "+yy;for(let xx=-5;xx<=105;xx+=10)d+=" L"+xx+" "+(yy+((xx/10)%2?amp:-amp));return '<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linejoin="round"/>'};pat+=zz(mid-6,6,5,pc)+zz(mid+8,5,2.4,C.gold)+zz(mid+20,6,5,pc)}
 else if(pattern==="snow"){for(let i=0;i<10;i++){const x=12+r()*76,y=y0+8+r()*(bottom-y0-6),s=4+r()*3;pat+='<g stroke="'+pc+'" stroke-width="1.3" stroke-linecap="round" transform="translate('+f(x)+' '+f(y)+')"><path d="M0 -'+s+'V'+s+'M-'+f(s*.87)+' -'+f(s*.5)+'L'+f(s*.87)+' '+f(s*.5)+'M-'+f(s*.87)+' '+f(s*.5)+'L'+f(s*.87)+' -'+f(s*.5)+'"/></g>'}}
 else if(pattern==="glitter")for(let i=0;i<70;i++)pat+='<circle cx="'+f(r()*100)+'" cy="'+f(y0+r()*(bottom-y0+14))+'" r="'+f(.6+r()*1.2)+'" fill="'+(r()>.5?C.glint:C.cream)+'" opacity="'+f(.5+r()*.5)+'"/>';
 const defs='<defs>'+goldDefs(g)+'<clipPath id="'+g+'c">'+body+'</clipPath>'+
  '<radialGradient id="'+g+'b" cx="34%" cy="28%" r="80%"><stop offset="0" stop-color="'+lt(base,.55)+'"/><stop offset=".42" stop-color="'+base+'"/><stop offset="1" stop-color="'+dk(base,.42)+'"/></radialGradient>'+
  '<radialGradient id="'+g+'rim" cx="50%" cy="50%" r="55%"><stop offset=".72" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></radialGradient></defs>';
 const cap='<rect x="39" y="'+len+'" width="22" height="19" rx="3" fill="url(#'+g+'gh)" stroke="#b86400" stroke-width=".8"/>'+[43,46.5,50,53.5,57].map(x=>'<line x1="'+x+'" y1="'+(len+3)+'" x2="'+x+'" y2="'+(len+14)+'" stroke="#b86400" stroke-width=".9" opacity=".8"/>').join("")+'<rect x="38" y="'+(len+15)+'" width="24" height="4" rx="1.5" fill="'+C.goldD+'"/>';
 return svg("0 0 100 "+(len+150),defs+thread+
  '<g clip-path="url(#'+g+'c)"><rect x="0" y="'+(y0-10)+'" width="100" height="160" fill="url(#'+g+'b)"/>'+pat+'<rect x="0" y="'+(y0-10)+'" width="100" height="160" fill="url(#'+g+'b)" opacity=".28"/><rect x="0" y="'+(y0-10)+'" width="100" height="160" fill="url(#'+g+'rim)"/></g>'+
  '<path d="M27 '+(y0+30)+'Q29 '+(y0+10)+' 50 '+(y0+6)+'Q35 '+(y0+15)+' 33 '+(y0+33)+'Z" fill="#fff" opacity=".8"/>'+
  '<ellipse cx="62" cy="'+(bottom-6)+'" rx="11" ry="3.6" fill="'+lt(base,.7)+'" opacity=".45" transform="rotate(-12 62 '+(bottom-6)+')"/>'+cap,
  "ornament orn-"+shape,'preserveAspectRatio="xMidYMin meet"')}

/* ---------- garland ---------- */
function garlandGeom(W){const swags=Math.max(2,Math.round(W/400)),sw=W/swags;return {swags,sw,y:x=>{const t=(((x%sw)+sw)%sw)/sw;return 30+Math.sin(Math.PI*t)*48}}}
function holly(x,y,rot,r){const leaf='<path d="M0 0Q5 -5 10 -3L13 -9L16 -2L22 -6L23 0L30 0L26 5L30 10L22 10L21 16L15 11L10 15L9 8Q3 5 0 0Z" fill="'+C.green+'" stroke="'+C.pine+'" stroke-width="1.2" stroke-linejoin="round"/><path d="M2 1Q14 3 26 5" stroke="'+C.leaf+'" stroke-width="1.2" fill="none"/>';
 const berries=[[-2,-1],[5,3],[-6,6],[3,-6]].map(([bx,by])=>'<circle cx="'+bx+'" cy="'+by+'" r="5.2" fill="'+C.redHi+'" stroke="'+C.redSh+'" stroke-width="1"/><circle cx="'+(bx-1.6)+'" cy="'+(by-1.8)+'" r="1.5" fill="#fff" opacity=".85"/>').join("");
 return '<g transform="translate('+f(x)+' '+f(y)+') rotate('+rot+')"><g transform="rotate(200)">'+leaf+'</g><g transform="rotate(-20)">'+leaf+'</g><g transform="rotate(90) scale(.85)">'+leaf+'</g>'+berries+'</g>'}
function pinecone(x,y,rot){let s='<g transform="translate('+f(x)+' '+f(y)+') rotate('+rot+')"><ellipse cx="0" cy="12" rx="10" ry="16" fill="#5b3415"/>';
 for(let j=0;j<5;j++){const yy=2+j*5.6,w=7-Math.abs(j-2)*1.1;for(let k=-1;k<=1;k++)s+='<path d="M'+f(k*w-3.5)+' '+f(yy)+'Q'+f(k*w)+' '+f(yy+5)+' '+f(k*w+3.5)+' '+f(yy)+'" fill="#8a5221" stroke="#c97a2b" stroke-width=".9"/>'}
 return s+'<ellipse cx="-3" cy="6" rx="2.6" ry="4" fill="#fff" opacity=".18"/></g>'}
function bow(x,y,k=1,col=C.red,shade=C.redSh,edge=C.goldD){const hi='stroke="#fff" stroke-opacity=".45" stroke-width="1.3" fill="none" stroke-linecap="round"';
 return '<g class="bow" transform="translate('+f(x)+' '+f(y)+') scale('+k+')">'+
  '<path d="M-3 3C-9 20 -18 32 -15 52L-7 45L-1 54C-4 36 1 20 3 5Z" fill="'+col+'" stroke="'+edge+'" stroke-width="1.1"/>'+
  '<path d="M3 3C12 19 22 30 19 50L11 44L6 53C7 34 2 19 -1 5Z" fill="'+shade+'" stroke="'+edge+'" stroke-width="1.1"/>'+
  '<path d="M0 1C-10 -18 -35 -23 -37 -6C-38 7 -20 10 0 3Z" fill="'+col+'" stroke="'+edge+'" stroke-width="1.1"/><path d="M-5 0C-14 -9 -27 -11 -29 -4C-22 -5 -13 -3 -5 0Z" fill="'+shade+'"/><path d="M-31 -10Q-24 -17 -13 -13" '+hi+'/>'+
  '<path d="M0 1C10 -18 35 -23 37 -6C38 7 20 10 0 3Z" fill="'+shade+'" stroke="'+edge+'" stroke-width="1.1"/><path d="M5 0C14 -9 27 -11 29 -4C22 -5 13 -3 5 0Z" fill="'+dk(shade,.15)+'"/>'+
  '<ellipse cx="0" cy="1" rx="6.5" ry="7.5" fill="'+col+'" stroke="'+edge+'" stroke-width="1.1"/><path d="M-3 -3Q0 -5 3 -3" '+hi+'/></g>'}
/* ---------- isometric gift boxes ---------- */
function boxPatterns(g){return '<pattern id="'+g+'stripes" patternUnits="userSpaceOnUse" width="20" height="20" patternTransform="rotate(45)"><rect width="9" height="20" fill="'+C.redHi+'"/><rect x="9" width="1.5" height="20" fill="#fff" opacity=".35"/></pattern>'+
 '<pattern id="'+g+'dots" patternUnits="userSpaceOnUse" width="22" height="22"><circle cx="6" cy="6" r="3.3" fill="'+C.cream+'"/><circle cx="17" cy="17" r="3.3" fill="'+C.cream+'"/></pattern>'+
 '<pattern id="'+g+'snow" patternUnits="userSpaceOnUse" width="26" height="26"><g stroke="'+C.ice+'" stroke-width="1.2" stroke-linecap="round" transform="translate(13 13)"><path d="M0 -6V6M-5.2 -3L5.2 3M-5.2 3L5.2 -3"/></g><circle cx="1" cy="1" r="1.4" fill="'+C.mint+'"/></pattern>'}
// Map a local w×h rectangle onto an isometric face with a matrix, then draw paper, ribbon, highlight and shading.
function face(m,w,h,paper,pat,ribbon,shade,ribbons,g,lidShadow){let s='<g transform="matrix('+m.map(f).join(",")+')"><rect width="'+f(w)+'" height="'+f(h)+'" fill="'+paper+'"/>';
 if(pat)s+='<rect width="'+f(w)+'" height="'+f(h)+'" fill="url(#'+g+pat+')"/>';
 const rw=Math.max(10,w*.15);
 if(ribbons.includes("v"))s+='<rect x="'+f(w/2-rw/2)+'" width="'+f(rw)+'" height="'+f(h)+'" fill="'+ribbon+'"/><rect x="'+f(w/2-rw*.22)+'" width="2.2" height="'+f(h)+'" fill="#fff" opacity=".55"/><rect x="'+f(w/2+rw/2-1.6)+'" width="1.6" height="'+f(h)+'" fill="#000" opacity=".18"/>';
 if(ribbons.includes("h"))s+='<rect y="'+f(h/2-rw/2)+'" width="'+f(w)+'" height="'+f(rw)+'" fill="'+ribbon+'"/><rect y="'+f(h/2-rw*.22)+'" width="'+f(w)+'" height="2.2" fill="#fff" opacity=".55"/>';
 if(lidShadow)s+='<rect width="'+f(w)+'" height="7" fill="#000" opacity=".28"/>';
 if(shade)s+='<rect width="'+f(w)+'" height="'+f(h)+'" fill="'+shade[0]+'" opacity="'+shade[1]+'"/>';
 return s+'</g>'}
function isoBox(cx,base,s,h,o,g){const a=.866,b=.5,edge=o.edge||dk(o.paper,.55),k=1.09,sl=s*k,lh=Math.max(12,h*.2);
 const top=base-h,outline=(pts)=>'<polygon points="'+pts.map(P).join(" ")+'" fill="none" stroke="'+edge+'" stroke-width="1.6" stroke-linejoin="round"/>';
 const fr=[cx,base],L=[cx-a*s,base-b*s],R=[cx+a*s,base-b*s];
 let body=face([-a,-b,0,1,cx,top],s,h,o.paper,o.pat,o.ribbon,null,"v",g,true)+face([a,-b,0,1,cx,top],s,h,o.paper,o.pat,o.ribbon,["#000",.3],"v",g,true)+
  outline([fr,L,[L[0],L[1]-h],[cx,top],[R[0],R[1]-h],R]);
 // lid sits centred on the top face, a little wider than the box
 const ly=top-b*s+b*sl,lt0=ly-lh;
 let lid=face([-a,-b,0,1,cx,lt0],sl,lh,o.paper,o.pat,o.ribbon,["#000",.04],"v",g)+face([a,-b,0,1,cx,lt0],sl,lh,o.paper,o.pat,o.ribbon,["#000",.3],"v",g)+
  face([-a,-b,a,-b,cx,lt0],sl,sl,o.paper,o.pat,o.ribbon,["#fff",.2],"vh",g)+
  outline([[cx,ly],[cx-a*sl,ly-b*sl],[cx-a*sl,lt0-b*sl],[cx,lt0-2*b*sl],[cx+a*sl,lt0-b*sl],[cx+a*sl,ly-b*sl]])+
  '<path d="M'+P([cx-a*sl,lt0-b*sl])+'L'+P([cx,lt0])+'L'+P([cx+a*sl,lt0-b*sl])+'" stroke="#fff" stroke-opacity=".35" stroke-width="1.4" fill="none"/>';
 if(o.snow){const c=[cx,lt0-b*sl],S=sl*.36;lid+='<path d="M'+P([c[0]-a*S*1.5,c[1]])+'Q'+P([c[0]-a*S*.6,c[1]-b*S*1.6])+' '+P([c[0],c[1]-b*S*1.2])+'Q'+P([c[0]+a*S*.7,c[1]-b*S*1.7])+' '+P([c[0]+a*S*1.5,c[1]])+'Q'+P([c[0]+a*S*.5,c[1]+b*S*1.5])+' '+P([c[0],c[1]+b*S*1.3])+'Q'+P([c[0]-a*S*.6,c[1]+b*S*1.6])+' '+P([c[0]-a*S*1.5,c[1]])+'Z" fill="'+C.cream+'" stroke="'+C.ice+'" stroke-width="1.6"/>'}
 return {body,lid,center:[cx,lt0-b*sl],lidTop:lt0-2*b*sl,height:h+lh+b*s-b*sl}}

/* Big satin bow with two full loops, knot and curled tails. */
function bigBow(x,y,k,col){const sh=dk(col,.22),hi=lt(col,.35),edge=dk(col,.45);
 return '<g class="bigbow" transform="translate('+f(x)+' '+f(y)+') scale('+k+')">'+
  '<path d="M-4 4C-16 18 -30 22 -34 38C-36 46 -30 52 -24 48C-28 44 -28 38 -22 34C-12 26 -4 16 2 6Z" fill="'+sh+'" stroke="'+edge+'" stroke-width="1"/>'+
  '<path d="M4 4C14 20 30 24 36 40C38 48 32 54 26 50C30 46 30 40 24 36C14 28 6 18 -2 6Z" fill="'+col+'" stroke="'+edge+'" stroke-width="1"/>'+
  '<path d="M0 0C-8 -26 -46 -40 -52 -16C-56 2 -26 8 0 4Z" fill="'+col+'" stroke="'+edge+'" stroke-width="1.1"/><path d="M-6 -1C-16 -16 -38 -24 -42 -12C-32 -14 -18 -8 -6 -1Z" fill="'+sh+'"/><path d="M-46 -20Q-36 -32 -20 -26" stroke="'+hi+'" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".9"/>'+
  '<path d="M0 0C8 -26 46 -40 52 -16C56 2 26 8 0 4Z" fill="'+sh+'" stroke="'+edge+'" stroke-width="1.1"/><path d="M6 -1C16 -16 38 -24 42 -12C32 -14 18 -8 6 -1Z" fill="'+dk(col,.38)+'"/><path d="M22 -26Q36 -30 44 -22" stroke="'+hi+'" stroke-width="2" fill="none" stroke-linecap="round" opacity=".6"/>'+
  '<ellipse cx="0" cy="2" rx="10" ry="9" fill="'+col+'" stroke="'+edge+'" stroke-width="1.1"/><path d="M-5 -2Q0 -6 5 -2" stroke="'+hi+'" stroke-width="2" fill="none" stroke-linecap="round"/></g>'}

/* ---------- v1.3 flat cartoon art: gifts, round hat-boxes, leafy garland ---------- */
const PAL={pink:"#FF6082",magenta:"#F70063",royal:"#1F06AC",blue:"#2373F4",navy:"#030164",crimson:"#E11A45",teal:"#118AB2",red:"#DF301C",orange:"#FF9100",cyan:"#00B7CD",raspberry:"#D10056",wine:"#B2054C",purple:"#8140DC",gold:"#FFC107",green:"#347433",pine:"#1B4D3E",leaf:"#5B7E3C",cream:"#FEF9E1"};
function giftPatterns(g){const pat=(id,w,h,body,rot)=>'<pattern id="'+g+id+'" patternUnits="userSpaceOnUse" width="'+w+'" height="'+h+'"'+(rot?' patternTransform="rotate('+rot+')"':'')+'>'+body+'</pattern>';
 const flake='<g stroke="#fff" stroke-opacity=".75" stroke-width="1.6" stroke-linecap="round" fill="none"><path d="M0 -9V9M-7.8 -4.5L7.8 4.5M-7.8 4.5L7.8 -4.5M0 -6l-3 -3M0 -6l3 -3M0 6l-3 3M0 6l3 3"/></g>';
 const starP='<path d="M0 -8l2.4 5.2 5.6.6-4.2 3.8 1.2 5.6L0 12.4 -5 15.2l1.2-5.6L-8 5.8l5.6-.6z" fill="#fff" fill-opacity=".45"/>';
 return pat("flakes",56,56,'<g transform="translate(14 14)">'+flake+'</g><g transform="translate(42 42) scale(.7)">'+flake+'</g><circle cx="42" cy="12" r="2" fill="#fff" fill-opacity=".6"/><circle cx="12" cy="44" r="1.6" fill="#fff" fill-opacity=".6"/>')+
  pat("stripes",28,28,'<rect width="11" height="28" fill="#fff" fill-opacity=".22"/>',35)+
  pat("dots",24,20,'<circle cx="6" cy="6" r="3" fill="#fff" fill-opacity=".7"/><circle cx="18" cy="16" r="3" fill="#fff" fill-opacity=".7"/>')+
  pat("waves",40,16,'<path d="M0 8Q10 0 20 8T40 8" stroke="#fff" stroke-opacity=".45" stroke-width="2.4" fill="none"/>')+
  pat("stars",48,48,'<g transform="translate(12 10)">'+starP+'</g><g transform="translate(36 34) scale(.7)">'+starP+'</g>')+
  pat("bubbles",70,70,'<circle cx="18" cy="20" r="11" fill="#fff" fill-opacity=".18"/><circle cx="52" cy="48" r="16" fill="#fff" fill-opacity=".14"/><circle cx="50" cy="14" r="5" fill="#fff" fill-opacity=".2"/><circle cx="16" cy="56" r="6" fill="#fff" fill-opacity=".2"/>')+
  pat("dashes",22,22,'<path d="M0 11H8M14 11H22" stroke="#fff" stroke-opacity=".55" stroke-width="2.4" stroke-linecap="round"/>',45)}
function flatBow(x,y,k,col,style){const sh=dk(col,.25),hi=lt(col,.35);k=k||1;let s='<g class="cbow" transform="translate('+f(x)+' '+f(y)+') scale('+k+')">';
 if(style==="pom"){const loops=[[-150,1],[-120,1.05],[-90,1.1],[-60,1.05],[-30,1],[-170,.85],[-10,.85],[-135,.8],[-45,.8]];
  s+='<path d="M-6 0C-14 16 -22 24 -30 30L-20 32L-18 40C-8 30 -4 18 0 4Z" fill="'+sh+'"/><path d="M6 0C14 16 22 24 30 30L20 32L18 40C8 30 4 18 0 4Z" fill="'+sh+'"/>';
  loops.forEach(([a,sc],i)=>{s+='<g transform="rotate('+(a+90)+') scale('+sc+')"><path d="M0 0C-12 -10 -12 -34 0 -38C12 -34 12 -10 0 0Z" fill="'+(i%2?col:lt(col,.12))+'" stroke="'+sh+'" stroke-width="1.2"/><path d="M0 -6C-5 -14 -5 -28 0 -32" stroke="'+hi+'" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/></g>'});
  return s+'<circle r="8" fill="'+col+'" stroke="'+sh+'" stroke-width="1.2"/><circle cx="-2.5" cy="-2.5" r="2.4" fill="#fff" opacity=".5"/></g>'}
 if(style==="cord"){return s+'<g fill="none" stroke="'+col+'" stroke-width="3" stroke-linecap="round"><path d="M0 0C-10 -18 -34 -20 -32 -6C-30 4 -12 4 0 0Z"/><path d="M0 0C10 -18 34 -20 32 -6C30 4 12 4 0 0Z"/><path d="M-2 2C-8 14 -16 20 -22 30M2 2C8 14 14 22 18 32"/></g><circle r="4" fill="'+col+'"/></g>'}
 return s+'<path d="M-4 2C-12 18 -24 26 -30 40L-20 38L-16 48C-8 34 -2 18 2 4Z" fill="'+sh+'"/><path d="M4 2C12 18 22 26 28 40L18 38L16 48C8 34 2 18 -2 4Z" fill="'+col+'"/>'+
  '<path d="M0 0C-8 -24 -44 -36 -48 -14C-50 2 -24 6 0 2Z" fill="'+col+'"/><path d="M-4 -1C-14 -14 -34 -20 -38 -10C-28 -12 -16 -6 -4 -1Z" fill="'+sh+'"/><path d="M-42 -18Q-32 -28 -18 -24" stroke="'+hi+'" stroke-width="2.6" fill="none" stroke-linecap="round"/>'+
  '<path d="M0 0C8 -24 44 -36 48 -14C50 2 24 6 0 2Z" fill="'+col+'"/><path d="M4 -1C14 -14 34 -20 38 -10C28 -12 16 -6 4 -1Z" fill="'+sh+'"/><path d="M20 -26Q32 -30 40 -22" stroke="'+hi+'" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".8"/>'+
  '<rect x="-8" y="-7" width="16" height="15" rx="5" fill="'+col+'"/><rect x="-8" y="-7" width="16" height="15" rx="5" fill="#000" opacity=".1"/></g>'}
function giftTag(x,y,rot,col,icon){const ic=icon==="flake"?'<g stroke="'+col+'" stroke-width="1.6" stroke-linecap="round" transform="translate(19 14)"><path d="M0 -6V6M-5.2 -3L5.2 3M-5.2 3L5.2 -3"/></g>':'<path transform="translate(19 13) scale(.7)" d="M0 -9l2.6 5.6 6 .7-4.5 4.1 1.3 6L0 14.4 -5.4 17.4l1.3-6L-8.6 7.3l6-.7z" fill="'+col+'"/>';
 return '<g class="tag" transform="translate('+f(x)+' '+f(y)+') rotate('+rot+')"><path d="M6 0H32V30H6L0 15Z" transform="rotate(90 16 15) translate(0 0)" fill="'+PAL.cream+'" stroke="'+dk(PAL.cream,.25)+'" stroke-width="1.2"/><circle cx="19" cy="1" r="2.2" fill="'+dk(PAL.cream,.3)+'"/>'+ic+'</g>'}
/* Front-view cartoon gift. Returns body and lid separately so the lid can pop off. */
function cartoonBox(o,g){const {x,by,w,h}=o,col=o.color,lh=o.lidH||Math.max(18,h*.2),ov=o.ov||Math.max(5,w*.04),top=by-h,cx=x+w/2,rw=Math.max(12,w*.13),rib=o.ribbon,id=nid("cb");
 const pat=o.pat?'<rect x="'+x+'" y="'+top+'" width="'+w+'" height="'+h+'" fill="url(#'+g+o.pat+')"/>':"";
 let body,lid;
 if(o.round){const ry=Math.max(8,w*.12);
  const bodyPath='M'+x+' '+top+'L'+x+' '+f(by-ry)+'A'+f(w/2)+' '+f(ry)+' 0 0 0 '+(x+w)+' '+f(by-ry)+'L'+(x+w)+' '+top+'Z';
  body='<clipPath id="'+id+'"><path d="'+bodyPath+'"/></clipPath><path d="'+bodyPath+'" fill="'+col+'"/><g clip-path="url(#'+id+')">'+pat+'<rect x="'+f(x+w*.72)+'" y="'+top+'" width="'+f(w*.28)+'" height="'+h+'" fill="#000" opacity=".14"/><rect x="'+(x+6)+'" y="'+top+'" width="6" height="'+h+'" fill="#fff" opacity=".2"/><rect x="'+f(cx-rw/2)+'" y="'+top+'" width="'+f(rw)+'" height="'+h+'" fill="'+rib+'"/><rect x="'+f(cx)+'" y="'+top+'" width="'+f(rw/2)+'" height="'+h+'" fill="#000" opacity=".12"/><rect x="'+x+'" y="'+top+'" width="'+w+'" height="9" fill="#000" opacity=".2"/></g>';
  const lt0=top-lh+6,lw=w/2+ov;
  lid='<path d="M'+f(x-ov)+' '+f(lt0)+'L'+f(x-ov)+' '+f(lt0+lh)+'A'+f(lw)+' '+f(ry)+' 0 0 0 '+f(x+w+ov)+' '+f(lt0+lh)+'L'+f(x+w+ov)+' '+f(lt0)+'Z" fill="'+lt(col,.1)+'"/><path d="M'+f(x+w*.72)+' '+f(lt0)+'L'+f(x+w*.72)+' '+f(lt0+lh+ry*.8)+'A'+f(lw)+' '+f(ry)+' 0 0 0 '+f(x+w+ov)+' '+f(lt0+lh)+'L'+f(x+w+ov)+' '+f(lt0)+'Z" fill="#000" opacity=".12"/>'+
   '<rect x="'+f(cx-rw/2)+'" y="'+f(lt0)+'" width="'+f(rw)+'" height="'+f(lh+ry)+'" fill="'+rib+'"/><ellipse cx="'+f(cx)+'" cy="'+f(lt0)+'" rx="'+f(lw)+'" ry="'+f(ry)+'" fill="'+lt(col,.25)+'"/><ellipse cx="'+f(cx)+'" cy="'+f(lt0)+'" rx="'+f(rw/2+2)+'" ry="'+f(ry*.9)+'" fill="'+rib+'"/>';
  return {body,lid,top:lt0-ry}}
 body='<clipPath id="'+id+'"><rect x="'+x+'" y="'+top+'" width="'+w+'" height="'+h+'" rx="4"/></clipPath><rect x="'+x+'" y="'+top+'" width="'+w+'" height="'+h+'" rx="4" fill="'+col+'"/><g clip-path="url(#'+id+')">'+pat+
  '<rect x="'+f(x+w*.76)+'" y="'+top+'" width="'+f(w*.24)+'" height="'+h+'" fill="#000" opacity=".14"/><rect x="'+(x+5)+'" y="'+top+'" width="6" height="'+h+'" fill="#fff" opacity=".2"/>'+
  '<rect x="'+f(cx-rw/2)+'" y="'+top+'" width="'+f(rw)+'" height="'+h+'" fill="'+rib+'"/><rect x="'+f(cx)+'" y="'+top+'" width="'+f(rw/2)+'" height="'+h+'" fill="#000" opacity=".12"/><rect x="'+f(cx-rw/2+3)+'" y="'+top+'" width="2.4" height="'+h+'" fill="#fff" opacity=".45"/>'+
  (o.hband?'<rect x="'+x+'" y="'+f(top+h/2-rw/2)+'" width="'+w+'" height="'+f(rw)+'" fill="'+rib+'"/><rect x="'+x+'" y="'+f(top+h/2)+'" width="'+w+'" height="'+f(rw/2)+'" fill="#000" opacity=".12"/>':'')+
  '<rect x="'+x+'" y="'+top+'" width="'+w+'" height="10" fill="#000" opacity=".22"/></g>';
 const lt0=top-lh+4,lidId=nid("cl");
 lid='<clipPath id="'+lidId+'"><rect x="'+f(x-ov)+'" y="'+f(lt0)+'" width="'+f(w+2*ov)+'" height="'+f(lh)+'" rx="5"/></clipPath><rect x="'+f(x-ov)+'" y="'+f(lt0)+'" width="'+f(w+2*ov)+'" height="'+f(lh)+'" rx="5" fill="'+lt(col,.08)+'"/><g clip-path="url(#'+lidId+')">'+(o.pat?'<rect x="'+f(x-ov)+'" y="'+f(lt0)+'" width="'+f(w+2*ov)+'" height="'+f(lh)+'" fill="url(#'+g+o.pat+')"/>':'')+
  '<rect x="'+f(x+w*.76)+'" y="'+f(lt0)+'" width="'+f(w*.24+ov)+'" height="'+f(lh)+'" fill="#000" opacity=".14"/><rect x="'+f(x-ov)+'" y="'+f(lt0)+'" width="'+f(w+2*ov)+'" height="5" fill="#fff" opacity=".3"/>'+
  '<rect x="'+f(cx-rw/2)+'" y="'+f(lt0)+'" width="'+f(rw)+'" height="'+f(lh)+'" fill="'+rib+'"/><rect x="'+f(cx)+'" y="'+f(lt0)+'" width="'+f(rw/2)+'" height="'+f(lh)+'" fill="#000" opacity=".12"/></g>';
 return {body,lid,top:lt0}}
function giftStack(){const g=nid("gs"),P=PAL;
 const b1=cartoonBox({x:96,by:560,w:368,h:118,color:P.magenta,pat:"bubbles",ribbon:P.gold,hband:true},g);
 const b2=cartoonBox({x:150,by:b1.top+2,w:260,h:120,color:P.blue,pat:"stars",ribbon:P.pink},g);
 const b3=cartoonBox({x:206,by:b2.top+2,w:148,h:104,color:P.orange,pat:"waves",ribbon:P.purple},g);
 const f1=cartoonBox({x:28,by:604,w:124,h:118,color:P.cyan,pat:"dots",ribbon:P.crimson,round:true},g);
 const f2=cartoonBox({x:404,by:608,w:126,h:92,color:P.purple,pat:"flakes",ribbon:P.gold,hband:true},g);
 const f3=cartoonBox({x:218,by:612,w:120,h:56,color:P.red,pat:"dashes",ribbon:P.green},g);
 return svg("0 -40 560 680",'<defs>'+goldDefs(g)+giftPatterns(g)+'<filter id="'+g+'blur" x="-.3" y="-1" width="1.6" height="3"><feGaussianBlur stdDeviation="14"/></filter><radialGradient id="'+g+'halo"><stop offset="0" stop-color="'+C.glint+'" stop-opacity=".95"/><stop offset="1" stop-color="'+C.glint+'" stop-opacity="0"/></radialGradient></defs>'+
  '<ellipse class="ground" cx="280" cy="612" rx="250" ry="30" fill="#3b0606" opacity=".55" filter="url(#'+g+'blur)"/>'+
  '<g class="stack"><g class="box1">'+b1.body+b1.lid+'</g><g class="box2">'+b2.body+b2.lid+'</g>'+
  '<g class="box3"><g class="box3-body">'+b3.body+'</g><g class="lid">'+b3.lid+flatBow(280,b3.top+2,1.6,P.magenta,"pom")+'</g></g>'+
  giftTag(150,b2.top+40,-12,P.blue,"star")+'<path class="tag-string" d="M172 '+f(b2.top+40)+'C190 '+f(b2.top+20)+' 200 '+f(b2.top+8)+' 214 '+f(b2.top+4)+'" stroke="'+P.gold+'" stroke-width="1.4" fill="none"/>'+
  '<g class="box4">'+f1.body+f1.lid+flatBow(90,f1.top+4,.8,P.crimson,"classic")+'</g>'+
  '<g class="box5">'+f2.body+f2.lid+flatBow(467,f2.top+2,.75,P.gold,"cord")+giftTag(482,f2.top+18,8,P.purple,"flake")+'</g>'+
  '<g class="box6">'+f3.body+f3.lid+flatBow(278,f3.top+2,.6,P.green,"classic")+'</g>'+
  '<g class="topstar"><circle class="star-halo" cx="280" cy="'+f(b3.top-78)+'" r="58" fill="url(#'+g+'halo)" opacity=".6"/>'+bevelStar(280,b3.top-78,40,16)+'</g></g>',"giftstack")}
function present(kind="cream"){const g=nid("pr"),P=PAL;const o=kind==="green"?{color:P.green,pat:"stars",ribbon:P.crimson,bow:P.crimson,style:"pom"}:kind==="gold"?{color:P.royal,pat:"flakes",ribbon:P.gold,bow:P.gold,style:"classic"}:{color:P.magenta,pat:"bubbles",ribbon:P.gold,bow:P.gold,style:"classic"};
 const b=cartoonBox({x:70,by:300,w:180,h:150,color:o.color,pat:o.pat,ribbon:o.ribbon},g);
 return svg("0 -10 320 340",'<defs>'+goldDefs(g)+giftPatterns(g)+'<filter id="'+g+'blur" x="-.3" y="-1" width="1.6" height="3"><feGaussianBlur stdDeviation="10"/></filter></defs><ellipse cx="160" cy="304" rx="125" ry="18" fill="#3d0606" opacity=".45" filter="url(#'+g+'blur)"/><g class="present-body">'+b.body+'</g><g class="lid">'+b.lid+flatBow(160,b.top+2,1.25,o.bow,o.style)+'</g><g class="glow" opacity="0"><circle cx="160" cy="120" r="90" fill="'+C.glint+'" opacity=".35"/></g>',"present-art")}
/* Leafy fir garland like a greeting card: sprigs of leaf-needles, nestled baubles, fairy lights, bows at the high points. */
function garland(W=1600,opts={}){const r=rng(opts.seed||11),H=190,G=garlandGeom(W),g=nid("gar"),P=PAL;
 const shades=[P.pine,P.green,P.leaf],paths=["","",""];
 const leaf=(x,y,a,L,wd)=>{const ca=Math.cos(a),sa=Math.sin(a),px=-sa*wd,py=ca*wd,ex=x+ca*L,ey=y+sa*L,mx=x+ca*L*.5,my=y+sa*L*.5;return "M"+f(x)+" "+f(y)+"Q"+f(mx+px)+" "+f(my+py)+" "+f(ex)+" "+f(ey)+"Q"+f(mx-px)+" "+f(my-py)+" "+f(x)+" "+f(y)+"Z"};
 for(let pass=0;pass<3;pass++)for(let x=-40;x<W+40;x+=pass===2?34:26){const y=G.y(x)+(r()-.5)*8+(pass-1)*3,dir=r()>.5?1:-1,base=dir>0?0:Math.PI,tilt=(r()-.5)*1.3,ang=base+tilt+(r()-.5)*.4,len=54+r()*24;
  let d="";const sx=x,sy=y;for(let k=1;k<=7;k++){const t=k/7.6,bx=sx+Math.cos(ang)*len*t,by=sy+Math.sin(ang)*len*t,L=15+r()*6-(k>5?4:0);d+=leaf(bx,by,ang-.85,L,3.6)+leaf(bx,by,ang+.85,L,3.6)}
  d+=leaf(sx+Math.cos(ang)*len*.92,sy+Math.sin(ang)*len*.92,ang,16,3.8);paths[pass]+=d}
 let stems="";
 let wire="M-20 "+f(G.y(-20)+14);for(let x=-14;x<=W+20;x+=8)wire+=" L"+x+" "+f(G.y(x)+14+7*Math.sin(x/26));
 const bulbC=[P.magenta,P.gold,P.cyan,P.orange,P.pink,P.blue,P.purple,"#4fbf5a"];let bulbs="",bi=0;
 for(let x=26;x<W;x+=40){const y=G.y(x)+16+7*Math.sin(x/26),c=bulbC[bi%bulbC.length];bulbs+='<g class="bulb" style="--d:'+(bi%8)*0.18+'s" transform="translate('+f(x)+' '+f(y)+') rotate('+f(-20+r()*40)+')"><circle class="halo" cx="0" cy="6" r="9" fill="'+c+'" filter="url(#'+g+'glow)"/><rect x="-2.2" y="-3" width="4.4" height="4" rx="1" fill="'+P.pine+'"/><ellipse class="glass" cx="0" cy="6" rx="3.6" ry="5.6" fill="'+c+'"/><ellipse cx="-1.1" cy="4" rx="1" ry="2" fill="#fff" opacity=".75"/></g>';bi++}
 const baubleC=[P.crimson,P.gold,P.blue,P.pink,P.orange,P.teal,P.purple,P.cyan,P.raspberry,P.cream];let baubles="",ci=0;
 for(let x=50;x<W;x+=62+r()*30){const y=G.y(x)+6+(r()-.5)*16,c=baubleC[ci++%baubleC.length],rad=8+r()*5;
  baubles+=(r()>.75?'<g transform="translate('+f(x)+' '+f(y)+')"><line x1="0" y1="0" x2="0" y2="10" stroke="'+P.gold+'" stroke-width="1"/><path d="M0 10C-6 14 -6 24 0 32C6 24 6 14 0 10Z" fill="'+c+'"/><path d="M-2 14C-3 18 -3 22 -1 26" stroke="#fff" stroke-width="1.4" opacity=".6" fill="none"/></g>':
   '<g transform="translate('+f(x)+' '+f(y)+')"><rect x="-2.5" y="'+f(-rad-3)+'" width="5" height="4" rx="1" fill="'+P.gold+'"/><circle r="'+f(rad)+'" fill="'+c+'"/><path d="M0 -'+f(rad)+'A'+f(rad)+' '+f(rad)+' 0 0 1 0 '+f(rad)+'Z" fill="#000" opacity=".14"/><circle cx="'+f(-rad*.35)+'" cy="'+f(-rad*.35)+'" r="'+f(rad*.3)+'" fill="#fff" opacity=".6"/></g>')}
 let snow="";for(let x=16;x<W;x+=46){const y=G.y(x)-14-r()*4;snow+='<ellipse cx="'+f(x)+'" cy="'+f(y)+'" rx="'+f(4+r()*5)+'" ry="'+f(2+r()*1.4)+'" fill="'+C.cream+'" opacity=".95"/>'}
 const bowC=[P.crimson,P.magenta,P.red,P.raspberry];let bows="";for(let i=0;i<=G.swags;i++){const x=i*G.sw,c=bowC[i%bowC.length];bows+=flatBow(x,G.y(x)+4,1.3,c,"classic")}
 return svg("0 0 "+W+" "+H,'<defs>'+goldDefs(g)+'<filter id="'+g+'glow" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="3"/></filter></defs>'+
  '<path d="'+paths[0]+'" fill="'+shades[0]+'"/><path d="'+paths[1]+'" fill="'+shades[1]+'"/><path d="'+wire+'" stroke="#2a1a10" stroke-width="1.3" fill="none" opacity=".75"/>'+bulbs+'<path d="'+paths[2]+'" fill="'+shades[2]+'"/>'+baubles+snow+bows,"garland",'width="'+W+'" height="'+H+'"')}

/* Gold sleigh with three reindeer (original silhouette). */
function sleigh(){const g=nid("sl"),fill='url(#'+g+'gl)';
 const deer=(x,y,ph)=>{const leg=(x1,y1,dx,dy)=>'<path d="M'+x1+' '+y1+'l'+dx+' '+dy+'" stroke="'+fill+'" stroke-width="3" stroke-linecap="round"/>';
  return '<g transform="translate('+x+' '+y+')"><ellipse cx="0" cy="0" rx="20" ry="8" fill="'+fill+'"/>'+leg(12,4,ph?12:8,ph?8:12)+leg(8,5,ph?6:14,ph?12:4)+leg(-12,4,ph?-12:-6,ph?8:12)+leg(-15,3,ph?-16:-12,ph?2:10)+
  '<path d="M14 -3Q20 -12 24 -18" stroke="'+fill+'" stroke-width="6" stroke-linecap="round" fill="none"/><ellipse cx="28" cy="-20" rx="7" ry="4.5" fill="'+fill+'" transform="rotate(-18 28 -20)"/>'+
  '<path d="M24 -24l-4 -12m0 0l-5 -2m5 2l2 -6M28 -24l2 -12m0 0l5 -3m-5 3l-1 -6" stroke="'+fill+'" stroke-width="1.8" stroke-linecap="round" fill="none"/><path d="M-20 -3l-6 -5" stroke="'+fill+'" stroke-width="3" stroke-linecap="round"/></g>'};
 return svg("0 0 320 100",'<defs>'+goldDefs(g)+'</defs><g class="sleigh-body">'+
  '<path d="M8 58Q10 30 34 28L74 28Q84 28 84 42L84 58Z" fill="'+fill+'"/><path d="M0 70Q4 80 20 80L92 80Q104 80 110 66" stroke="'+fill+'" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M26 58V80M66 58V80" stroke="'+fill+'" stroke-width="3"/>'+
  '<circle cx="40" cy="16" r="7" fill="'+fill+'"/><path d="M34 12L46 4L50 14Z" fill="'+fill+'"/><path d="M30 30Q40 18 52 30Z" fill="'+fill+'"/><ellipse cx="66" cy="22" rx="12" ry="10" fill="'+fill+'"/>'+
  '<path d="M84 40Q130 30 160 44T230 40T300 40" stroke="'+C.gold+'" stroke-width="1.2" fill="none" opacity=".9"/></g>'+deer(150,52,0)+deer(212,46,1)+deer(274,40,0),"sleigh")}

/* Icicles hanging from a snow cap; each icicle is its own group so it can sway. */
function icicles(n=22){const r=rng(5);let s="";for(let i=0;i<n;i++){const x=8+i*(584/n)+r()*8,w=6+r()*7,h=12+r()*24;s+='<g class="icicle"><path d="M'+f(x-w/2)+' 0L'+f(x+w/2)+' 0L'+f(x+r()*2-1)+' '+f(h)+'Z" fill="url(#icg)"/><path d="M'+f(x-w/4)+' 1L'+f(x-w/8)+' '+f(h*.6)+'" stroke="#fff" stroke-width="1" opacity=".7"/></g>'}
 return svg("0 0 600 40",'<defs><linearGradient id="icg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="'+C.ice+'"/><stop offset="1" stop-color="'+C.ice+'" stop-opacity=".2"/></linearGradient></defs>'+s,"icicles",'preserveAspectRatio="none"')}

function drifts(cls=""){return svg("0 0 1440 160",'<path d="M0 90C120 50 220 60 330 80S560 40 700 62 940 100 1080 70 1320 40 1440 70V160H0Z" fill="'+C.ice+'" opacity=".9"/><path d="M0 118C150 84 260 92 400 108S640 82 800 96 1060 126 1200 104 1380 90 1440 100V160H0Z" fill="'+C.cream+'"/><g fill="#fff" opacity=".9"><circle cx="210" cy="104" r="3"/><circle cx="640" cy="96" r="2.5"/><circle cx="1010" cy="112" r="3"/><circle cx="1300" cy="100" r="2"/></g>',"drifts "+cls,'preserveAspectRatio="none"')}
function snowcap(cls=""){return svg("0 0 400 34",'<path d="M0 30C6 12 24 6 40 14S66 4 86 10 118 18 136 8 170 2 190 12 228 20 250 8 290 4 310 14 348 18 364 8 392 6 400 22V34H0Z" fill="'+C.cream+'"/><path d="M14 28C40 22 70 26 96 24S150 20 180 26 250 24 290 22 360 26 390 26" stroke="'+C.ice+'" stroke-width="3" fill="none" stroke-linecap="round"/>',"snowcap "+cls,'preserveAspectRatio="none"')}
function cornerRibbon(){return ""}
function brandMark(){return svg("0 0 64 64",'<rect x="6" y="24" width="52" height="34" rx="6" fill="'+C.green+'" stroke="'+C.cream+'" stroke-width="2.5"/><rect x="2" y="16" width="60" height="12" rx="4" fill="'+C.green+'" stroke="'+C.cream+'" stroke-width="2.5"/><rect x="27" y="16" width="10" height="42" fill="'+C.gold+'"/><path d="M32 16c-6-10-18-10-16-3 2 5 10 4 16 3zm0 0c6-10 18-10 16-3-2 5-10 4-16 3z" fill="'+C.gold+'" stroke="'+C.goldD+'" stroke-width="1.5"/><path d="M50 2l2.4 5.2 5.6.6-4.2 3.8 1.2 5.6L50 14.4 45 17.2l1.2-5.6L42 7.8l5.6-.6z" fill="'+C.gold+'" stroke="'+C.goldD+'"/>',"brandmark")}
function patternURI(){const s='<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220" viewBox="0 0 220 220"><g fill="none" stroke="#FEF9E1" stroke-opacity=".07" stroke-width="1.2" stroke-linecap="round"><g transform="translate(55 55)"><path d="M0-22V22M-19-11L19 11M-19 11L19-11M0-14l-5-5M0-14l5-5M0 14l-5 5M0 14l5 5"/></g><g transform="translate(165 160) scale(.7)"><path d="M0-22V22M-19-11L19 11M-19 11L19-11M0-14l-5-5M0-14l5-5M0 14l-5 5M0 14l5 5"/></g><path d="M150 40l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/><path d="M40 170l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g></svg>';return 'url("data:image/svg+xml,'+encodeURIComponent(s)+'")'}

window.Art={C,snowflake,burst,sparkle,sparklePath,star,bevelStar,ornament,garland,garlandGeom,giftStack,present,sleigh,icicles,drifts,snowcap,cornerRibbon,brandMark,patternURI};
})();
