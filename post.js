// The last step of every frame: joins the pictures of two scenes with one of fourteen transitions, then adds glow, speed lines, vignette and grain.
import {T} from './kit.js'
export const KINDS=['','clouds','wall','zip','door','landing','spiral','shatter','wave','hammer','dots','focus','whip']
const shader=`
uniform float tier,fade;uniform sampler2D tA,tB,dA,dB;uniform vec4 lA,lB;uniform vec2 pA,pB;uniform float k,time,aspect,jump,rush,glow,grain,shade;uniform int kind;uniform vec3 lines;varying vec2 vUv;
const float PI=3.14159;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=0.,w=.5;for(int i=0;i<5;i++){a+=w*noise(p);p=p*2.03+7.1;w*=.5;}return a;}
float ease(float x){x=clamp(x,0.,1.);return x*x*(3.-2.*x);}
vec3 bright(vec3 c){return min(c,vec3(12.));}
vec3 halo(vec3 c){
 float peak=max(c.r,max(c.g,c.b));
 return bright(c)*smoothstep(.48,1.55,peak);
}
vec3 exposed(sampler2D source,vec2 u){
 u=clamp(u,.001,.999);
 if(tier>1.5){
  vec3 c=bright(texture2D(source,u).rgb);
  return c+.12*halo(c);
 }
 if(tier>.5)return bright(texture2D(source,u).rgb)+.32*halo(textureLod(source,u,3.).rgb);
 vec3 bloom=.31*halo(textureLod(source,u,2.).rgb)+.19*halo(textureLod(source,u,3.8).rgb)+.13*halo(textureLod(source,u,5.6).rgb);
 return bright(texture2D(source,u).rgb)+glow*bloom;
}
float deep(sampler2D d,vec2 u,vec4 l){return l.x*l.y/(l.y-texture2D(d,u).r*(l.y-l.x));}
// l: near, far, distance to him, blur. p: focal length, shade. Creases and contacts get darker, and what is far behind him leaves the focus.
vec3 lens(sampler2D tex,sampler2D dep,vec4 l,vec2 p,vec2 u,float on){
 vec3 c=exposed(tex,u);if(tier>1.5||on<=0.||p.x<=0.)return c;
 float raw=texture2D(dep,u).r;if(raw>=1.&&l.w<=0.)return c;
 float z=l.x*l.y/(l.y-raw*(l.y-l.x)),count=tier<.5?14.:8.;
 float blur=l.w*on*smoothstep(l.z*1.35,l.z*2.6+3.,z);
 if(blur>.02){
  vec3 s=c;float w=1.,r=.0075*blur;
  for(float i=0.;i<count;i++){float a=i*2.39996,q=sqrt((i+.6)/count);vec2 v=u+vec2(cos(a)/aspect,sin(a))*r*q;float g=smoothstep(l.z*1.2,l.z*1.5,deep(dep,v,l))+.0001;s+=g*bright(textureLod(tex,v,tier<.5?1.:1.6).rgb);w+=g;}
  c=mix(c,s/w,min(1.,blur*3.));
 }
 float shade=p.y*on*smoothstep(1.1,2.6,z)*(1.-smoothstep(35.,70.,z));
 if(shade>.01&&raw<1.){
  // Depth is linear on the screen for a flat surface: whatever stands in front of that plane hides light.
  vec2 e=vec2(1.6/(1080.*aspect),1.6/1080.);
  float x0=raw-texture2D(dep,u-vec2(e.x,0)).r,x1=texture2D(dep,u+vec2(e.x,0)).r-raw,y0=raw-texture2D(dep,u-vec2(0,e.y)).r,y1=texture2D(dep,u+vec2(0,e.y)).r-raw;
  vec2 grad=vec2(abs(x0)<abs(x1)?x0:x1,abs(y0)<abs(y1)?y0:y1)/e;
  float R=.42,size=min(.12,R*p.x*.5/z),dark=0.;
  for(float i=0.;i<count;i++){float a=i*2.39996,q=(i+.7)/count;vec2 o=vec2(cos(a)/aspect,sin(a))*size*q;
   float flat_=raw+dot(grad,o),zf=l.x*l.y/(l.y-min(flat_,.999999)*(l.y-l.x)),d=zf-deep(dep,u+o,l);
   dark+=smoothstep(.075+z*.003,R*.8,d)*(1.-smoothstep(R*1.2,R*3.,d));}
  c*=1.-shade*min(1.,dark/count*1.5);
 }
 return c;
}
vec3 A(vec2 u){return lens(tA,dA,lA,pA,u,1.-smoothstep(0.,.12,k));}
vec3 B(vec2 u){return lens(tB,dB,lB,pB,u,smoothstep(.88,1.,k));}
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
vec3 join(vec2 u){
 vec2 c=(u-.5)*vec2(aspect,1.);float e=ease(k),mid=sin(PI*k);
 if(kind==1){ // falling through clouds
  // Both pictures hold him at the same place, so only the world behind him changes.
  float n=fbm(c*1.9+vec2(3.,-k*8.)),m=fbm(c*4.6+vec2(9.,-k*15.)+n),lit=fbm(c*1.9+vec2(3.1,-k*8.+.16)),cover=smoothstep(.04,.42,mid*1.5-n*.8-m*.35);
  cover*=1.-.86*smoothstep(.52,.16,length(c*vec2(1.05,.8)+.14*(n-.5)));
  vec3 s=mix(A(u),B(u),smoothstep(.36,.62,k));
  vec3 cloud=mix(vec3(.07,.045,.20),vec3(.46,.36,.88),smoothstep(.15,.85,n*.75+m*.35));
  cloud+=vec3(1.25,.42,.55)*smoothstep(0.,.16,n-lit)*(1.-k)+vec3(.35,.55,1.25)*smoothstep(0.,.16,n-lit)*k;
  return mix(s,cloud,cover);
 }
 if(kind==2){ // the wall slides away and takes the office with it
  float x=1.12-e*1.24,w=.07/aspect*1.6,d=u.x-x;
  if(d<0.){return A(vec2(u.x+e*.35,u.y))*(1.-.35*e);}
  if(d<w){float q=d/w;vec3 s=mix(vec3(.05,.07,.13),vec3(.16,.22,.36),smoothstep(0.,.25,q)*smoothstep(1.,.7,q));s+=vec3(.2,.75,1.6)*smoothstep(.06,0.,abs(q-.5))*(.6+.4*step(.5,fract(u.y*24.)));return s;}
  return B(vec2(u.x+(1.-e)*.06,u.y))*(1.-.75*exp(-(d-w)*14.));
 }
 if(kind==3){ // a zip opens, he has packed
  float y=1.08-e*1.5,o=max(0.,u.y-y),open=.62*pow(o,.8)*(1.+e)*step(.0,o)+max(0.,e-.7)*2.4*o,d=abs(c.x+.02*sin(u.y*9.))-open;
  if(o>0.&&d<0.)return B(u)*(1.-.6*exp(d*22.));
  float teeth=step(.42,fract(u.y*46.+step(0.,c.x)*.5));
  if(d<.02)return mix(vec3(.10,.07,.05),vec3(1.0,.78,.42),teeth);
  if(length((c-vec2(0.,y-.5+.012))*vec2(1.,.62))<.026)return vec3(1.,.8,.45);
  if(d<.055)return vec3(.055,.06,.09)*(1.+.5*step(.5,fract(u.y*150.)));
  return A(u)*(1.-.35*mid*exp(-(d-.055)*5.));
 }
 if(kind==4){ // the cabin door closes, then its window takes us in
  float s=1.-ease(k*2.1),z=ease(k*1.9-.9);vec2 p=c-vec2(-s*(aspect+.5),.03*(1.-z));p/=mix(1.,9.,z*z);
  float win=box(p,vec2(.135,.19),.125);
  if(win<0.)return mix(B(u)*1.0,vec3(0.),.45*smoothstep(-.03,0.,win)*(1.-z));
  float d=box(p,vec2(.62,.8),.22);
  if(d>0.)return A(u)*(1.-.7*exp(-d*7.)*step(0.,k-.05));
  vec3 w=mix(vec3(.42,.40,.42),vec3(.78,.74,.72),u.y);w*=.75+.25*smoothstep(0.,.05,abs(win-.05));w*=1.-.6*smoothstep(-.025,0.,d);
  w=mix(w,vec3(.16,.16,.2),smoothstep(.008,.0,abs(box(p-vec2(0.,-.44),vec2(.16,.035),.03))));return w*mix(1.,.25,z);
 }
 if(kind==5){ // landing: down through the picture
  vec3 s=vec3(0.);for(int i=0;i<14;i++){float y=u.y-e+(float(i)/13.-.5)*.32*mid;s+=y>0.?A(vec2(u.x,y)):B(vec2(u.x,y+1.));}
  return s/14.+vec3(.5,.75,1.)*mid*.25*pow(noise(vec2(u.x*60.,u.y*2.+k*20.)),6.)*4.;
 }
 if(kind==6){ // one turn of light
  float a=fract(atan(c.x,c.y)/(2.*PI)+.5+length(c)*.22-k*.0),d=e*1.35-a-.0;vec3 s=d>.12?B(u):d>0.?mix(A(u),B(u),d/.12):A(u);
  return s+(vec3(1.7,.22,.35)*exp(-abs(d-.02)*38.)+vec3(.7,.25,1.8)*exp(-abs(d-.09)*16.))*smoothstep(0.,.06,k)*smoothstep(1.,.9,k)*1.4;
 }
 if(kind==7){ // the rings break into tiles
  vec2 n=vec2(floor(9.*aspect),9.),i=floor(u*n),f=fract(u*n)-.5;float h=hash(i+3.),t=ease((k*1.9-h*.55-length((i+.5)/n-.5)*.5)*1.6);
  if(t<=0.)return A(u);if(t>=1.)return B(u);
  float z=1.-t,x=f.x/max(.02,z*abs(cos(t*4.7)));vec2 p=vec2(x,f.y/max(.05,z));
  if(max(abs(p.x),abs(p.y))<.47)return A((i+.5+p)/n)*(1.+1.2*t)+vec3(.35,.1,.7)*t;return B(u)*(.35+.65*t);
 }
 if(kind==8){ // his voice opens the picture
  float n=floor(u.x*30.*aspect),w=abs(fract(u.x*30.*aspect)-.5),amp=.35+.65*noise(vec2(n*.45,k*5.)),h=e*1.25*amp*(1.+e*1.2)*.5,d=abs(u.y-.5)-h;
  if(d<0.&&(w<.36||k>.8||h>.5))return B(u)+vec3(.1,1.,.9)*exp(d*60.)*.8*(1.-e);
  return A(u)*(1.-.5*e)+vec3(.1,.9,.8)*exp(-max(d,0.)*26.)*.35*mid;
 }
 if(kind==9){ // one hit of the hammer
  float f=exp(-abs(k-.5)*13.),z=k<.5?pow(k*2.,4.)*.35:pow(2.-k*2.,3.)*.22;vec3 s=vec3(0.);vec2 q=u-.5+vec2(sin(k*150.),cos(k*190.))*.012*f;
  for(int i=0;i<12;i++){vec2 p=q*(1.-z*float(i)/11.)+.5;s+=k<.5?A(p):B(p);}
  return s/12.+vec3(2.2,1.6,.9)*f*(1.2-length(c));
 }
 if(kind==10){ // a sea of points
  vec2 g=c*22.;g=mat2(.866,.5,-.5,.866)*g;vec2 i=floor(g),f=fract(g)-.5;float t=ease(k*1.7-length(i/22.)*.55-hash(i)*.12);
  float d=length(f)-t*.78;return mix(B(u),A(u),smoothstep(-.04,.04,d))+vec3(.25,.55,1.)*smoothstep(.1,0.,abs(d))*step(.01,t)*(1.-t)*1.2;
 }
 if(kind==11){ // the finder locks on, then opens
  float s=k<.42?mix(1.1,.17,ease(k/.42)):mix(.17,1.2,pow(ease((k-.5)/.5),1.5));vec2 h=vec2(s*(.8+.2*aspect),s)*vec2(.62,.72)*(1.+max(0.,s-.6)*aspect*.6);
  float d=max(abs(c.x)-h.x,abs(c.y)-h.y);vec2 q=abs(c)-h;float corner=step(abs(d),.006)*step(-.11*(.4+s),max(min(q.x,q.y),-1.));corner*=step(-.09,min(q.x,q.y));
  vec3 a=A(u)*(k<.42?1.:.35);if(d<0.&&k>.42)a=mix(a,B((u-.5)*mix(1.5,1.,ease((k-.42)*1.8))+.5),ease((k-.42)*12.));
  return a+vec3(.3,2.2,1.)*corner*smoothstep(0.,.08,k)*smoothstep(1.,.9,k);
 }
 if(kind==12){ // whip pan
  vec3 s=vec3(0.);for(int i=0;i<18;i++){float x=u.x+e+(float(i)/17.-.5)*.55*mid;s+=x<1.?A(vec2(x,u.y)):B(vec2(x-1.,u.y));}return s/18.;
 }
 return A(u);
}
void main(){
 vec2 u=vUv,c=(u-.5)*vec2(aspect,1.);float r=length(c);
 if(jump>.001){vec3 s=vec3(0.);for(int i=0;i<8;i++)s+=join((u-.5)*(1.-jump*.3*float(i)/7.)+.5);gl_FragColor=vec4(s/8.*(1.-.96*jump),1.);}
 else gl_FragColor=vec4(join(u),1.);
 if(rush>.01){float a=atan(c.y,c.x),n=noise(vec2(a*26.,time*14.)),m=noise(vec2(a*71.+4.,time*19.));gl_FragColor.rgb+=lines*rush*smoothstep(.68,.98,n*.7+m*.45)*smoothstep(.32,.95,r);}
 gl_FragColor.rgb*=1.-fade;gl_FragColor.rgb*=1.-shade*smoothstep(.35,1.15,r);
 #include <tonemapping_fragment>
 // Cool toe and amber highlights, preserving neutral whites.
 vec3 rgb=gl_FragColor.rgb;
 float luma=dot(rgb,vec3(.2126,.7152,.0722));
 rgb=mix(vec3(luma),rgb,1.12);
 rgb=mix(rgb,rgb*rgb*(3.-2.*rgb),.24);
 rgb+=vec3(.003,.006,.014)*(1.-smoothstep(.0,.32,luma));
 rgb+=vec3(.037,.009,-.026)*smoothstep(.2,.8,luma)*(1.-luma);
 gl_FragColor.rgb=clamp(rgb,0.,1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(hash(vUv*917.+fract(time)*31.)-.5)*grain;
}`
export function createPost(renderer,mobile){
 const q=renderer.capabilities,make=()=>new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4,depthTexture:mobile?null:new T.DepthTexture(4,4,T.UnsignedIntType),generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const a=make(),b=make(),u={tier:{value:0},fade:{value:0},tA:{value:a.texture},tB:{value:b.texture},dA:{value:a.depthTexture},dB:{value:b.depthTexture},lA:{value:new T.Vector4()},lB:{value:new T.Vector4()},pA:{value:new T.Vector2()},pB:{value:new T.Vector2()},k:{value:0},kind:{value:0},time:{value:0},aspect:{value:1},jump:{value:0},rush:{value:0},glow:{value:.8},grain:{value:.035},shade:{value:.42},lines:{value:new T.Color(1,1,1)}}
 const view=new T.OrthographicCamera(-1,1,1,-1,0,1),scene=new T.Scene();scene.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:shader})))
 return {a,b,u,size(w,h,samples,tier){u.tier.value=tier;for(const t of [a,b]){
 if(t.samples!==samples)t.dispose()
 t.samples=samples;t.texture.generateMipmaps=tier<2;t.texture.minFilter=tier<2?T.LinearMipmapLinearFilter:T.LinearFilter
 if(t===b&&tier===2)t.setSize(1,1);else t.setSize(w,h)
 }u.aspect.value=w/h;for(const t of [a,b])renderer.initRenderTarget(t)},draw(){renderer.setRenderTarget(null);renderer.render(scene,view)},compile(){renderer.setRenderTarget(null);return renderer.compileAsync(scene,view)}}
}
