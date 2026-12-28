// הציור: גובה הקול קובע צבע ומקום, עוצמה קובעת כמה צבע, שתיקה משאירה רווח.
// uT = איזה רגע בסיפור נמצא בכל עמודה. uK = הצבע של אותו רגע ותנועת הראש למעלה ולמטה. uQ = צבע הקול לפסים הדקים, ומצמוץ (קו אור).
const Paint = (() => {
  let W = 1920, H = 1080; const cv = document.getElementById('c'), gl = cv.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true });
  const FS = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform sampler2D uA,uB,uT,uK,uQ;uniform float N,rate,t,seed,live,show,glow;uniform vec2 dim;out vec4 o;
// רעש במספרים שלמים, כדי שגם כרטיסי מסך של טלפונים יחשבו אותו ערך משני צדי כל משבצת, בלי תפרים בתמונה
float h2(vec2 p){ivec2 i=ivec2(floor(p));uvec3 v=uvec3(uint(i.x),uint(i.y),uint(int(seed*64.)))*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return float(v.x>>8u)/16777216.;}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y)*2.-1.;}
float at(float x){x=abs(x);x=1.-abs(1.-x);return texture(uT,vec2((clamp(x,0.,1.)*1023.+.5)/1024.,.5)).r;}
vec4 A(float s){return texture(uA,vec2((clamp(s*rate,0.,N-1.)+.5)/N,.5));}
vec4 B(float s){return texture(uB,vec2((clamp(s*rate,0.,N-1.)+.5)/N,.5));}
vec4 K(float s){return texture(uK,vec2((clamp(s*rate,0.,N-1.)+.5)/N,.5));}
vec4 Q(float s){return texture(uQ,vec2((clamp(s*rate,0.,N-1.)+.5)/N,.5));}
const vec3 C[6]=vec3[6](LAB);
vec3 ramp(float q){q=clamp(q,0.,1.)*5.;int i=int(min(floor(q),4.));return mix(C[i],C[i+1],q-float(i));}
vec3 tone(float l,vec3 c,float k){l=clamp(mix(l,c.x,k),.2,.95);return vec3(l,c.yz*(1.-smoothstep(.62,1.08,l)*.45)*(.8+.4*smoothstep(.25,.6,l)));}
float veil(float y,float P,float E,float drop,float sharp){float d=y-(.74-.52*P),u=min(d,0.)/sharp,w=max(d,0.)/(drop*(.55+.78*E));return exp(-u*u)*exp(-pow(w,1.7))*E;}
void main(){
 vec2 u=vec2(gl_FragCoord.x,dim.y-gl_FragCoord.y)/dim,k=u*vec2(1.78,1.);float m=t*.012;
 vec2 w=vec2(vn(k*1.45+vec2(m,seed))*.092+vn(k*2.9+vec2(seed,-m))*.018,vn(k*vec2(1.45,2.1)+vec2(7.3+seed,m*1.3))*.105);
 vec2 a=u+w*1.6,b=u+w,c=u+w*.8;
 vec4 k0=K(at(a.x)),k1=K(at(b.x)),q1=Q(at(b.x)),q2=Q(at(c.x));
 float P4=A(at(a.x)).r;vec4 s1=A(at(b.x));vec4 s2=B(at(c.x));float hy=k1.w*.17;
 vec3 L=tone(ramp(.50+1.75*(P4-.42)-.42*(a.y-.42)).x,k0.xyz,.45);
 float P1=s1.b,E1=s1.a;vec3 V1=tone(ramp(.52+1.35*(P1-.42)).x,mix(q1.xyz,k1.xyz,.30),.30);L=mix(L,V1,clamp(veil(b.y+hy,clamp(.5+1.1*(P1-.42),0.,1.),E1,.40,.10),0.,1.)*.72);
 float P=s2.r,E=s2.g;L=mix(L,tone(ramp(.66+1.1*(P-.42)).x,k1.xyz,.2),clamp(veil(c.y+hy,clamp(.5+.9*(P-.42),0.,1.),E,.18,.04),0.,1.)*.34);
 float ray=q2.w*(.25+.75*exp(-pow((c.y-(.70-.45*P1))/.42,2.)));L=mix(L,vec3(.96,.004,.028),clamp(ray*.66,0.,.8));
 L.x+=.010*vn(k*1.7+3.)+.0085*(h2(gl_FragCoord.xy*.731+fract(t)*live)*2.-1.);
 L.x=.23+.77*L.x; // מעט בהיר יותר, כדי שהקו של אביבה ייקרא על כל צבע
 vec3 q=mat3(1.,1.,1.,.3963377774,-.1055613458,-.0894841775,.2158037573,-.0638541728,-1.2914855480)*L;q=q*q*q;
 vec3 r=mat3(4.0767416621,-1.2684380046,-.0041960863,-3.3077115913,2.6097574011,-.7034186147,.2309699292,-.3413193965,1.7076147010)*q;r=clamp(r,0.,1.);
 float fade=mix(1.,(1.-.42*smoothstep(.45,1.1,u.x+w.x*.7))*(.80+.20*smoothstep(0.,.55,glow)),live);
 float edge=smoothstep(0.,.30,show*1.32-(1.-u.x)+w.x*.6);          // בסוף התמונה נגלית מימין לשמאל
 r*=mix(edge,show,live)*fade;r=mix(vec3(.0035,.0042,.0070),r,clamp(mix(edge,show*fade,live)*1.4,0.,1.));
 r=mix(12.92*r,1.055*pow(r,vec3(1./2.4))-.055,step(.0031308,r));o=vec4(r+(h2(gl_FragCoord.xy)-.5)/255.,1.);}`;
  const toLab = ([r, g, b]) => { const f = c => (c /= 255) <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; r = f(r); g = f(g); b = f(b); const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b); return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s]; };
  // מנמוך לגבוה: כחול עמוק, ים, ערפל, ורד, אפרסק, דבש
  const LAB = [[34, 44, 84], [52, 84, 120], [104, 128, 150], [186, 150, 158], [232, 170, 142], [246, 206, 160]].map(c => 'vec3(' + toLab(c).map(v => v.toFixed(5)).join() + ')').join();
  let P, U = {}, tex = {}, N = 1;
  const row = (name, data, w, f, F) => { if (!tex[name]) { tex[name] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex[name]); for (const [a, b] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + a], gl[b]); } gl.bindTexture(gl.TEXTURE_2D, tex[name]); gl.texImage2D(gl.TEXTURE_2D, 0, f, w, 1, 0, F, gl.FLOAT, data); };
  let skip = 1, M = 1; // כרטיס מסך של טלפון מקבל שורה קצרה יותר, אז מדלגים על חלק מהדגימות
  const thin = a => { if (skip === 1) return a; const o = new Float32Array(M * 4); for (let i = 0; i < M; i++) for (let c = 0; c < 4; c++) o[i * 4 + c] = a[i * skip * 4 + c]; return o; };
  // הציור לפי צורת המסך: מחשב, או טלפון לאורך ולרוחב
  let shape = 0, less = 1; function fit(ar) { if (Math.abs(ar / (shape || 1e-3) - 1) < .02) return; shape = ar; size(); }
  function size() { const area = Math.sqrt(1920 * 1080) / less, small = Math.min(innerWidth, innerHeight) < 600 ? .62 : 1; W = Math.round(area * small * Math.sqrt(shape || 16 / 9)); H = Math.round(area * small / Math.sqrt(shape || 16 / 9)); cv.width = W; cv.height = H; gl.viewport(0, 0, W, H); }
  function load(v) {
    if (!gl) throw new Error('webgl2'); P = gl.createProgram();
    for (const [ty, src] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){gl_Position=vec4(vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.),0.,1.);}'], [gl.FRAGMENT_SHADER, FS.replace('LAB', LAB)]]) { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(P, s); }
    gl.linkProgram(P); gl.useProgram(P); for (const n of ['uA', 'uB', 'uT', 'N', 't', 'seed', 'live', 'show', 'glow', 'dim', 'uK', 'uQ', 'rate']) U[n] = gl.getUniformLocation(P, n);
    N = v.s[0].length; skip = Math.ceil(N / Math.min(16384, gl.getParameter(gl.MAX_TEXTURE_SIZE))); M = Math.floor(N / skip); const a = new Float32Array(N * 4), b = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) { a.set([v.s[0][i], v.s[1][i], v.m[0][i], v.m[1][i]], i * 4); b.set([v.f[0][i], v.f[1][i], 0, 0], i * 4); }
    row('uA', thin(a), M, gl.RGBA16F, gl.RGBA); row('uB', thin(b), M, gl.RGBA16F, gl.RGBA); gl.bindVertexArray(gl.createVertexArray()); gl.viewport(0, 0, W, H);
  }
  // מחשב איטי: פחות נקודות. הצבעים רכים, כמעט לא רואים הבדל
  function lighter() { if (less > 3) return; less *= 1.5; size(); }
  // אותה תמונה בגודל להדפסה
  function still(w, h, times, s) { const o = [W, H]; [W, H] = [w, h]; cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); draw(times, s); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(cv, 0, 0); [W, H] = o; cv.width = W; cv.height = H; gl.viewport(0, 0, W, H); return c; }
  // times: איזו שנייה בסיפור בכל עמודה (1024, משמאל לימין)
  function draw(times, s) { row('uK', thin(s.K), M, gl.RGBA16F, gl.RGBA); row('uQ', thin(s.Q), M, gl.RGBA16F, gl.RGBA);
    gl.useProgram(P); row('uT', times, 1024, gl.R16F, gl.RED); ['uA', 'uB', 'uT', 'uK', 'uQ'].forEach((n, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[n]); gl.uniform1i(U[n], i); }); gl.activeTexture(gl.TEXTURE0);
    gl.uniform2f(U.dim, W, H); gl.uniform1f(U.N, M); gl.uniform1f(U.rate, 50 / skip); for (const n of ['t', 'seed', 'live', 'show', 'glow']) gl.uniform1f(U[n], s[n]); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  return { load, fit, draw, still, toLab, get size() { return N; }, lighter, canvas: cv };
})();
