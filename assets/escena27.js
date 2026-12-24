/* BOOKCLUB 2027 · la mesa de lectura de «Hoy» y los objetos del menú.
   La escena se dibuja con el libro que la persona está leyendo, parado sobre otros dos de su biblioteca.
   Los colores de pared, lámpara y ventana cambian con el tema (variables en bc27.css); luna de noche, sol de día. */
(function(){
'use strict';
var N='#1B2145',K='#F2EDE4',L='#97A4E6',T='#6CC0C4',V='#A3CC72',M='#E6B24C',C='#FF7F57',MESA='#3B4585',PALETA=[T,V,M,L,C];
var CORTOS={'asegure-el-exito-en-su-matrimonio-antes-de-casarse':'Asegure el éxito en su matrimonio'};
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function oscuro(c){var a=parseInt(c.slice(1),16),b=parseInt(N.slice(1),16),r='#';[16,8,0].forEach(function(s){var v=Math.round(((a>>s)&255)*.82+((b>>s)&255)*.18);r+=('0'+v.toString(16)).slice(-2)});return r}
function lineas(t,max){var o=[''];String(t).split(' ').forEach(function(p){var u=o[o.length-1];if(u&&(u+' '+p).length>max)o.push(p);else o[o.length-1]=u?u+' '+p:p});return o}
/* Libro de pie, con canto de hojas arriba y a la derecha. (x,y) = esquina inferior izquierda */
function dePie(b,x,y,w){
  var h=w*4/3,g=w*.15,u=w*.085,t=y-h,hojas='';
  [.3,.55,.8].forEach(function(k){hojas+='<path d="M'+(x+w+g*k)+' '+(t+4-u*k)+'V'+(y-4-u*k)+'" stroke="#C9C1B2" stroke-width="1.5"/>'});
  var tapa=b.img?'<image href="'+esc(b.img)+'" x="'+x+'" y="'+t+'" width="'+w+'" height="'+h+'" preserveAspectRatio="xMidYMid slice"/>':
    '<g font-family="Bricolage Grotesque" font-weight="800" font-size="'+w*.135+'" letter-spacing="-.6" fill="'+N+'">'+lineas(b.t,12).slice(0,6).map(function(s,i){return '<text x="'+(x+w*.12)+'" y="'+(t+w*.24+i*w*.15)+'">'+esc(s)+'</text>'}).join('')+'</g>';
  return '<path d="M'+(x+g)+' '+(t-u)+'H'+(x+w+g)+'V'+(y-u)+'L'+(x+w)+' '+y+'V'+t+'H'+x+'Z" fill="'+oscuro(b.c)+'" stroke="'+N+'" stroke-width="4" stroke-linejoin="round"/>'+
    '<path d="M'+(x+4)+' '+t+'L'+(x+g+2)+' '+(t-u+5)+'H'+(x+w+g-5)+'L'+(x+w)+' '+t+'Z" fill="'+K+'"/><path d="M'+(x+w)+' '+(t+2)+'L'+(x+w+g-5)+' '+(t-u+7)+'V'+(y-u-5)+'L'+(x+w)+' '+(y-4)+'Z" fill="'+K+'"/>'+hojas+
    '<rect x="'+x+'" y="'+t+'" width="'+w+'" height="'+h+'" fill="'+b.c+'"/>'+tapa+'<rect x="'+x+'" y="'+t+'" width="'+w+'" height="'+h+'" fill="none" stroke="'+N+'" stroke-width="4" rx="3"/><path d="M'+(x+w*.055)+' '+t+'V'+y+'" stroke="'+N+'" stroke-width="2.5" opacity=".55"/>';
}
/* Libro acostado, visto por el lomo */
function acostado(b,x,y,w,h){
  var d=26,t=CORTOS[b.slug]||b.t,f=Math.min(17,(w-66)/(t.length*.5));
  if(f<9.5){var u=lineas(t,30);t=u[0]+(u.length>1?'…':'');f=Math.min(17,(w-66)/(t.length*.5))}
  return '<path d="M'+x+' '+(y-h)+'L'+(x+d)+' '+(y-h-15)+'H'+(x+w+d)+'L'+(x+w)+' '+(y-h)+'Z" fill="'+b.c+'" stroke="'+N+'" stroke-width="4" stroke-linejoin="round"/><path d="M'+(x+w)+' '+(y-h)+'L'+(x+w+d)+' '+(y-h-15)+'V'+(y-15)+'L'+(x+w)+' '+y+'Z" fill="'+K+'" stroke="'+N+'" stroke-width="4" stroke-linejoin="round"/>'+
    '<path d="M'+(x+w+3)+' '+(y-h*.62)+'l20-13M'+(x+w+3)+' '+(y-h*.34)+'l20-13" stroke="#B9B0A0" stroke-width="2"/><rect x="'+x+'" y="'+(y-h)+'" width="'+w+'" height="'+h+'" rx="7" fill="'+b.c+'" stroke="'+N+'" stroke-width="4"/>'+
    '<path d="M'+[x+17,x+24,x+w-17,x+w-24].map(function(v){return v+' '+(y-h+2)+'V'+(y-2)}).join('M')+'" stroke="'+N+'" stroke-width="2.5"/><text x="'+(x+w/2)+'" y="'+(y-h/2+f*.34)+'" text-anchor="middle" font-family="Bricolage Grotesque" font-weight="700" font-size="'+f+'" letter-spacing="-.4" fill="'+N+'">'+esc(t)+'</text>';
}
function ventana(c,x,y,k){return '<g class="'+c+'" transform="translate('+x+' '+y+') scale('+k+')"><rect class="vidrio" width="170" height="200" rx="8" stroke-width="9"/><path class="marco" d="M85 0V200M0 100H170" stroke-width="6"/><path class="luna" d="M128 28a26 26 0 1 0 18 40a22 22 0 0 1-18-40Z" fill="'+K+'"/><circle class="sol" cx="127" cy="50" r="24" fill="'+M+'"/><rect class="repisa" x="-14" y="198" width="198" height="13" rx="4"/></g>'}
/* libro: el que lee; otros: los dos de abajo, con colores distintos entre sí y del que lee */
function escena(libro,otros,id){
  var usados=[libro.c];otros=otros.slice(0,2).map(function(o){var c=o.c;if(usados.indexOf(c)>-1)c=PALETA.filter(function(p){return usados.indexOf(p)<0})[0];usados.push(c);return{t:o.t,c:c,slug:o.slug}});
  var pie=otros.length>1?332:otros.length?370:408;
  /* La luz es suave y se va perdiendo: cálida de noche, lila de día (Juan, 24-12). Los colores están en bc27.css */
  return '<defs><linearGradient id="cono'+id+'" gradientUnits="userSpaceOnUse" x1="248" y1="120" x2="384" y2="318"><stop offset="0" class="lz"/><stop offset="1" class="lz medio"/></linearGradient><radialGradient id="charco'+id+'"><stop offset="0" class="lz mesa"/><stop offset=".55" class="lz mesa"/><stop offset="1" class="lz fin"/></radialGradient></defs><rect class="muro" x="-3000" y="-3000" width="7000" height="3320"/><path d="M201 151L295 90L610 318H172Z" fill="url(#cono'+id+')"/>'+ventana('v-ancha',478,56,.82)+ventana('v-angosta',452,40,.6)+
  '<rect x="-3000" y="318" width="7000" height="3000" fill="'+MESA+'"/><rect x="-3000" y="318" width="7000" height="6" fill="'+K+'" opacity=".5"/><ellipse cx="404" cy="398" rx="228" ry="42" fill="url(#charco'+id+')"/>'+
  '<ellipse cx="128" cy="404" rx="76" ry="13" fill="'+N+'" opacity=".45"/><g class="lamp27"><path d="M66 400a62 17 0 0 1 124 0Z"/><path class="brazo" d="M128 388L96 218L214 92"/><g transform="translate(222 80) rotate(-33)"><path d="M-20-26h40l36 74h-112Z"/><rect x="-15" y="-44" width="30" height="22" rx="7"/><path d="M-28 48a28 25 0 0 0 56 0Z" style="fill:'+M+'"/></g></g><circle cx="96" cy="218" r="14" fill="'+C+'"/><circle cx="214" cy="92" r="11" fill="'+C+'"/>'+
  '<path d="M280 414H536L586 394H300Z" fill="'+N+'" opacity=".3"/>'+(otros[0]?acostado(otros[0],284,412,252,40):'')+(otros[1]?acostado(otros[1],302,372,212,36):'')+dePie(libro,340,pie,142)+
  '<g class="taza"><ellipse cx="602" cy="412" rx="34" ry="7" fill="'+N+'" opacity=".28"/><path d="M618 380h7a10 10 0 0 1 0 20h-9" fill="none" stroke="'+T+'" stroke-width="7"/><path d="M582 372H622V400a12 12 0 0 1-12 12H594a12 12 0 0 1-12-12Z" fill="'+T+'"/><ellipse cx="602" cy="372" rx="20" ry="5" fill="'+N+'"/></g>';
}
function svg(libro,otros){return '<svg class="e-angosta" viewBox="48 0 525 440" preserveAspectRatio="xMidYMax meet" aria-hidden="true">'+escena(libro,otros,'A')+'</svg><svg class="e-ancha" viewBox="0 0 640 440" preserveAspectRatio="xMidYMax meet" aria-hidden="true">'+escena(libro,otros,'B')+'</svg>'}
var O={
 hoy:'<path d="M10 61a15 5 0 0 1 32 0Z" fill="'+K+'"/><path d="M26 58L17 36L33 18" fill="none" stroke="'+K+'" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(35 15) rotate(-35)"><path d="M-6-7H6L15 13H-15Z" fill="'+C+'"/><path d="M-8 13a8 7 0 0 0 16 0Z" fill="'+M+'"/></g>',
 descubrir:'<rect x="9" y="20" width="30" height="41" rx="4" fill="'+M+'" stroke="'+N+'" stroke-width="2.5" transform="rotate(-10 24 60)"/><rect x="21" y="18" width="30" height="42" rx="4" fill="'+C+'" stroke="'+N+'" stroke-width="2.5" transform="rotate(6 36 60)"/><path d="M29 33h14M28 41h14M27 49h8" stroke="'+N+'" stroke-width="3" stroke-linecap="round"/>',
 biblioteca:[[4,14,T,''],[18,21,V,''],[35,15,C,'rotate(-11 42 62)']].map(function(l){return '<g transform="'+(l[3]||'rotate(0)')+'"><rect x="'+l[0]+'" y="'+l[1]+'" width="14" height="'+(62-l[1])+'" rx="2.5" fill="'+l[2]+'" stroke="'+N+'" stroke-width="2.5"/><path d="M'+l[0]+' '+(l[1]+8)+'h14M'+l[0]+' '+(l[1]+12)+'h14M'+l[0]+' 54h14" stroke="'+N+'" stroke-width="2"/></g>'}).join(''),
 ideas:'<rect x="8" y="15" width="38" height="47" rx="4" fill="'+L+'" stroke="'+N+'" stroke-width="2.5"/><path d="M16 15V62" stroke="'+N+'" stroke-width="2.5"/><path d="M23 28h15M23 37h15M23 46h9" stroke="'+N+'" stroke-width="3" stroke-linecap="round"/><path d="M41 53L56 22l6 3L47 56l-7 5Z" fill="'+K+'" stroke="'+N+'" stroke-width="2.5" stroke-linejoin="round"/>'};
function objeto(id){return '<svg class="obj" viewBox="0 0 64 66" aria-hidden="true"><ellipse class="luz" cx="32" cy="60" rx="32" ry="6" fill="'+M+'"/>'+O[id]+'</svg>'}
window.ESCENA27={svg:svg,objeto:objeto};
})();
