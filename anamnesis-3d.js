/* MedON · Estructura de la anamnesis: revisión por sistemas y examen físico sobre un paciente 3D.
   Usa el paciente de /assets/abdomen-3d (piel y huesos de BodyParts3D, CC BY-SA 2.1 Japón; manos de WebXR Input Profiles, MIT).
   Corazón, grandes vasos y encéfalo: BodyParts3D, simplificados. Pulmones, tráquea, tiroides, riñones, vejiga y bazo: modelos propios. */
(function(){
'use strict';
if(window.MedonAnamnesis3D)return;
var DIR='',VER='?v=1',W=window,D=document;
var QUIETO=!!(W.matchMedia&&W.matchMedia('(prefers-reduced-motion: reduce)').matches);
function cl(x,a,b){return x<a?a:x>b?b:x;}function ss(a,b,x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}

/* ---------- contenido ---------- */
/* cada sistema: nombre, síntomas, preguntas, vísceras, marcas [x,y,z o atrás], cámara [posición, objetivo] en decímetros */
var RX=[
 {n:'General o constitucional',s:'Fiebre, astenia, adinamia y cambios de peso.',q:['¿Ha tenido fiebre o escalofríos?','¿Se siente más cansado de lo habitual?','¿Ha subido o bajado de peso sin proponérselo?'],v:[],m:[[0,-120],[0,-400],[-95,-900],[95,-900]],c:[[-7,0,32.4],[0,-5.9,0]]},
 {n:'Piel y faneras',s:'Lesiones, prurito y cambios de color, del cabello y de las uñas.',q:['¿Le ha salido alguna mancha, brote o lesión en la piel?','¿Tiene prurito?','¿Ha notado caída del cabello o cambios en las uñas?'],v:[],m:[[-222,-400],[-262,-640],[60,-190]],c:[[-10,-2.4,17],[-1.3,-3.9,0]]},
 {n:'Cabeza, ojos y oídos',s:'Cefalea y alteraciones visuales o auditivas.',q:['¿Le duele la cabeza?','¿Ve borroso, doble o ha perdido visión?','¿Escucha bien? ¿Tiene zumbido en los oídos?'],v:[],m:[[0,190],[-30,128],[30,128]],c:[[-4.2,2,8.6],[0,1,0]]},
 {n:'Respiratorio',s:'Tos, disnea y dolor pleurítico.',q:['¿Tiene tos? ¿Con expectoración?','¿Siente falta de aire en reposo o con el esfuerzo?','¿Le duele el tórax al respirar profundo?'],v:['pulmonD','pulmonI','traquea'],m:[[-75,-150],[75,-150]],c:[[-4,-.4,13.5],[0,-1.5,0]]},
 {n:'Cardiovascular',s:'Palpitaciones, dolor precordial y edema.',q:['¿Ha sentido que el corazón le late rápido o irregular?','¿Le ha dolido el pecho?','¿Se le hinchan las piernas?'],v:['aorta','corazon','coronarias'],m:[[42,-175]],c:[[3.4,-.8,12.5],[.2,-1.7,0]]},
 {n:'Gastrointestinal',s:'Náuseas, dolor abdominal y hematemesis.',q:['¿Tiene náuseas o vómito? ¿Ha vomitado sangre?','¿Le duele el abdomen?','¿Han cambiado sus deposiciones?'],v:['*colon'],m:[[0,-440]],c:[[-3.4,-3,13],[0,-4.1,0]]},
 {n:'Neurológico',s:'Mareo, parestesias y pérdida de la conciencia.',q:['¿Ha tenido mareo o vértigo?','¿Siente hormigueo o pérdida de fuerza en alguna parte?','¿Ha perdido el conocimiento?'],v:['corteza','cerebelo'],m:[[0,200]],c:[[-6.4,3,6.8],[0,1.35,0]]},
 {n:'Genitourinario',s:'Disuria, hematuria y dolor lumbar.',q:['¿Le arde al orinar?','¿Ha visto sangre en la orina?','¿Le duele la región lumbar?'],v:['rinonD','rinonI','vejiga'],m:[[-62,-355,1],[62,-355,1]],c:[[-5.4,-3,-13.6],[0,-4.4,0]]},
 {n:'Psiquiátrico y salud mental',s:'Ansiedad, insomnio y cambios de ánimo.',q:['¿Cómo ha estado su ánimo en las últimas semanas?','¿Duerme bien?','¿Se ha sentido ansioso o preocupado la mayor parte del día?'],v:[],m:[[0,150]],c:[[3.2,1.7,9],[0,.9,0]]},
 {n:'Ginecoobstétrico',s:'Alteraciones menstruales y gestaciones previas. Se pregunta a toda paciente cuando corresponda.',q:['¿Cuándo fue su última menstruación?','¿Sus ciclos son regulares?','¿Ha estado en embarazo? ¿Cuántas veces?'],v:[],m:[[0,-520]],c:[[-3,-3.8,12.6],[0,-5,0]]},
 {n:'Endocrino y metabólico',s:'Poliuria e intolerancia al frío o al calor.',q:['¿Orina más de lo habitual? ¿Tiene mucha sed?','¿Tolera mal el frío o el calor?','¿Ha notado aumento de tamaño del cuello?'],v:['tiroides','traquea'],m:[[0,-8]],c:[[-2.6,.5,8.4],[0,.1,0]]},
 {n:'Musculoesquelético',s:'Artralgias, mialgias y limitación funcional.',q:['¿Le duelen las articulaciones o los músculos?','¿Amanece con rigidez? ¿Cuánto le dura?','¿Hay movimientos que ya no puede hacer?'],v:['*huesos'],m:[[-95,-958],[95,-958]],c:[[-7.4,-3.6,22],[0,-5.6,0]]},
 {n:'Hematológico y linfático',s:'Equimosis, sangrado fácil y adenopatías.',q:['¿Le salen moretones sin golpearse?','¿Sangra con facilidad, por ejemplo de las encías?','¿Se ha palpado masas en el cuello, las axilas o las ingles?'],v:['bazo'],m:[[-42,25],[42,25]],c:[[5.6,.4,14.5],[.1,-1.2,0]]}
];
var EXA=[
 {n:'Técnicas',p:[
  {n:'Inspección',x:'Observa antes de tocar: actitud, simetría, color de la piel, cicatrices y movimientos respiratorios. Necesitas buena luz y descubrir solo la zona que vas a examinar.',r:'El error más común es saltársela.',f:'insp',c:[[-7.6,11.6,8.6],[0,1.7,2.6]]},
  {n:'Palpación',x:'Usa manos tibias. Empieza superficial y sigue con la profunda. Aporta temperatura, consistencia, dolor, masas y frémito.',r:'Deja para el final la zona que duele.',f:'palp',c:[[6.6,9.6,9.6],[0,2,4.2]]},
  {n:'Percusión',x:'Apoya el dedo medio de una mano y golpéalo con el dedo medio de la otra, con un movimiento corto de la muñeca. El sonido dice si debajo hay aire, líquido o tejido sólido.',r:'Timpánico, resonante, mate: aprende primero cómo suena lo normal.',f:'perc',c:[[4.6,8.4,7.6],[-.5,2.1,2.2]]},
  {n:'Auscultación',x:'Apoya el fonendoscopio directo sobre la piel, nunca sobre la ropa. El diafragma capta los sonidos agudos y la campana, los graves.',r:'En el abdomen se ausculta antes de percutir y palpar, porque la manipulación cambia los ruidos intestinales.',f:'ausc',c:[[6.2,8.6,6.6],[.5,2.1,1.9]]}]},
 {n:'Orden por sistemas',p:[
  ['Signos vitales','Presión arterial, frecuencia cardíaca, frecuencia respiratoria, temperatura y saturación de oxígeno. Todo examen empieza aquí, sin importar el sistema.','sv',[[-6.6,7.6,6.6],[-1.6,1.4,2.2]]],
  ['Estado general','Aspecto, estado de conciencia, hidratación, estado nutricional y dificultad respiratoria.','',[[-13,15,17],[0,1,5]]],
  ['Piel y faneras','Color, temperatura, turgencia, lesiones, cabello y uñas.','piel',[[-7.2,7.4,10],[-2,1.3,4.9]]],
  ['Cabeza y cuello','Cráneo, ojos, oídos, nariz, boca, tiroides y ganglios.','cab',[[-5.2,6.6,3.6],[0,1.5,-1]]],
  ['Cardiovascular','Ingurgitación yugular, choque de punta, ruidos cardíacos, soplos y pulsos.','car',[[6.2,8.6,6.6],[.5,2.1,1.9]]],
  ['Respiratorio','Patrón respiratorio, expansión, frémito, percusión y murmullo vesicular.','res',[[-5.4,9.6,7],[0,2,1.7]]],
  ['Abdomen','Inspección, auscultación, percusión y palpación, en ese orden.','abd',[[6.6,9.6,9.6],[0,2,4.2]]],
  ['Genitourinario','Puño percusión renal, puntos ureterales y genitales cuando esté indicado, con consentimiento y acompañante.','gen',[[-5.4,10,11],[0,1.8,5.2]]],
  ['Osteomuscular','Simetría, arcos de movimiento, fuerza y signos inflamatorios de las articulaciones.','ost',[[-9,8.2,14],[-.6,1.8,8]]],
  ['Neurológico','Conciencia, pares craneales, fuerza, sensibilidad, reflejos, coordinación y marcha.','neu',[[-6.6,6.4,-3.4],[0,1.5,-1.4]]],
  ['Psiquiátrico','Apariencia, afecto, pensamiento, sensopercepción, juicio e introspección.','psi',[[5,6.6,2.6],[0,1.5,-1.1]]]
 ].map(function(a){return {n:a[0],x:a[1],f:a[2],c:a[3]};})}
];

/* ---------- carga única del paciente ---------- */
function trae(u,ok){return new Promise(function(si,no){if(ok())return si();var s=D.createElement('script');s.src=u;s.onload=function(){ok()?si():no(new Error(u));};s.onerror=function(){no(new Error('sin respuesta: '+u));};D.head.appendChild(s);});}
var base=null,VI=null;
function prepara(){return base||(base=trae('vendor/three-r128.min.js',function(){return !!W.THREE;}).then(function(){return trae('vendor/three-r128-orbit.js',function(){return !!THREE.OrbitControls;});})
  .then(function(){return trae('vendor/three-r128-gltf.js',function(){return !!THREE.GLTFLoader;});}).then(function(){return trae('assets/abdomen-3d/paciente-3d.js?v=2',function(){return !!W.MedonPaciente;});}));}
function visceras(){return VI||(VI=fetch(DIR+'visceras.bin.gz'+VER).then(function(r){if(!r.ok)throw new Error('visceras '+r.status);return r.arrayBuffer();}).then(function(b){if(new Uint8Array(b,0,1)[0]!==31)return b;return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();}).then(function(buf){
  var n=new DataView(buf).getUint32(4,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,8,n))),B=new Uint8Array(buf,8+n),o=0,G={};
  H.forEach(function(e){var v=e.v,m=v*3,q=e.f*3,p=new Float32Array(m),I=v<65536?new Uint16Array(q):new Uint32Array(q),i,k,j,h=0;
    for(k=0;k<3;k++){var c=0;for(i=0;i<v;i++){j=B[o+k*v+i]|B[o+m+k*v+i]<<8;c+=(j>>>1)^-(j&1);p[i*3+k]=c*e.k+e.o[k];}}o+=m*2;
    for(i=0;i<q;i++){j=B[o+i]|B[o+q+i]<<8|B[o+2*q+i]<<16;I[i]=h-j;if(!j)h++;}o+=q*3;
    var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setIndex(new THREE.BufferAttribute(I,1));g.computeVertexNormals();G[e.n]=g;});return G;}));}

/* los labios se pintan por posición sobre la boca */
function labios(m){var f=m.onBeforeCompile;m.onBeforeCompile=function(s,r){f(s,r);s.fragmentShader=s.fragmentShader.replace(/vM\.y/g,'labM').replace('vec3 c=uTono;','float labM=(1.-smoothstep(.7,1.12,length(vec2(vB.x/25.,(vB.y-LABY)/7.5))))*step(66.,vB.z)*.8;vec3 c=uTono;'.replace('LABY','67.')).replace('roughnessFactor=mix(roughnessFactor,.42,labM);','');};m.customProgramCacheKey=function(){return 'anamnesis-piel';};m.needsUpdate=true;}
var COL={corazon:0xb8453c,coronarias:0xe2574a,aorta:0xc8372e,pulmonD:0xe09a90,pulmonI:0xe09a90,traquea:0xe8dcc2,corteza:0xe3b3a4,cerebelo:0xcf9586,tiroides:0xb04a3a,rinonD:0x9c4236,rinonI:0x9c4236,vejiga:0xe0b070,bazo:0x86344a};
function monta(h){
  var modo=h.getAttribute('data-modo'),rx=modo==='rxs',gr=0,pa=0,auto=!QUIETO&&!rx,t=0,vis=true,R,E,cam,orb,P,cama,an=null,tocado=false,sucio=true,Ls=[],ov={},aros=[],cuff,fon,mzc=0,actual='';
  var LI=rx?RX:null;
  h.innerHTML='<div class="a3">'+(rx?'':'<div class="a3-f" role="group" aria-label="Qué ver">'+EXA.map(function(g,i){return '<button type="button" data-g="'+i+'"><i style="background:'+(i?'#7bdda9':'#e0a81a')+'"></i>'+g.n+'</button>';}).join('')+'</div>')+
    '<div class="a3-g"><div class="a3-i"><div class="a3-v an-v"><canvas class="a3-c an-c"></canvas><svg class="an-ln" aria-hidden="true"></svg><div class="a3-z"><button type="button" data-z="1" aria-label="Acercar"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></button><button type="button" data-z="-1" aria-label="Alejar"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 12h14"/></svg></button><button type="button" data-z="0" aria-label="Centrar la vista"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="5"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg></button></div><div class="a3-msg" role="status"><p>Cargando el paciente en 3D…</p></div></div><div class="a3-l"><span>Arrastra para girar el modelo</span></div></div>'+
    '<div class="a3-p"><h3 class="a3-t"></h3><p class="a3-x" aria-live="polite"></p><div class="an-q"></div><div class="a3-b"><button type="button" class="a3-an" aria-label="Anterior">Anterior</button><div class="a3-d"></div><button type="button" class="a3-si">Siguiente</button></div><button type="button" class="a3-au"></button><div class="a3-s"></div></div></div></div>';
  var $=function(q){return h.querySelector(q);},$$=function(q){return [].slice.call(h.querySelectorAll(q));},V=$('.an-v'),LN=$('.an-ln');
  function lista(){return rx?RX:EXA[gr].p;}
  function panel(){var L=lista(),e=L[pa];$('.a3-t').textContent=e.n;$('.a3-x').textContent=rx?e.s:e.x;
    $('.an-q').innerHTML=rx?'<small>Pregúntalo así</small><ul>'+e.q.map(function(x){return '<li>'+x+'</li>';}).join('')+'</ul>':e.r?'<p>'+e.r+'</p>':'';
    $('.a3-d').innerHTML=L.map(function(_,i){return '<button type="button" data-p="'+i+'" class="'+(i===pa?'on':'')+'" aria-label="'+(i+1)+' de '+L.length+'"></button>';}).join('');
    $('.a3-s').innerHTML=L.map(function(x,i){return '<button type="button" data-p="'+i+'" class="'+(i===pa?'on':'')+'"'+(i===pa?' aria-current="true"':'')+'>'+(rx||!gr?'':(i+1)+'. ')+x.n+'</button>';}).join('');
    $('.a3-an').disabled=pa===0;$('.a3-si').disabled=pa===L.length-1;$('.a3-au').textContent=auto?'Pausar el recorrido':'Recorrido automático';$('.a3-au').classList.toggle('on',auto);
    $$('.a3-f button').forEach(function(b,i){b.classList.toggle('on',i===gr);b.setAttribute('aria-pressed',String(i===gr));});}
  function ir(i){pa=cl(i,0,lista().length-1);t=0;tocado=false;panel();if(P){pon();encuadra();}sucio=true;}
  h.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var d=b.dataset;
    if(d.g!=null){gr=+d.g;ir(0);}else if(d.p!=null){auto=false;ir(+d.p);}else if(d.z!=null){d.z==='0'?(tocado=false,encuadra()):acerca(d.z==='1'?.86:1.16);}
    else if(b.classList.contains('a3-an')){auto=false;ir(pa-1);}else if(b.classList.contains('a3-si')){auto=false;ir(pa+1);}else if(b.classList.contains('a3-au')){auto=!auto;t=0;panel();}});
  h.addEventListener('keydown',function(e){if(e.key==='ArrowRight'){auto=false;ir(pa+1);e.preventDefault();}else if(e.key==='ArrowLeft'){auto=false;ir(pa-1);e.preventDefault();}});
  panel();
  function msg(x){var m=$('.a3-msg');m.style.display=x?'flex':'none';if(x)m.innerHTML='<p>'+x+'</p>';}

  /* ---------- cámara ---------- */
  function encuadra(ya){var c=lista()[pa].c,a=cam.aspect,f=a<1.15?Math.pow(1.15/a,.62):1,to=new THREE.Vector3().fromArray(c[1]),po=new THREE.Vector3().fromArray(c[0]).sub(to).multiplyScalar(f).add(to);
    if(ya||QUIETO){cam.position.copy(po);orb.target.copy(to);an=null;}else{an={p0:cam.position.clone().sub(orb.target),t0:orb.target.clone(),p1:po.clone().sub(to),t1:to,k:0};an.s0=new THREE.Spherical().setFromVector3(an.p0);an.s1=new THREE.Spherical().setFromVector3(an.p1);var dt=an.s1.theta-an.s0.theta;if(dt>Math.PI)an.s1.theta-=6.28318;if(dt<-Math.PI)an.s1.theta+=6.28318;}sucio=true;}
  function acerca(f){an=null;tocado=true;var v=cam.position.clone().sub(orb.target);cam.position.copy(orb.target).add(v.setLength(cl(v.length()*f,4,46)));sucio=true;}

  /* ---------- vísceras vistas a través de la piel ---------- */
  function capa(g,c,k){var m=new THREE.ShaderMaterial({transparent:true,uniforms:{c:{value:new THREE.Color(c).convertSRGBToLinear()},a:{value:0},e:{value:k||0}},
      vertexShader:'uniform float e;varying vec3 n,v;void main(){n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
      fragmentShader:'uniform vec3 c;uniform float a;varying vec3 n,v;void main(){float d=abs(dot(normalize(n),v));vec3 q=c*(.34+.72*pow(d,.8))+vec3(.5)*pow(d,26.)*.35;q=mix(q,vec3(1.,.93,.86),pow(1.-d,3.)*.35);gl_FragColor=vec4(pow(q,vec3(1./2.2)),a);}'});
    var o=new THREE.Mesh(g,m);o.renderOrder=40;o.visible=false;o.frustumCulled=false;P.grupo.add(o);return o;}
  function arma(){
    var limpiaZ=new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,0,0,0,0,0,0],3)),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthTest:false,depthWrite:false}));limpiaZ.renderOrder=39;limpiaZ.frustumCulled=false;limpiaZ.onBeforeRender=function(r){r.clearDepth();};P.grupo.add(limpiaZ);
    for(var i=0;i<4;i++){var g=new THREE.Group(),m=function(o){return new THREE.MeshBasicMaterial({color:0x00a04a,transparent:true,opacity:o,depthTest:false,side:2,toneMapped:false});};
      g.add(new THREE.Mesh(new THREE.CircleGeometry(5.5,28),m(1)),new THREE.Mesh(new THREE.RingGeometry(.8,1,48),m(1)),new THREE.Mesh(new THREE.RingGeometry(.8,1,48),m(1)));var w=new THREE.Mesh(new THREE.RingGeometry(5.5,7.6,28),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,depthTest:false,side:2,toneMapped:false}));g.add(w);
      g.children.forEach(function(x){x.renderOrder=60;});g.visible=false;P.grupo.add(g);aros.push(g);}
    /* tensiómetro en el brazo derecho */
    cuff=new THREE.Group();var tela=new THREE.MeshStandardMaterial({color:new THREE.Color(0x2b4a7c).convertSRGBToLinear(),roughness:.9});var a=new THREE.Vector3(-181,-140,-24),b=new THREE.Vector3(-203,-262,-31),dir=b.clone().sub(a),cy=new THREE.Mesh(new THREE.CylinderGeometry(64,57,dir.length()*.86,40,1,true),tela);tela.side=2;cy.position.copy(a).add(b).multiplyScalar(.5);cy.quaternion.setFromUnitVectors(new THREE.Vector3(0,-1,0),dir.clone().normalize());cy.castShadow=true;cuff.add(cy);
    var tb=new THREE.CatmullRomCurve3([[-190,-250,22],[-196,-300,60],[-250,-330,70],[-340,-320,20],[-380,-300,-60]].map(function(p){return new THREE.Vector3(p[0],p[1],p[2]);}));cuff.add(new THREE.Mesh(new THREE.TubeGeometry(tb,50,4.2,10),new THREE.MeshStandardMaterial({color:0x181c1f,roughness:.5})));P.grupo.add(cuff);
    /* fonendoscopio */
    fon=new THREE.Group();var me=new THREE.MeshStandardMaterial({color:0xb9c1c6,metalness:.85,roughness:.28}),ne=new THREE.MeshStandardMaterial({color:new THREE.Color(0x14523a).convertSRGBToLinear(),roughness:.45});
    var d1=new THREE.Mesh(new THREE.CylinderGeometry(21,23,8,40),me);d1.rotation.x=Math.PI/2;d1.position.z=4;var d2=new THREE.Mesh(new THREE.CylinderGeometry(13,17,9,32),me);d2.rotation.x=Math.PI/2;d2.position.z=12;var d3=new THREE.Mesh(new THREE.TorusGeometry(22.5,2.2,10,44),ne);d3.position.z=1.5;
    var tu=new THREE.CatmullRomCurve3([[0,-10,12],[2,-34,16],[-20,-90,60],[-90,-120,140],[-190,-90,230],[-270,-20,330]].map(function(p){return new THREE.Vector3(p[0],p[1],p[2]);}));fon.add(d1,d2,d3,new THREE.Mesh(new THREE.TubeGeometry(tu,90,5,12),ne));fon.traverse(function(o){o.castShadow=true;});P.grupo.add(fon);}
  function marca(i,m,color){var g=aros[i],s=P.sup(m[0],m[1],m[2]);g.visible=true;g.userData.p=s.p;g.userData.n=s.n;g.position.set(s.p[0]+s.n[0]*3,s.p[1]+s.n[1]*3,s.p[2]+s.n[2]*3);}
  function pon(){
    var e=lista()[pa];for(var k in ov)ov[k].meta=0;aros.forEach(function(a){a.visible=false;});P.limpia();cuff.visible=fon.visible=false;
    mzc=0;if(rx){e.v.forEach(function(k){if(k==='*colon')mzc=1;else if(k==='*huesos')['hp','hc','hf'].forEach(function(q){ov[q].meta=1;});else ov[k].meta=1;});e.m.forEach(function(m,i){marca(i,m);});}
    else{var f=e.f;if(f==='sv')cuff.visible=true;if(f==='ausc'||f==='car')fon.visible=true;
      ({piel:[[-222,-400],[-262,-640]],cab:[[0,190],[0,-8]],gen:[[0,-520]],ost:[[-95,-958],[95,-958]],neu:[[0,200]],psi:[[0,150]],'':[[0,-160]]}[f]||[]).forEach(function(m,i){marca(i,m);});}
    actual=e.f;}
  function cuadro(T){
    var e=lista()[pa],i,k;
    for(k in ov){var o=ov[k],a=o.material.uniforms.a;a.value+=((o.meta||0)*.94-a.value)*(QUIETO?1:.14);if(a.value<.01)a.value=0;o.visible=a.value>0;}
    P.U.uVen.value+=(mzc-P.U.uVen.value)*(QUIETO?1:.12);if(P.U.uVen.value<.01)P.U.uVen.value=0;P.organos.visible=P.U.uVen.value>0;
    P.U.uInsp.value=2.4+2.4*Math.sin(T*1.5);
    if(ov.corazon){var la=1+.028*Math.pow(Math.max(0,Math.sin(T*7)),3);[ov.corazon,ov.coronarias].forEach(function(o){o.scale.setScalar(la);o.position.set(20*(1-la),-165*(1-la),30*(1-la));});var re=1+.022*Math.sin(T*1.5);[ov.pulmonD,ov.pulmonI].forEach(function(o){o.scale.set(re,re,re);o.position.set(0,-110*(1-re),10*(1-re));});}
    var qc=new THREE.Quaternion().copy(P.grupo.quaternion).invert().multiply(cam.quaternion);
    aros.forEach(function(g,j){if(!g.visible)return;g.quaternion.copy(qc);var u=(T*.55+j*.21)%1,w=(u+.5)%1,r=lista()[pa].c,es=cl(cam.position.distanceTo(orb.target)/14,.55,2.4);g.children[0].scale.setScalar(es);g.children[3].scale.setScalar(es);g.children[1].scale.setScalar(es*(8+26*u));g.children[2].scale.setScalar(es*(8+26*w));g.children[1].material.opacity=1-u;g.children[2].material.opacity=1-w;});
    if(!rx){P.U.uHn.value.forEach(function(v){v.set(0,0,0);});for(k in P.man)P.man[k].visible=false;var f=e.f,s,u,h1;
      if(f==='insp')P.U.uInsp.value=7+7*Math.sin(T*1.5);
      if(f==='palp'||f==='abd'){var L=[[70,-480],[72,-350],[0,-350],[-62,-350],[-70,-440],[0,-500]],q=T/2.2,n=Math.floor(q)%L.length,m=L[(n+L.length-1)%L.length],z=L[n];u=q%1;h1=ss(0,.35,u);var x=m[0]+(z[0]-m[0])*h1,y=m[1]+(z[1]-m[1])*h1,S0=P.sup(m[0],m[1]),S1=P.sup(z[0],z[1]),zz=S0.p[2]+(S1.p[2]-S0.p[2])*h1,d=Math.sin(Math.PI*ss(.4,1,u))*17;P.coloca('plana',[x,y,zz+2],[-.18,.05,-.97],[1,.34,-.16],-d*.95+18*Math.sin(Math.PI*h1));P.presion(0,z?[z[0],z[1],S1.p[2]]:0,[0,0,1],d,42);}
      if(f==='perc'||f==='res'){var ps=f==='res'?[[-62,-205],[60,-205]]:[[-62,-205]],ci=Math.floor(T/3)%ps.length;s=P.sup(ps[ci][0],ps[ci][1]);var c=T%1.5,g=0;[.35,.72].forEach(function(b){var w=c-b;if(Math.abs(w)<.17)g=Math.max(g,1-Math.abs(w)/.17);});
        P.coloca('planaI',[s.p[0],s.p[1],s.p[2]+3],[.06,0,-1],[.93,.36,-.08],0);P.coloca('percute',[s.p[0]+4,s.p[1]+4,s.p[2]+19],[.2,.42,-.88],[.32,.9,.4],34*(1-g));}
      if(f==='ausc'||f==='car'){var ps2=[[-34,-108],[34,-108],[26,-178],[78,-186]],q2=T/2.6,n2=Math.floor(q2)%4,a0=ps2[(n2+3)%4],a1=ps2[n2],h2=ss(0,.3,q2%1),A=P.sup(a0[0],a0[1]),B=P.sup(a1[0],a1[1]),pt=[0,1,2].map(function(j){return A.p[j]+(B.p[j]-A.p[j])*h2;}),nn=[0,1,2].map(function(j){return A.n[j]+(B.n[j]-A.n[j])*h2;}),up=12*Math.sin(Math.PI*h2);
        fon.position.set(pt[0]+nn[0]*up,pt[1]+nn[1]*up,pt[2]+nn[2]*up);fon.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(nn[0],nn[1],nn[2]).normalize());
        P.coloca('punta',[pt[0]+nn[0]*(up+17),pt[1]+nn[1]*(up+17),pt[2]+nn[2]*(up+17)],[.62,.12,-.77],[.7,.1,.7],0);}
    }
    P.grupo.updateMatrixWorld(true);R.render(E.S,cam);}
  var T=0,ult=0;
  function bucle(ah){requestAnimationFrame(bucle);var dt=Math.min(.05,(ah-ult)/1000);ult=ah;if(!vis||D.hidden||!h.offsetParent)return;
    if(!QUIETO){T+=dt;}if(auto){t+=dt;if(t>(rx?5:gr?5:8)){if(pa<lista().length-1)ir(pa+1);else ir(0);}}
    if(an){an.k=Math.min(1,an.k+dt/1.25);var e=ss(0,1,an.k),s=new THREE.Spherical(an.s0.radius+(an.s1.radius-an.s0.radius)*e,an.s0.phi+(an.s1.phi-an.s0.phi)*e,an.s0.theta+(an.s1.theta-an.s0.theta)*e);orb.target.lerpVectors(an.t0,an.t1,e);cam.position.setFromSpherical(s).add(orb.target);cam.lookAt(orb.target);if(an.k>=1)an=null;}
    else orb.update();
    if(!QUIETO||sucio){sucio=false;cuadro(T);if(QUIETO)sucio=!!an;}}
  function mide(){var w=V.clientWidth,q=V.clientHeight;if(!w||!R)return;R.setSize(w,q,false);cam.aspect=w/q;cam.updateProjectionMatrix();if(!tocado)encuadra(true);sucio=true;}
  prepara().then(function(){return Promise.all([MedonPaciente.crear(),rx?visceras():null]);}).then(function(r){
    P=r[0];labios(P.mat.piel);P.mat.apend.color.copy(P.mat.colon.color);P.mat.apend.emissiveIntensity=0;R=new THREE.WebGLRenderer({canvas:$('.an-c'),antialias:true,alpha:true});R.setPixelRatio(Math.min(W.devicePixelRatio||1,W.matchMedia('(pointer:coarse)').matches?1.6:2));R.setClearColor(0,0);
    E=MedonPaciente.escena(R);E.S.add(P.grupo);cam=new THREE.PerspectiveCamera(30,1,.3,160);orb=new THREE.OrbitControls(cam,$('.an-c'));orb.enablePan=false;orb.enableZoom=false;orb.enableDamping=!QUIETO;orb.dampingFactor=.12;$('.an-c').style.touchAction='pan-y';
    orb.addEventListener('start',function(){an=null;tocado=true;auto=false;panel();});orb.addEventListener('change',function(){sucio=true;});
    if(rx){var G=r[1];for(var k in G)if(k!=='pulmonares')ov[k]=capa(G[k],COL[k]);ov.hp=capa(P.malla.pelvis.geometry,0xe6dabd);ov.hc=capa(P.malla.costillas.geometry,0xe6dabd);ov.hf=capa(P.malla.femur.geometry,0xe6dabd);
      var es=new THREE.Vector3(-1,1,1),gf=P.malla.femur.geometry.clone();gf.applyMatrix4(new THREE.Matrix4().makeScale(-1,1,1));var ix=gf.index.array;for(var i=0;i<ix.length;i+=3){var z=ix[i];ix[i]=ix[i+1];ix[i+1]=z;}gf.computeVertexNormals();ov.hf2=capa(gf,0xe6dabd);[-1,1].forEach(function(q){var a=new THREE.Vector3(q*100,-890,0),b=new THREE.Vector3(q*95,-948,3),c=new THREE.CylinderGeometry(14.5,21,a.distanceTo(b),28);c.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),a.clone().sub(b).normalize())));c.translate((a.x+b.x)/2,-919,1.5);var o=capa(c,0xe6dabd);ov['hx'+q]=o;Object.defineProperty(o,'meta',{get:function(){return ov.hf.meta;},set:function(){}});});Object.defineProperty(ov.hf2,'meta',{get:function(){return ov.hf.meta;},set:function(){}});
      ['pelvis','costillas','discos','femur','psoas','obturador'].forEach(function(k){P.malla[k].visible=k!=='psoas'&&k!=='obturador';});P.ap.desc.visible=true;}
    else{cama=MedonPaciente.camilla();E.S.add(cama);P.decubito(0);}
    arma();pon();new ResizeObserver(mide).observe(V);if('IntersectionObserver'in W)new IntersectionObserver(function(x){vis=x[x.length-1].isIntersecting;},{rootMargin:'80px'}).observe(V);
    mide();encuadra(true);orb.update();cuadro(0);msg('');ult=performance.now();requestAnimationFrame(bucle);h.listo=true;
    h.prueba=function(g,p,T2){auto=false;gr=g;ir(p);an=null;encuadra(true);orb.update();for(var i=0;i<60;i++)if(rx)for(var k in ov){var a=ov[k].material.uniforms.a;a.value+=((ov[k].meta||0)*.94-a.value)*.3;}T=T2;cuadro(T2);};
  }).catch(function(e){if(W.console)console.warn('Anamnesis 3D',e);msg('El modelo 3D no pudo abrirse en este equipo. El texto de cada sistema sigue disponible al lado.');});
}
function busca(){[].slice.call(D.querySelectorAll('.ic3d')).forEach(function(h){if(h.montado||!h.offsetParent)return;h.montado=true;h.innerHTML='';monta(h);});}
W.MedonAnamnesis3D={busca:busca};busca();setInterval(busca,300);
})();
