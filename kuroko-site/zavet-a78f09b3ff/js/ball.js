// A single analytic sphere. No mesh, network textures or post-processing passes.
const ZoneBall = (() => {
  const vertex = `#version 300 es
    out vec2 uv;
    void main() {
      uv = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
      gl_Position = vec4(uv, 0., 1.);
    }`;

  const fragment = `#version 300 es
    precision highp float;
    in vec2 uv;
    uniform sampler2D grain;
    uniform float time;
    uniform vec2 pointer;
    uniform float travel;
    out vec4 color;

    mat3 spin(float a, float b, float c) {
      vec3 s = sin(vec3(a,b,c)), k = cos(vec3(a,b,c));
      return mat3(k.z,s.z,0, -s.z,k.z,0, 0,0,1)
           * mat3(1,0,0, 0,k.x,s.x, 0,-s.x,k.x)
           * mat3(k.y,0,-s.y, 0,1,0, s.y,0,k.y);
    }

    // Project the leather grain along the three local axes to avoid a polar seam.
    vec4 leather(vec3 p) {
      vec3 w = pow(abs(p),vec3(10.));
      w /= w.x+w.y+w.z;
      vec3 q = p*2.95;
      vec3 x = texture(grain,q.yz).rgb;
      vec3 y = texture(grain,q.zx).rgb;
      vec3 z = texture(grain,q.xy).rgb;
      vec3 slope = vec3(0.,x.rg-.5)*w.x + vec3(y.g-.5,0.,y.r-.5)*w.y
                 + vec3(z.rg-.5,0.)*w.z;
      return vec4(slope,dot(w,vec3(x.b,y.b,z.b)));
    }

    void main() {
      float r = length(uv);
      float aa = fwidth(r);
      vec3 n = vec3(uv, sqrt(max(0.,1.-r*r)));
      mat3 rotation = spin(.24*cos(time*.19)+pointer.y*.37,
                           .55*sin(time*.17+.31)+pointer.x*.52+travel*1.15,
                           .49-time*.065-travel*.88);
      vec3 p = transpose(rotation)*n;
      vec4 pebble = leather(p);
      // Two great circles and two curved channels, with rounded bevels.
      float arc = abs(abs(p.x)-.48-.56*p.y*p.y);
      float d = min(min(abs(p.x),abs(p.y)),arc);
      float width = max(.001, fwidth(d)*.55);
      float bevel = exp(-pow(abs(d-.05)*67.,2.));
      vec2 slope = vec2(dFdx(d),dFdy(d));
      vec3 facet = n + vec3(slope/max(length(slope),.0001),0.)*bevel*.74;
      vec3 normal = normalize(facet + rotation*pebble.xyz*.95*smoothstep(.02,.06,d));

      vec3 key = normalize(vec3(.55+pointer.x*.32,.94,.23));
      float diffuse = max(0.,dot(normal,key));
      float rim = pow(1.-max(0.,normal.z),3.);
      float gloss = pow(max(0.,dot(normal,normalize(key+vec3(0,0,1)))),16.);
      float side = max(0.,dot(normal,normalize(vec3(-.9,.2,-.3))));
      float grainLight = .35+.84*pebble.w;
      vec3 base = vec3(.021,.028,.044)
        + vec3(.095,.108,.13)*diffuse
        + vec3(.35,.38,.41)*gloss
        + vec3(.04,.30,.72)*side*side
        + vec3(.04,.15,.44)*pow(max(-normal.y,0.),5.);
      base *= grainLight * (.045+.955*smoothstep(.031,.055,d));
      base += vec3(.18,.59,1.)*rim*(.65+.65*normal.y);
      base += vec3(.38,.58,.84)*pow(max(0.,dot(normal,normalize(vec3(.45,.85,-.18)))),8.);
      float pulse = 1.+.075*sin(time*1.7)+.24*travel;
      vec3 glow = vec3(.002,.22,1.)*(1.1*exp(-d*22.)+.19*exp(-d*6.))
                      *(.18+.82*smoothstep(.032,.05,d))*(.4+grainLight*.9)
                  + vec3(.02,.4,1.)*(1.-smoothstep(.014-width,.019+width,d))
                  + vec3(.5,.72,1.)*(1.-smoothstep(.003,.008+width,d));
      float mask = 1.-smoothstep(1.-aa,1.,r);
      color = vec4((base+glow*pulse)*mask,mask);
    }`;

  // Small repeatable tile. RG stores the slopes, B the leather's occlusion.
  function makeGrain() {
    const pixels = new Uint8Array(256*256*4);
    let seed = 93;
    const random = () => (seed = seed*16807%2147483647)/2147483647;
    for (let y=0; y<256; y++) {
      for (let x=0; x<256; x++) {
        const i = (y*256+x)*4;
        const u = ((x + (Math.floor(y/16)%2)*8)%16-7.5)/8;
        const v = (y%16-7.5)/8;
        const bump = Math.sin(Math.floor(y/16)*13+Math.floor(((x+Math.floor(y/16)%2*8)%256)/16)*32);
        const distance = Math.sqrt(u*u+v*v)*(1+.072*bump)+.065*(random()-.5);
        const slope = 105*Math.exp(-(((distance-.72)*3.7)**2));
        pixels[i] = 128+u*slope+42*(random()-.5);
        pixels[i+1] = 128+v*slope+42*(random()-.5);
        pixels[i+2] = Math.min(255, 36+random()*44+173*Math.max(0,1-distance**5));
        pixels[i+3] = 255;
      }
    }
    return pixels;
  }

  function createRenderer(gl) {
    const program = gl.createProgram();
    for (const [kind, source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return null;
    }
    gl.useProgram(program);
    const tile = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,tile);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,makeGrain());
    gl.generateMipmap(gl.TEXTURE_2D);
    const uniform = name => gl.getUniformLocation(program,name);
    const time = uniform('time'), pointer = uniform('pointer'), travel = uniform('travel');
    return {
      draw(seconds,x,y,progress) {
        gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
        gl.uniform1f(time,seconds);
        gl.uniform2f(pointer,x,y);
        gl.uniform1f(travel,progress);
        gl.drawArrays(gl.TRIANGLES,0,3);
      },
      dispose() {
        gl.deleteTexture(tile);
        gl.useProgram(null);
        gl.deleteProgram(program);
      }
    };
  }

  function mount(canvas, reduced, signal) {
    const fallback = canvas.previousElementSibling;
    const scene = canvas.closest('.z-scene');
    let lite = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
    scene.classList.toggle('z-lite',lite);
    if (reduced.matches) return;
    const gl = canvas.getContext('webgl2',{antialias:false,depth:false,powerPreference:'low-power',failIfMajorPerformanceCaveat:true});
    if (!gl) {
      scene.classList.add('z-lite');
      return;
    }
    const renderer = createRenderer(gl);
    if (!renderer) return;

    let x=0, y=0, tx=0, ty=0, progress=0, elapsed=0, last=0, frame=0;
    const options = {signal};
    const mobile = matchMedia('(pointer:coarse)').matches;
    let slowFrames = 0, previousTick = 0, drawnProgress = 0;
    const resize = () => {
      const size = Math.min(lite ? 352 : mobile ? 576 : 832,Math.round(canvas.clientWidth*Math.min(lite ? 1 : 2,devicePixelRatio)));
      if (size !== canvas.width || size !== canvas.height) canvas.width = canvas.height = size;
    };
    const draw = now => {
      frame = requestAnimationFrame(draw);
      // Only downgrade after sustained frame loss, ignoring pauses and tab changes.
      if (!lite) {
        const gap = now - previousTick;
        previousTick = now;
        slowFrames = gap > 26 && gap < 160 ? slowFrames + 1 : Math.max(0,slowFrames - 1);
        if (slowFrames >= 18) {
          lite = true;
          scene.classList.add('z-lite');
          resize();
        }
      }
      const moving = progress !== drawnProgress || Math.abs(tx-x)+Math.abs(ty-y) > .01;
      if (now-last < (lite || mobile || !moving ? 32 : 16)) return;
      drawnProgress = progress;
      const dt = Math.min(.08,(now-last)/1000);
      elapsed += dt;
      last = now;
      const blend = 1-Math.exp(-dt*5);
      x += (tx-x)*blend;
      y += (ty-y)*blend;
      renderer.draw(elapsed,x,y,progress);
      if (!fallback.hidden) fallback.hidden = true;
    };
    const sync = () => {
      const active = !document.hidden && !reduced.matches && progress < .99 && !gl.isContextLost();
      if (!active) {
        cancelAnimationFrame(frame);
        frame = 0;
        if (fallback.hidden) fallback.hidden = false;
      } else if (!frame) {
        previousTick = slowFrames = 0;
        last = performance.now()-40;
        frame = requestAnimationFrame(draw);
      }
    };
    if (!mobile) {
      addEventListener('pointermove',e=>{
        tx = e.clientX/innerWidth-.5;
        ty = e.clientY/innerHeight-.5;
      },{signal,passive:true});
      document.addEventListener('pointerleave',()=>{tx=ty=0},options);
    }
    const observer = window.ResizeObserver && new ResizeObserver(resize);
    if (observer) observer.observe(canvas);
    else addEventListener('resize',resize,options);
    document.addEventListener('visibilitychange',sync,options);
    reduced.addEventListener('change',sync,options);
    canvas.addEventListener('webglcontextlost',sync,options);
    signal.addEventListener('abort',()=>{
      cancelAnimationFrame(frame);
      observer?.disconnect();
      renderer.dispose();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },{once:true});
    resize();
    sync();
    return value => { progress=value; sync() };
  }
  return {mount};
})();
