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
  /* la misma lámpara colgante del estante de Biblioteca: el dibujo mide 240 de ancho y la pantalla termina en y=108 */
  var tapa=H-ph-h*.98,k=Math.max(.5,Math.min(W*.66,350,(tapa-46)*1.5)/240),lx=W/2,ly=Math.max(tapa-Math.min(64,H*.06)-25*k,84*k+8),baja=(H-ph-ly)/k+108,abre=(baja-108)*.478;
  caja=document.createElement('div');caja.className='abre27';caja.setAttribute('role','status');caja.setAttribute('aria-label','Abriendo BOOKCLUB');
  caja.innerHTML='<svg width="'+W+'" height="'+H+'" aria-hidden="true"><defs><linearGradient id="luzabre" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="lz"/><stop offset="1" class="lz fin"/></linearGradient></defs><g transform="translate('+(lx-120*k)+' '+(ly-108*k)+') scale('+k+')"><path class="cono" d="M22 108H218L'+(218+abre)+' '+baja+'H'+(22-abre)+'Z" fill="url(#luzabre)" opacity="0"/><g class="cae"><path class="lc" d="M120 -3000V40" stroke-width="4"/><path class="lb foco" d="M90 106a30 27 0 0 0 60 0Z"/><rect class="ls" x="103" y="26" width="34" height="24" rx="7"/><path class="ls" d="M78 44H162L226 108H14Z"/></g></g></svg><div class="suelo" style="height:'+ph+'px"></div>';
  var c=lom.cloneNode(true);c.removeAttribute('id');c.setAttribute('aria-hidden','true');c.style.cssText='left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px';
  [].forEach.call(c.querySelectorAll('button'),function(e){e.tabIndex=-1});caja.appendChild(c);document.body.appendChild(caja);
  return{lom:c,cae:caja.querySelector('.cae'),cono:caja.querySelector('.cono'),foco:caja.querySelector('.foco'),dx:centro,alto:(ly+30*k)/k+20,desde:desde}}
function quita(){if(caja){caja.remove();caja=null}}
function sale(){if(!caja)return;var c=caja;caja=null;c.style.pointerEvents='none';if(quieto||!c.animate){c.remove();return}
  c.animate([{transform:'none'},{transform:'translateY(-100%)'}],{duration:650,easing:'cubic-bezier(.6,0,.2,1)',fill:'forwards'}).onfinish=function(){c.remove()}}
function pintada(f){try{return !!f.contentDocument.querySelector('#app .view,.mesa27')}catch(e){return true}}
window.BCABRE={quita:quita,empieza:function(frame){
  if(vista)return;vista=true;var m;try{m=monta()}catch(e){}if(!m)return;
  var dur=3400,t0=Date.now(),e='cubic-bezier(.45,0,.2,1)';
  if(quieto||!m.cae.animate){m.lom.style.transform='translateX('+m.dx+'px)';m.cono.setAttribute('opacity','1');dur=300}
  else{
    m.lom.animate([{transform:'none'},{transform:'translateX('+m.dx+'px)'}],{delay:500,duration:1300,easing:e,fill:'both'});
    m.cae.animate([{transform:'translateY(-'+m.alto+'px)'},{transform:'none'}],{delay:500,duration:1400,easing:e,fill:'both'});
    [[m.cono,0],[m.foco,.3]].forEach(function(x){var ap=x[1];x[1]=1;x[0].animate([{opacity:ap,offset:0},{opacity:ap,offset:.66},{opacity:x[1],offset:.69},{opacity:x[1]*.35,offset:.75},{opacity:x[1],offset:.82},{opacity:x[1],offset:1}],{delay:500,duration:2200,fill:'both'})})}
  (function mira(){if(!caja)return;var t=Date.now()-t0;if(t>=dur&&pintada(frame)||t>9000)sale();else setTimeout(mira,60)})()}};
})();
