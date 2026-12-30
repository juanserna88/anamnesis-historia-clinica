/* MedON · Paciente 3D para la exploración del abdomen
   Piel, ojos, cejas, orejas, pelvis, columna, costillas y psoas: BodyParts3D, © 2008 Life Science Integrated Database Center,
   CC BY-SA 2.1 Japón, mallas simplificadas y articuladas. Colon, apéndice, íleon, fémur y obturador interno: modelos propios.
   Manos: "generic-hand" de WebXR Input Profiles, © 2019 Amazon, licencia MIT.
   Coordenadas del cuerpo en milímetros: +x izquierda del paciente, +y cabeza, +z anterior. La escena usa decímetros. */
(function(){
'use strict';
if(window.MedonPaciente)return;
var DIR=((document.currentScript&&document.currentScript.src)||'assets/abdomen-3d/x').replace(/[^\/]*$/,'');
var clamp=function(x,a,b){return x<a?a:x>b?b:x;},ss=function(a,b,x){x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};

/* ---------- lectura de la malla ---------- */
function abre(b){var u=new Uint8Array(b,0,2);if(u[0]!==0x1f)return Promise.resolve(b);
  if(typeof DecompressionStream==='undefined')return Promise.reject(new Error('navegador'));
  return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();}
function lee(buf){
  var dv=new DataView(buf),hl=dv.getUint32(4,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,8,hl))),B=new Uint8Array(buf,8+hl),o=0,P={};
  function planos(n){var S=new Uint8Array(n*4);for(var a=0;a<4;a++){var s=0;for(var b=0;b<n;b++){s=(s+B[o++])&255;S[b*4+a]=s;}}return S;}
  H.p.forEach(function(e){
    var n=e.v,m=n*3,q=e.f*3,i,k,j,pos=new Float32Array(m);
    for(k=0;k<3;k++){var c=0;for(i=0;i<n;i++){j=B[o+k*n+i]|B[o+m+k*n+i]<<8;c=(c+((j>>>1)^-(j&1)))&65535;pos[i*3+k]=c*e.k+e.o[k];}}o+=m*2;
    var si=planos(n),sw=planos(n),mm=planos(n),I=n<65536?new Uint16Array(q):new Uint32Array(q),hw=0;
    for(i=0;i<q;i++){j=B[o+i]|B[o+q+i]<<8|B[o+2*q+i]<<16;I[i]=hw-j;if(!j)hw++;}o+=q*3;
    var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));
    g.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4,true));g.setAttribute('aM',new THREE.BufferAttribute(mm,4,true));g.setIndex(new THREE.BufferAttribute(I,1));g.computeVertexNormals();P[e.n]=g;
  });
  return {art:H.art,p:P};
}

/* ---------- GLSL ---------- */
var RUIDO='float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}'+
'float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}'+
'float fbm(vec3 p){return vn(p)*.55+vn(p*2.1+7.)*.28+vn(p*4.3+3.)*.17;}';
/* hundimiento de la pared: hasta tres manos; uHn = dirección hacia dentro por profundidad en mm */
var DEF='uniform vec4 uHp[3];uniform vec3 uHn[3];uniform float uProf,uInsp;uniform vec2 uRig;'+
'float musc(vec3 p){float w=smoothstep(56.,48.,abs(p.x))*smoothstep(3.,9.,abs(p.x));float s=0.;s+=smoothstep(7.,0.,abs(p.y+392.));s+=smoothstep(7.,0.,abs(p.y+340.));s+=smoothstep(7.,0.,abs(p.y+444.));return w*(1.-.8*min(s,1.))*smoothstep(-570.,-530.,p.y)*smoothstep(-255.,-290.,p.y)*step(0.,p.z);}'+
'void deforma(inout vec3 p,inout vec3 n){vec3 q=p;for(int i=0;i<3;i++){vec3 d=q-uHp[i].xyz;d*=vec3(1.,1.,.55);float e=exp(-dot(d,d)/(2.*uHp[i].w*uHp[i].w));p+=uHn[i]*e*uProf;n-=length(uHn[i])*uProf*e*d/(uHp[i].w*uHp[i].w);}'+
'float ab=smoothstep(-560.,-470.,q.y)*smoothstep(-170.,-300.,q.y)*smoothstep(-10.,70.,q.z)*step(abs(q.x),165.);p.z+=uInsp*ab;'+
'float ur=mix(uRig.x,uRig.y,smoothstep(-6.,6.,q.x));if(ur>.001&&uProf>.9)p+=normalize(n)*musc(q)*3.2*ur;n=normalize(n);}';

function crear(op){
  op=op||{};
  if(!window.THREE)return Promise.reject(new Error('three'));
  var V3=THREE.Vector3,Q4=THREE.Quaternion,M4=THREE.Matrix4;
  var bus=function(u){return fetch(DIR+u).then(function(r){if(!r.ok)throw new Error(u);return r.arrayBuffer();});};
  var glb=function(b){return new Promise(function(ok,no){new THREE.GLTFLoader().parse(b,'',function(g){ok(g.scene);},no);});};
  return Promise.all([bus('paciente.bin.gz?v=1').then(abre).then(lee),bus('mano-d.glb?v=1'),bus('mano-i.glb?v=1')]).then(function(R){
    return Promise.all([R[0],glb(R[1].slice(0)),glb(R[1].slice(0)),glb(R[2].slice(0))]);
  }).then(function(R){
    var D=R[0],G=D.p,cu=new THREE.Group();cu.scale.setScalar(.01);
    var U={uHp:{value:[0,1,2].map(function(){return new THREE.Vector4(0,0,0,30);})},uHn:{value:[0,1,2].map(function(){return new V3();})},uInsp:{value:0},uRig:{value:new THREE.Vector2()},
      uDol:{value:[0,1,2].map(function(){return new THREE.Vector4(0,0,0,40);})},uDi:{value:new V3()},uT:{value:0},uVen:{value:0},uIct:{value:0},uEq:{value:new V3()},uTono:{value:new THREE.Color(0xcb9170)}};
    /* ---------- materiales ---------- */
    function mat(p,prof,cab,color,ruge){
      var m=new THREE.MeshStandardMaterial(Object.assign({roughness:.6,metalness:0,envMapIntensity:.55},p));m.color.convertSRGBToLinear();
      m.onBeforeCompile=function(s){
        ['uHp','uHn','uInsp','uRig','uDol','uDi','uT','uVen','uIct','uEq','uTono'].forEach(function(k){s.uniforms[k]=U[k];});s.uniforms.uProf={value:prof};
        s.vertexShader='attribute vec4 aM;varying vec3 vB;varying vec4 vM;varying vec3 vBn;'+DEF+'\n'+s.vertexShader
          .replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(normal);vec3 tP=vec3(position);vBn=normal;vB=position;vM=aM;deforma(tP,objectNormal);')
          .replace('#include <begin_vertex>','vec3 transformed=tP;');
        s.fragmentShader='varying vec3 vB;varying vec4 vM;varying vec3 vBn;uniform vec4 uDol[3];uniform vec3 uDi,uEq;uniform float uT,uVen,uIct;uniform vec2 uRig;uniform vec3 uTono;'+RUIDO+
          'float musc(vec3 p){float w=smoothstep(56.,48.,abs(p.x))*smoothstep(3.,9.,abs(p.x));float s=smoothstep(7.,0.,abs(p.y+392.))+smoothstep(7.,0.,abs(p.y+340.))+smoothstep(7.,0.,abs(p.y+444.));return w*(1.-.8*min(s,1.))*smoothstep(-570.,-530.,p.y)*smoothstep(-255.,-290.,p.y)*step(0.,p.z);}'+(cab||'')+'\n'+
          s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+(color||''))
          .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+(ruge||''))
          .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n#ifdef GRANO\n{vec3 q=vB*GRANO;float a=vn(q)+.5*vn(q*2.3);vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);vec3 ga1=cross(dy,normal),ga2=cross(normal,dx);float de=dot(dx,ga1);vec3 gr=sign(de)*(dFdx(a)*ga1+dFdy(a)*ga2);normal=normalize(abs(de)*normal+GRANOF*gr);}\n#endif\n');
      };
      m.customProgramCacheKey=function(){return prof+(cab||'')+(color||'')+(ruge||'');};
      return m;
    }
    /* piel: tono, zonas rojizas, cabello, equimosis, ictericia y dolor */
    var PIEL='vec3 c=uTono;float n1=fbm(vB*.035),n2=fbm(vB*.16+9.);c*=.93+.14*n1;c=mix(c,c*vec3(1.06,.86,.82),smoothstep(.45,.75,n2)*.35);'+
    'c=mix(c,c*vec3(1.05,.84,.8),smoothstep(30.,12.,length((vB-vec3(sign(vB.x)*95.,-958.,60.))*vec3(.7,.6,.5)))*.5);'+
    'c=mix(c,vec3(.62,.3,.27),vM.y*.75);c=mix(c,vec3(.5,.27,.22),vM.z*.8);'+
    'float om=length((vB-vec3(0.,-438.,112.))*vec3(1.,.8,.25));c*=mix(.62,1.,smoothstep(2.,11.,om));'+
    'c=mix(c,vec3(.93,.7,.22)*(.8+.3*n1),uIct*.3);'+
    /* equimosis: periumbilical (Cullen), flanco (Grey Turner), bajo el ligamento inguinal (Fox) */
    'vec3 w=vec3(fbm(vB*.045+3.),fbm(vB*.045+17.),fbm(vB*.045+31.))-.5;vec3 e=vB+w*46.;float q1=1.-smoothstep(26.,74.,length((e-vec3(0.,-446.,112.))*vec3(.82,1.05,.3)));'+
    'float q2=step(-160.,vB.x)*(1.-smoothstep(30.,82.,length((e-vec3(-132.,-405.,4.))*vec3(.5,.95,.75))));float q3=(1.-smoothstep(22.,62.,length((e-vec3(-104.,-872.,64.))*vec3(.72,.62,.45))));'+
    'float eq=max(max(q1*uEq.x,q2*uEq.y),q3*uEq.z);float gn=fbm(vB*.11+5.);vec3 ce=mix(vec3(.52,.2,.3),vec3(.2,.11,.24),smoothstep(.35,.95,eq+.35*(gn-.5)));ce=mix(ce,vec3(.62,.52,.2),smoothstep(.4,.05,eq)*.75);c=mix(c,ce,smoothstep(0.,.5,eq)*(.72+.26*gn));'+
    'float cb=smoothstep(.25,.7,vM.x+(vn(vB*.55)-.5)*.45);float hb=vn(vec3(vB.x*.9,vB.y*.28,vB.z*.35))*.6+vn(vB*vec3(2.2,.6,.7))*.4;c=mix(c,vec3(.085,.055,.04)*(.55+1.1*hb),cb);'+
    'c=mix(c,vec3(.6,.13,.1)*(.8+.4*vn(vec3(vB.x*1.6,vB.y*.12,1.))),musc(vB)*mix(uRig.x,uRig.y,smoothstep(-6.,6.,vB.x))*.55);'+
    'float dl=0.;for(int i=0;i<3;i++){float r=length((vB-uDol[i].xyz)*vec3(1.,1.,.6)),I=i==0?uDi.x:i==1?uDi.y:uDi.z;float a=exp(-r*r/(uDol[i].w*uDol[i].w*.5));float on=smoothstep(.09,0.,abs(fract(uT*.8)-r/(uDol[i].w*2.4)))*step(r,uDol[i].w*2.4)*(1.-fract(uT*.8));dl=max(dl,I*(a+on*.55));}'+
    'dl*=step(-20.,vB.z);c=mix(c,vec3(.86,.07,.04),clamp(dl,0.,1.)*.86);diffuseColor.rgb=pow(c,vec3(2.2));'+
    'float vt=uVen*smoothstep(-20.,38.,vB.z)*smoothstep(-690.,-560.,vB.y)*smoothstep(-285.,-335.,vB.y)*smoothstep(150.,124.,abs(vB.x));diffuseColor.a=mix(1.,mix(.13,.62,pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),1.6))+.5*clamp(dl,0.,1.),vt);';
    var RP='roughnessFactor=mix(.56,.72,vn(vB*.2));roughnessFactor=mix(roughnessFactor,.42,vM.y);roughnessFactor=mix(roughnessFactor,.8,vM.x);';
    var MP=mat({skinning:true,transparent:true},1,'\n#define GRANO .75\n#define GRANOF .0009\n',PIEL,RP);
    var TELA='float hl=.5+.5*sin(vB.y*2.6)*sin(vB.x*2.6+vB.z*2.6);diffuseColor.rgb*=.9+.1*hl+.12*(fbm(vB*.05)-.5);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.78,vM.x);float v2=uVen*smoothstep(0.,40.,vB.z)*smoothstep(-690.,-600.,vB.y);diffuseColor.a=mix(1.,.34,v2);';
    var MT=mat({skinning:true,transparent:true,color:0x2f7f78,roughness:.92,side:THREE.DoubleSide},1,'',TELA);
    var OJO='float s=sign(vB.x);vec3 r=normalize(vB-vec3(s*29.5,127.,64.)-vec3(s*0.,0.,2.));vec3 g=normalize(vec3(s*.05,-.02,1.));float a=acos(clamp(dot(r,g),-1.,1.));vec3 es=mix(vec3(.93,.9,.86),vec3(.93,.72,.16),uIct);vec2 pv=vec2(atan(r.y,r.x-g.x)*2.2,a*3.);float vs=smoothstep(.16,.0,abs(vn(vec3(pv.x*3.,pv.y*2.,s))-.5))*smoothstep(.55,1.15,a);es=mix(es,vec3(.75,.25,.18),vs*.38);'+
    'float st=vn(vec3(atan(r.y-g.y,r.x-g.x)*14.,a*4.,2.));vec3 ir=mix(vec3(.2,.1,.045),vec3(.42,.24,.1),st);ir=mix(ir,vec3(.07,.035,.02),smoothstep(.36,.45,a));vec3 c=mix(ir,es,smoothstep(.42,.48,a));c=mix(vec3(.01),c,smoothstep(.13,.16,a));diffuseColor.rgb=pow(c,vec3(2.2));';
    var MO=mat({skinning:true,roughness:.08,envMapIntensity:1.3},1,'',OJO);
    var MC=mat({skinning:true,color:0x20130c,roughness:.9},1);
    var MB=mat({color:0xeadfc4,roughness:.62},.12,'\n#define GRANO .5\n#define GRANOF .0012\n','diffuseColor.rgb*=.86+.24*fbm(vB*.08);');
    var MBs=mat({color:0xe6dabd,roughness:.62,skinning:true},.12,'\n#define GRANO .5\n#define GRANOF .0012\n','diffuseColor.rgb*=.86+.24*fbm(vB*.08);');
    var MD=mat({color:0xa9bcb9,roughness:.5},.1);
    var FIB='float fz=vn(vec3(vB.x*1.3+vB.z*.8,vB.y*.09,vB.z*1.1));diffuseColor.rgb*=.72+.5*fz;';
    var MPs=mat({color:0xa8433a,roughness:.5,skinning:true,emissive:0xff2a10,emissiveIntensity:0},.18,'',FIB);
    var MOb=mat({color:0xa8433a,roughness:.5,skinning:true,emissive:0xff2a10,emissiveIntensity:0},.1,'',FIB);
    var VISC='diffuseColor.rgb*=.86+.24*fbm(vB*.09);float vz=smoothstep(.07,0.,abs(fbm(vB*.075+11.)-.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.02,.018),vz*.3);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.6,.33),vM.x);';
    var MI=mat({color:0xd99a86,roughness:.38,emissive:0xffffff,emissiveIntensity:0},.55,'',VISC),MIl=mat({color:0xdba38f,roughness:.38},.6,'',VISC);
    var MA=mat({color:0xc23a2c,roughness:.3,emissive:0xff2200,emissiveIntensity:.12},.55,'',VISC+'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.7,.56,.22),smoothstep(.6,.72,fbm(vB*.16+4.))*.45);');
    /* ---------- esqueleto plano: cada hueso guarda su matriz en coordenadas del cuerpo ---------- */
    var ORD=['cadR','rodR','cadL','rodL','homL','codL','homR','codR','cue'],HU=[];for(var i=0;i<19;i++){var b=new THREE.Bone();b.matrixAutoUpdate=false;cu.add(b);HU.push(b);}
    var esq=new THREE.Skeleton(HU,HU.map(function(){return new M4();})),ID=new M4();
    var piel={};
    function pon(k,m,sk,sombra){var o=sk?new THREE.SkinnedMesh(G[k],m):new THREE.Mesh(G[k],m);if(sk)o.bind(esq,ID);o.frustumCulled=false;o.castShadow=!!sombra;o.receiveShadow=true;cu.add(o);piel[k]=o;return o;}
    var org=new THREE.Group();cu.add(org);
    pon('piel',MP,1,1).renderOrder=5;pon('prenda',MT,1,1).renderOrder=6;pon('orejas',MP,1,1).renderOrder=5;pon('cejas',MC,1).renderOrder=6;pon('ojos',MO,1).renderOrder=4;
    ['pelvis','costillas'].forEach(function(k){org.add(pon(k,MB));});org.add(pon('discos',MD));org.add(pon('femur',MBs,1));org.add(pon('psoas',MPs,1));org.add(pon('obturador',MOb,1));
    /* ---------- vísceras propias ---------- */
    function tubo(P,rad,seg,lad,hau,mt,taenia){
      var c=new THREE.CatmullRomCurve3(P.map(function(p){return new V3(p[0],p[1],p[2]);}),false,'centripetal'),fr=c.computeFrenetFrames(seg,false),L=c.getLength(),pos=[],am=[],ix=[],i,j;
      for(i=0;i<=seg;i++){var t=i/seg,p=c.getPointAt(t),N=fr.normals[i],Bn=fr.binormals[i],r=rad(t),fin=Math.sqrt(clamp(Math.min(t,1-t)*L/r,0.0004,1)*(2-clamp(Math.min(t,1-t)*L/r,0,1)));
        for(j=0;j<=lad;j++){var a=j/lad*6.28318,h=1,tz=0;if(hau){tz=Math.pow(Math.max(0,Math.cos(a*3)),14);var f=t*L/hau;h=1-.17*Math.pow(Math.abs(Math.cos(f*3.14159)),7)*(1-tz)-.1*tz+.05*Math.cos(a*3+3.14159);}
          var q=r*h*fin,cx=Math.cos(a)*q,cy=Math.sin(a)*q;pos.push(p.x+N.x*cx+Bn.x*cy,p.y+N.y*cx+Bn.y*cy,p.z+N.z*cx+Bn.z*cy);am.push(taenia?tz*.8:0,0,0,0);
          if(i<seg&&j<lad){var k=i*(lad+1)+j;ix.push(k,k+1,k+lad+1,k+1,k+lad+2,k+lad+1);}}}
      var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('aM',new THREE.Float32BufferAttribute(am,4));g.setIndex(ix);g.computeVertexNormals();
      var nn=g.attributes.normal;for(i=0;i<=seg;i++){var A=i*(lad+1),Z=A+lad,x=nn.getX(A)+nn.getX(Z),y=nn.getY(A)+nn.getY(Z),z=nn.getZ(A)+nn.getZ(Z),l=Math.hypot(x,y,z)||1;nn.setXYZ(A,x/l,y/l,z/l);nn.setXYZ(Z,x/l,y/l,z/l);}
      var m=new THREE.Mesh(g,mt);m.curva=c;m.frustumCulled=false;m.receiveShadow=true;return m;}
    var CO=[[-80,-512,47],[-85,-486,46],[-96,-440,36],[-101,-392,24],[-92,-346,24],[-58,-346,56],[-20,-372,74],[22,-374,76],[62,-342,56],[92,-306,14],[104,-348,-4],[106,-410,0],[104,-462,14],[92,-500,36],[62,-522,48],[30,-512,46],[6,-536,34],[4,-572,4],[2,-606,-30],[0,-650,-46]];
    var colon=tubo(CO,function(t){return t<.09?31-20*t:t<.5?28-4*(t-.09)/.41:24-5*Math.min(1,(t-.5)/.25);},420,30,27,MI,true);org.add(colon);
    var IL=[[-58,-482,46],[-34,-492,50],[-12,-478,56],[10,-492,60],[34,-476,60],[52,-452,58],[30,-440,66],[2,-452,72],[-28,-444,70],[-52,-424,62],[-34,-404,70],[0,-414,78],[34,-410,74],[60,-404,56]];
    var ileon=tubo(IL,function(){return 11.5;},260,16,0,MIl);org.add(ileon);
    var AP={desc:[[-66,-500,40],[-58,-512,34],[-52,-528,34],[-46,-546,36],[-44,-564,34]],retro:[[-70,-498,30],[-74,-492,12],[-80,-474,5],[-84,-450,2],[-86,-428,1]],pelv:[[-66,-502,38],[-54,-522,28],[-46,-546,18],[-42,-572,14],[-38,-594,12]]},ap={};
    Object.keys(AP).forEach(function(k){ap[k]=tubo(AP[k],function(t){return 4.4+2.4*ss(.1,.9,t);},60,16,0,MA);ap[k].visible=k==='desc';org.add(ap[k]);});
    /* burbujas de gas para el signo de Rovsing */
    var gas=[];for(i=0;i<9;i++){var gm=new THREE.Mesh(new THREE.SphereGeometry(6.5,14,10),new THREE.MeshBasicMaterial({color:0x2aa7d8,transparent:true,opacity:.9,depthTest:false}));gm.renderOrder=9;gm.visible=false;org.add(gm);gas.push(gm);}

    /* ---------- manos del examinador ---------- */
    var ML,MAn=new THREE.MeshStandardMaterial({color:new THREE.Color(0xc08763).convertSRGBToLinear(),roughness:.55,envMapIntensity:.55}),MMg=new THREE.MeshStandardMaterial({color:new THREE.Color(0xeef2f3).convertSRGBToLinear(),roughness:.9,envMapIntensity:.6});
    ML=new THREE.MeshStandardMaterial({color:new THREE.Color(0xc08763).convertSRGBToLinear(),roughness:.55,skinning:true,side:THREE.DoubleSide,envMapIntensity:.55});
    var DED=['index-finger','middle-finger','ring-finger','pinky-finger'];
    var GES={plana:{f:[[.16,.14,.08],[.14,.14,.08],[.16,.16,.08],[.2,.18,.1]],p:[.12,.12,.1],mu:.34},
      punta:{f:[[.1,.16,.1],[1.05,1.35,.6],[1.25,1.45,.7],[1.35,1.45,.7]],p:[.5,.5,.5],mu:0},
      percute:{f:[[.45,.42,.22],[.4,.42,.22],[.95,1.1,.5],[1.1,1.2,.5]],p:[.35,.3,.3],mu:0},
      puno:{f:[[1.45,1.65,.95],[1.5,1.7,.95],[1.55,1.7,.95],[1.6,1.65,.9]],p:[.55,.55,.75],mu:0},
      toma:{f:[[.5,.62,.4],[.5,.66,.42],[.52,.68,.44],[.56,.7,.44]],p:[.1,.25,.35],mu:.22}};
    function mano(raiz,gesto){
      var h=new THREE.Group(),inn=new THREE.Group(),w=new THREE.Group(),B={};h.add(inn);inn.add(w);w.add(raiz);raiz.traverse(function(o){if(o.isBone)B[o.name]=o;if(o.isSkinnedMesh){o.material=ML;o.frustumCulled=false;o.castShadow=true;}});
      var P=GES[gesto];
      function flex(ns,an){for(var k=an.length-1;k>=0;k--){var pv=B[ns[k]],ax=new V3(1,0,0).applyQuaternion(pv.quaternion).normalize(),r=new Q4().setFromAxisAngle(ax,-an[k]),pk=pv.position.clone();for(var j=k;j<ns.length;j++){var o=B[ns[j]];if(j>k)o.position.sub(pk).applyQuaternion(r).add(pk);o.quaternion.premultiply(r);}}}
      var mu=B.wrist,me=B['middle-finger-phalanx-proximal'],yv=me.position.clone().sub(mu.position).normalize(),zv=new V3(0,-1,0).applyQuaternion(mu.quaternion);zv.sub(yv.clone().multiplyScalar(zv.dot(yv))).normalize();
      var xv=new V3().crossVectors(yv,zv);w.quaternion.setFromRotationMatrix(new M4().makeBasis(xv,yv,zv).transpose());w.position.copy(mu.position).applyQuaternion(w.quaternion).multiplyScalar(-1);
      DED.forEach(function(f,i){flex([f+'-phalanx-proximal',f+'-phalanx-intermediate',f+'-phalanx-distal',f+'-tip'],P.f[i]);});flex(['thumb-metacarpal','thumb-phalanx-proximal','thumb-phalanx-distal','thumb-tip'],P.p);
      var br=new THREE.Group();br.rotation.x=P.mu;inn.add(br);
      var fa=new THREE.Mesh(new THREE.CylinderGeometry(.025,.034,.2,28),MAn);fa.scale.z=.8;fa.position.y=-.088;br.add(fa);
      var pts=[[.033,0],[.0375,-.003],[.039,-.01],[.0372,-.017],[.041,-.08],[.046,-.17],[.05,-.36],[.047,-.372],[0,-.374]].map(function(p){return new THREE.Vector2(p[0],p[1]);});
      var mg=new THREE.Mesh(new THREE.LatheGeometry(pts,36),MMg.clone());mg.material.side=THREE.DoubleSide;mg.position.y=-.052;mg.scale.x=.94;mg.scale.z=.9;br.add(mg);[fa,mg].forEach(function(o){o.castShadow=true;});
      if(gesto==='punta'||gesto==='puno')inn.rotation.x=Math.PI/2;if(gesto==='percute')inn.rotation.x=.62;
      h.updateMatrixWorld(true);var wp=function(n){return B[n].getWorldPosition(new V3());},c=new V3();
      if(gesto==='plana'){DED.slice(0,3).forEach(function(f){c.add(wp(f+'-phalanx-intermediate'));});c.multiplyScalar(1/3);c.z+=.009;}
      else if(gesto==='toma'){DED.forEach(function(f){c.add(wp(f+'-phalanx-proximal'));});c.multiplyScalar(1/4);c.z+=.016;}
      else if(gesto==='puno'){DED.forEach(function(f){c.add(wp(f+'-phalanx-intermediate'));});c.multiplyScalar(1/4);c.z+=.013;}
      else if(gesto==='percute'){c.add(wp('index-finger-tip')).add(wp('middle-finger-tip')).multiplyScalar(.5);c.z+=.004;}
      else{c=wp('index-finger-tip');c.z+=.004;}
      inn.position.sub(c);h.scale.setScalar(op.escMano||1080);h.visible=false;return h;}
    var clon=function(s){return s;};
    var man={},porHacer=[];
    function nueva(n,lado,g){porHacer.push(bus(lado==='d'?'mano-d.glb?v=1':'mano-i.glb?v=1').then(glb).then(function(s){man[n]=mano(s,g);cu.add(man[n]);}));}
    nueva('plana','d','plana');nueva('punta','d','punta');nueva('percute','d','percute');nueva('puno','d','puno');nueva('tomaD','d','toma');nueva('tomaI','i','toma');nueva('planaI','i','plana');
    var mz=new M4(),vx=new V3(),vy=new V3(),vz=new V3();
    /* coloca una mano: punto, dirección de contacto (hacia el cuerpo), dirección de los dedos o del dorso, distancia */
    function coloca(n,p,dir,arr,dist,bone){var h=man[n];h.visible=true;vz.set(dir[0],dir[1],dir[2]).normalize();vy.set(arr[0],arr[1],arr[2]);vy.addScaledVector(vz,-vy.dot(vz)).normalize();vx.crossVectors(vy,vz);
      h.quaternion.setFromRotationMatrix(mz.makeBasis(vx,vy,vz));h.position.set(p[0]-vz.x*dist,p[1]-vz.y*dist,p[2]-vz.z*dist);
      if(bone){h.position.applyMatrix4(HU[bone].matrix);h.quaternion.premultiply(new Q4().setFromRotationMatrix(HU[bone].matrix));}return h;}
    function ocultaManos(){for(var k in man)man[k].visible=false;}

    /* ---------- postura ---------- */
    var EJ={x:new V3(1,0,0),y:new V3(0,1,0),z:new V3(0,0,1)},qa=new Q4(),qb=new Q4(),IQ=new Q4();
    function rot(l){var q=new Q4();(l||[]).forEach(function(r){q.multiply(qa.setFromAxisAngle(EJ[r[0]],r[1]*Math.PI/180));});return q;}
    function girar(p,q){return new M4().makeTranslation(p[0],p[1],p[2]).multiply(new M4().makeRotationFromQuaternion(q)).multiply(new M4().makeTranslation(-p[0],-p[1],-p[2]));}
    /* ps: {cadR:[flexión,rotación interna,abducción],rodR:flexión,...,homL:[[eje,grados]...],codL:[...],cue:[...]} */
    function postura(ps){ps=ps||{};
      function cadena(i,j1,q1,j2,q2){var a=girar(D.art[j1],q1),am=girar(D.art[j1],IQ.clone().slerp(q1,.5));HU[i].matrix.copy(am);HU[i+1].matrix.copy(a);HU[i+2].matrix.copy(a).multiply(girar(D.art[j2],IQ.clone().slerp(q2,.5)));HU[i+3].matrix.copy(a).multiply(girar(D.art[j2],q2));}
      var cd=function(v,s){v=v||[0,0,0];return rot([['x',-v[0]],['z',s*(v[2]||0)],['y',-s*(v[1]||0)]]);};
      HU[0].matrix.identity();cadena(1,'cadR',cd(ps.cadR,-1),'rodR',rot([['x',ps.rodR||0]]));cadena(5,'cadL',cd(ps.cadL,1),'rodL',rot([['x',ps.rodL||0]]));
      cadena(9,'homL',rot(ps.homL),'codL',rot(ps.codL));cadena(13,'homR',rot(ps.homR),'codR',rot(ps.codR));
      var c=rot(ps.cue);HU[17].matrix.copy(girar(D.art.cue,IQ.clone().slerp(c,.5)));HU[18].matrix.copy(girar(D.art.cue,c));
      for(var i=0;i<19;i++)HU[i].matrixWorldNeedsUpdate=true;}
    postura({});
    /* decúbito: 0 supino, 90 lateral izquierdo */
    function decubito(a,alto){cu.quaternion.setFromAxisAngle(EJ.x,-Math.PI/2).multiply(qb.setFromAxisAngle(EJ.y,a*Math.PI/180));cu.position.set(0,alto==null?1.2:alto,0);}
    /* punto de la piel anterior en (x,y) */
    var gp=G.piel.attributes.position.array,gi=G.piel.index.array,memo={};
    function sup(x,y,atras){var k=x+'|'+y+'|'+(atras?1:0);if(memo[k])return memo[k];var mz=atras?1e9:-1e9,N=null;for(var i=0;i<gi.length;i+=3){var a=gi[i]*3,b=gi[i+1]*3,c=gi[i+2]*3,ax=gp[a]-x,ay=gp[a+1]-y,bx=gp[b]-x,by=gp[b+1]-y,cx=gp[c]-x,cy=gp[c+1]-y,u=bx*cy-by*cx,v=cx*ay-cy*ax,w=ax*by-ay*bx;if(!((u>=0&&v>=0&&w>=0)||(u<=0&&v<=0&&w<=0)))continue;var s=u+v+w;if(!s)continue;var z=(u*gp[a+2]+v*gp[b+2]+w*gp[c+2])/s;if(atras?z<mz:z>mz){mz=z;N=[a,b,c];}}
      if(!N)return memo[k]={p:[x,y,0],n:[0,0,1]};var nn=G.piel.attributes.normal.array,q=[0,0,0];N.forEach(function(i){for(var j=0;j<3;j++)q[j]+=nn[i+j];});var l=Math.hypot(q[0],q[1],q[2]);return memo[k]={p:[x,y,mz],n:[q[0]/l,q[1]/l,q[2]/l]};}
    /* presión i en un punto con profundidad en mm y radio */
    function presion(i,p,n,prof,r){U.uHp.value[i].set(p[0],p[1],p[2],r||30);U.uHn.value[i].set(-n[0]*prof,-n[1]*prof,-n[2]*prof);}
    function dolor(i,p,I,r){U.uDol.value[i].set(p[0],p[1],p[2],r||34);U.uDi.value.setComponent(i,I);}
    function limpia(){for(var i=0;i<3;i++){U.uHn.value[i].set(0,0,0);}U.uDi.value.set(0,0,0);U.uInsp.value=0;U.uRig.value.set(0,0);U.uEq.value.set(0,0,0);MPs.emissiveIntensity=0;MOb.emissiveIntensity=0;gas.forEach(function(g){g.visible=false;});ocultaManos();}
    function aMundo(p,b){var v=new V3(p[0],p[1],p[2]);if(b)v.applyMatrix4(HU[b].matrix);return cu.localToWorld(v);}
    return Promise.all(porHacer).then(function(){return {grupo:cu,U:U,organos:org,ap:ap,man:man,gas:gas,colon:colon,ileon:ileon,mat:{piel:MP,prenda:MT,psoas:MPs,obt:MOb,colon:MI,apend:MA},malla:piel,huesos:HU,art:D.art,
      postura:postura,decubito:decubito,sup:sup,presion:presion,dolor:dolor,limpia:limpia,coloca:coloca,aMundo:aMundo,tubo:tubo};});
  });
}
/* entorno, luces y camilla comunes */
function escena(R,op){op=op||{};
  R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=op.exp||.8;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
  var S=new THREE.Scene();
  var e=new THREE.Scene(),bola=function(c,x,y,z,s){var m=new THREE.Mesh(new THREE.SphereGeometry(s,16,12),new THREE.MeshBasicMaterial({color:c}));m.position.set(x,y,z);e.add(m);};
  e.background=new THREE.Color(0x737a78);bola(0xffffff,6,14,8,6);bola(0xf2f6ff,-14,5,4,4);bola(0xffffff,2,6,-15,3);var p=new THREE.PMREMGenerator(R);S.environment=p.fromScene(e,.03).texture;
  var k=new THREE.DirectionalLight(0xfff3e6,1.9);k.position.set(5,14,7);k.castShadow=true;k.shadow.mapSize.set(op.sombra||1024,op.sombra||1024);var c=k.shadow.camera;c.left=-10;c.right=10;c.top=12;c.bottom=-12;c.near=1;c.far=40;k.shadow.bias=-.0006;k.shadow.normalBias=.05;k.shadow.radius=4;S.add(k);S.add(k.target);
  var r=new THREE.DirectionalLight(0xbfe6ff,.55);r.position.set(-8,6,-6);S.add(r);S.add(new THREE.HemisphereLight(0xffffff,0x6b5a50,.42));
  return {S:S,luz:k,relleno:r};}
function camilla(){
  var g=new THREE.Group();function caja(w,h,d,r,c,x,y,z,ru){var s=new THREE.Shape(),a=w/2-r,b=d/2-r;s.moveTo(-a-r,-b);s.lineTo(-a-r,b);s.quadraticCurveTo(-a-r,b+r,-a,b+r);s.lineTo(a,b+r);s.quadraticCurveTo(a+r,b+r,a+r,b);s.lineTo(a+r,-b);s.quadraticCurveTo(a+r,-b-r,a,-b-r);s.lineTo(-a,-b-r);s.quadraticCurveTo(-a-r,-b-r,-a-r,-b);
    var be=Math.min(.18,h*.35),q=new THREE.ExtrudeGeometry(s,{depth:h-2*be,bevelThickness:be,bevelSize:be*.8,bevelSegments:5,curveSegments:10});q.rotateX(-Math.PI/2);q.translate(0,be,0);var m=new THREE.Mesh(q,new THREE.MeshStandardMaterial({color:new THREE.Color(c).convertSRGBToLinear(),roughness:ru||.9,envMapIntensity:.6}));m.position.set(x,y,z);m.receiveShadow=true;m.castShadow=true;g.add(m);return m;}
  caja(7.2,1,20.4,.5,0xa9c9bf,0,-1.02,5.9);caja(6.6,.35,19.6,.4,0x4d6b63,0,-1.4,5.9,.6);
  var al=new THREE.Mesh(new THREE.SphereGeometry(1,40,28),new THREE.MeshStandardMaterial({color:new THREE.Color(0xe6efec).convertSRGBToLinear(),roughness:.95,envMapIntensity:.6}));al.geometry.attributes.position.array.forEach(function(v,i,a){if(i%3===0||i%3===2)a[i]=Math.sign(v)*Math.pow(Math.abs(v),.55);});al.geometry.computeVertexNormals();al.scale.set(2.5,.42,1.5);al.position.set(0,.2,-1.55);al.receiveShadow=true;al.castShadow=true;g.add(al);g.almohada=al;return g;}
window.MedonPaciente={crear:crear,escena:escena,camilla:camilla,ss:ss,clamp:clamp};
})();
