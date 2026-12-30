/* Paint on paper, as a post-process. Written for oil pastel; the other paints
 * arrive already painted (`pass`) and only take the paper's grain, the wander at
 * their edges and any relief.
 *
 * For pastel, the plant is drawn on an ordinary 2D canvas where ALPHA MEANS PRESSURE: soft
 * at the edge of a stroke, heavy in the middle, heavier where strokes overlap.
 * This pass presses that against a sheet of paper. Wherever the paper's tooth
 * stands higher than the pressure, no colour lands — which is why the edges
 * crumble and the light passes go grainy while the heavy ones stay buttery.
 * The tooth is fixed to the page, not to the stroke; that is most of what
 * makes it read as drawn on something. */

const VERT = `attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;

const FRAG = `precision highp float;
varying vec2 v;uniform sampler2D s;uniform vec2 r;uniform float g,b,l,m,o,y,w;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float tooth(vec2 q){return smoothstep(.2,.8,n(q)*.5+n(q*2.1+7.)*.25+n(q*vec2(.3,.45)+3.)*.25);}
float wax(vec2 u){float a=texture2D(s,u).a;return a*(1.-.5*tooth(u*r/g));}
float lum(vec2 u){vec4 c=texture2D(s,u);return dot(c.rgb,vec3(.3,.5,.2))+c.a*.25;}
void main(){
vec2 z=v*r/g,u=v+w*g/r*(vec2(n(z*.09),n(z*.09+40.))-.5+.5*(vec2(n(z*.3+9.),n(z*.3+70.))-.5));
vec4 c=texture2D(s,u);if(c.a<.01){gl_FragColor=vec4(0.);return;}
if(y>.5){vec3 q=c.rgb/c.a;vec2 f=vec2(1.3,1.3)*max(1.,g*.55)/r;
float d=lum(u+vec2(-f.x,f.y))-lum(u+vec2(f.x,-f.y));
q*=1.+o*(tooth(z)-.5)+o*(n(z*.05+3.)-.5);
q+=clamp(-d,-.22,.3)*l*vec3(1.,.96,.82)*.62;
gl_FragColor=vec4(clamp(q,0.,1.)*c.a*m,c.a*m);return;}
float t=mix(.0,.95,tooth(v*r/g))*b+.04;
float a=smoothstep(t-.07,t+.09,c.a);
vec2 e=vec2(1.1)/r*max(1.,g*.6);
float d=wax(v+vec2(-e.x,e.y))-wax(v+vec2(e.x,-e.y));
vec3 k=c.rgb/c.a;
k*=1.+o*(tooth(v*r/g*.7+20.)-.5);
k+=clamp(-d,-.35,.35)*l*vec3(1.,.97,.8)*.7;
k*=mix(.56,1.,a);a=mix(m*smoothstep(.12,.5,c.a),1.,a);
gl_FragColor=vec4(clamp(k,0.,1.)*a,a);}`;

/** Returns press(source, target): source canvas in, textured drawing out.
 *  With no WebGL it copies the drawing across as it is — plainer, not broken. */
export function createPastel() {
  const cv = document.createElement('canvas');
  const gl = cv.getContext('webgl', { premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
  let u = null;

  if (gl) {
    const pr = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      gl.attachShader(pr, sh);
    }
    gl.linkProgram(pr);
    if (gl.getProgramParameter(pr, gl.LINK_STATUS)) {
      gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.bindAttribLocation(pr, 0, 'p');
      gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      for (const [k, val] of [
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      ]) gl.texParameteri(gl.TEXTURE_2D, k, val);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      u = (name) => gl.getUniformLocation(pr, name);
    }
  }

  return {
    press(source, target, dpr, look) {
      const v = { bite: 0, smear: 1, relief: 0, mottle: 0, pass: 0, warp: 0, ...look };
      const { width: w, height: h } = source;
      const out = target.getContext('2d');
      out.clearRect(0, 0, w, h);
      if (!u || gl.isContextLost()) {
        out.drawImage(source, 0, 0);
        return;
      }
      if (cv.width !== w || cv.height !== h) {
        cv.width = w;
        cv.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.uniform2f(u('r'), w, h);
      gl.uniform1f(u('g'), v.grain * dpr);
      gl.uniform1f(u('b'), v.bite);
      gl.uniform1f(u('m'), v.smear);
      gl.uniform1f(u('l'), v.relief);
      gl.uniform1f(u('o'), v.mottle);
      gl.uniform1f(u('y'), v.pass);
      gl.uniform1f(u('w'), v.warp);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      out.drawImage(cv, 0, 0);
    },
    dispose() {
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
