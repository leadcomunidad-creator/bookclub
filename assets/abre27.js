/* 28-dic-2026 · La transición de BOOKCLUB: los mismos libros de la portada; la lámpara baja y se prende.
   El mismo ritmo de STARS y THE WAY, recién ingrese o ya tenga su cuenta:
   quieto 0,5 s, se mueve 2,2 s, descansa 0,7 s y sube como un telón, cuando la app ya está pintada. */
(function(){
var caja=null,vista=false,quieto=matchMedia('(prefers-reduced-motion:reduce)').matches;
function monta(){
  var W=innerWidth,H=innerHeight,lom=document.getElementById('estanteria'),piso=document.querySelector('.piso');
  if(!lom||!lom.children.length)return null;
  var r=lom.getBoundingClientRect(),p=piso.getBoundingClientRect(),desde=r.width>0,ph=desde&&p.height?H-p.top:(W<900?98:Math.max(56,Math.min(96,H*.09)));
  var w=desde?r.width:Math.min(W-44,W<900?560:640),h=desde?r.height:Math.min(H*.5,W<640?400:600),x=desde?r.left:(W-w)/2,y=H-ph-h,centro=(W-w)/2-x;
  var tapa=H-ph-h*.98,k=Math.min(W*.0045,(tapa-20)/150,2.7);if(k<.62)k=.62;var lx=W/2,ly=Math.max(tapa-Math.min(60,H*.06),112*k*.6+30),a=87*k,b=43*k,al=114*k;
  caja=document.createElement('div');caja.className='abre27';caja.setAttribute('role','status');caja.setAttribute('aria-label','Abriendo BOOKCLUB');
  caja.innerHTML='<svg width="'+W+'" height="'+H+'" aria-hidden="true"><path class="cono" d="M'+(lx-a*.77)+' '+ly+'H'+(lx+a*.77)+'L'+(lx+Math.max(w*.62,a*1.5))+' '+(H-ph)+'H'+(lx-Math.max(w*.62,a*1.5))+'Z" fill="#E6B24C" opacity="0"/><g class="cae"><path d="M'+lx+' '+(-H)+'V'+(ly-al)+'" stroke="var(--ink)" stroke-width="'+5*k+'"/><ellipse class="foco" cx="'+lx+'" cy="'+ly+'" rx="'+36*k+'" ry="'+24*k+'" fill="#E6B24C"/><path d="M'+(lx-a)+' '+ly+'L'+(lx-b)+' '+(ly-al)+'H'+(lx+b)+'L'+(lx+a)+' '+ly+'Z" fill="var(--ink)"/></g></svg><div class="suelo" style="height:'+ph+'px"></div>';
  var c=lom.cloneNode(true);c.removeAttribute('id');c.setAttribute('aria-hidden','true');c.style.cssText='left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px';
  [].forEach.call(c.querySelectorAll('button'),function(e){e.tabIndex=-1});caja.appendChild(c);document.body.appendChild(caja);
  return{lom:c,cae:caja.querySelector('.cae'),cono:caja.querySelector('.cono'),foco:caja.querySelector('.foco'),dx:centro,alto:ly+30,desde:desde}}
function quita(){if(caja){caja.remove();caja=null}}
function sale(){if(!caja)return;var c=caja;caja=null;c.style.pointerEvents='none';if(quieto||!c.animate){c.remove();return}
  c.animate([{transform:'none'},{transform:'translateY(-100%)'}],{duration:650,easing:'cubic-bezier(.6,0,.2,1)',fill:'forwards'}).onfinish=function(){c.remove()}}
function pintada(f){try{return !!f.contentDocument.querySelector('#app .view,.mesa27')}catch(e){return true}}
window.BCABRE={quita:quita,empieza:function(frame){
  if(vista)return;vista=true;var m;try{m=monta()}catch(e){}if(!m)return;
  var dur=3400,t0=Date.now(),e='cubic-bezier(.45,0,.2,1)';
  if(quieto||!m.cae.animate){m.lom.style.transform='translateX('+m.dx+'px)';m.cono.setAttribute('opacity','.32');dur=300}
  else{
    m.lom.animate([{transform:'none'},{transform:'translateX('+m.dx+'px)'}],{delay:500,duration:1300,easing:e,fill:'both'});
    m.cae.animate([{transform:'translateY(-'+m.alto+'px)'},{transform:'none'}],{delay:500,duration:1400,easing:e,fill:'both'});
    [[m.cono,.32],[m.foco,1]].forEach(function(x){x[0].animate([{opacity:x[1]===1?.25:0,offset:0},{opacity:x[1]===1?.25:0,offset:.66},{opacity:x[1],offset:.69},{opacity:x[1]*.35,offset:.75},{opacity:x[1],offset:.82},{opacity:x[1],offset:1}],{delay:500,duration:2200,fill:'both'})})}
  (function mira(){if(!caja)return;var t=Date.now()-t0;if(t>=dur&&pintada(frame)||t>9000)sale();else setTimeout(mira,60)})()}};
})();
