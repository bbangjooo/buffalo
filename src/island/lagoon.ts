import * as THREE from 'three';

// Direction, spatial frequency, angular velocity, amplitude. Both the hull
// sampler and GLSL use this spectrum in world coordinates (X, Z).
const waves = [
  new THREE.Vector4(0.89, 1.13, 1.64, 0.063),
  new THREE.Vector4(-1.52, 0.62, 1.97, 0.044),
  new THREE.Vector4(0.38, -2.7, 2.63, 0.022),
];

export function floatOnWater(body: THREE.Object3D, time: number, yaw: number, radius: number) {
  const p = body.position;
  let height = 0,
    dx = 0,
    dz = 0;
  for (const wave of waves) {
    const phase = wave.x * p.x + wave.y * p.z - wave.z * time;
    height += Math.sin(phase) * wave.w;
    // Average the slope across the waterline, damping short ripples on a long hull.
    const slope = (Math.cos(phase) * wave.w) / (1 + radius * radius * (wave.x ** 2 + wave.y ** 2) * 0.23);
    dx += wave.x * slope;
    dz += wave.y * slope;
  }
  p.y = height;
  body.rotation.set(-dz, yaw, dx, 'ZXY');
}

export function lagoon(
  clock: THREE.IUniform<number>,
  night: THREE.IUniform<number>,
  boat: THREE.Object3D,
  buoy: THREE.Object3D,
  reflection: THREE.Texture,
) {
  const surface = new THREE.PlaneGeometry(1, 1, 176, 208);
  surface.rotateX(-Math.PI / 2);
  const material = new THREE.ShaderMaterial({
    uniforms: {
      time: clock,
      night,
      reflection: { value: reflection },
      waves: { value: waves },
      boat: { value: boat.position },
      buoy: { value: buoy.position },
    },
    vertexShader: `
      uniform vec4 waves[3];
      uniform float time;
      varying vec3 sea;
      varying vec2 mirrorUV;
      void main(){
        sea = (modelMatrix * vec4(position, 1.)).xyz;
        mirrorUV=(projectionMatrix*viewMatrix*vec4(sea,1.)).xy*.5+.5;
        for (int i=0;i<3;i++){
          vec4 w=waves[i];
          sea.y+=w.w*sin(dot(sea.xz,w.xy)-time*w.z);
        }
        gl_Position=projectionMatrix*viewMatrix*vec4(sea,1.);
      }`,
    fragmentShader: `
      varying vec3 sea;
      varying vec2 mirrorUV;
      uniform float time, night;
      uniform vec3 boat, buoy;
      uniform sampler2D reflection;
      float hash(vec2 p) {
        vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      // Soft, broken crests around the shoreline and hull.
      float foam(float d, float phase) {
        float crest=fract(d*2.42-time*.42+phase*.12);
        return (1.-smoothstep(.025,.116,abs(crest-.5)))*smoothstep(-.7,.65,sin(phase*3.+d*3.));
      }
      float shine(vec2 p) {
        vec2 cell=floor(p);
        float seed=hash(cell);
        vec2 delta=fract(p)-.5+vec2(.21*sin(time+seed*80.),.33*cos(seed*51.));
        float strength=smoothstep(.24,.92,sin(2.*time+seed*100.));
        return strength*(1.-smoothstep(.05,.105,length(delta*vec2(.55,1.5))));
      }
      void main(){
        vec2 p=sea.xz;
        float t=time*.53;
        // Match the contours of the Blender beach in polar coordinates.
        vec2 ellipse=p/vec2(8.95,-7.05);
        float a=atan(ellipse.y,ellipse.x);
        float radius=1.+.035*sin(5.*a)+.028*cos(3.*a)+.013*sin(9.*a)+.013*cos(7.*a);
        float d=(length(ellipse)-radius*1.04)*7.9;
        float shallow=1.-smoothstep(0.,5.8,d+sea.y*4.);
        vec3 day=mix(vec3(.42,.775,.84),vec3(.606,.884,.849),shallow);
        vec3 evening=mix(vec3(.013,.153,.295),vec3(.024,.476,.606),shallow);
        vec3 water=mix(day,evening,night);
        vec2 q=p*3.6+vec2(t,-t*.7);
        q+=sin(q.yx*1.37+t)*.64+cos(q.yx*2.1-t)*.32;
        float caustic=pow(max(0.,1.-abs(sin(q.x)+cos(q.y)+.51*sin(q.x+q.y+t))),5.);
        water+=.027*caustic+sea.y*.22;
        vec2 distortion=vec2(sin(q.y*3.+t)*.003,sea.y*.041+.002*cos(q.x*1.8+t));
        vec4 reflected=texture2D(reflection,mirrorUV+distortion);
        water+=.31*(reflected.rgb-water*reflected.a);
        float phase=sin(a*13.+t)+sin(19.*a-t*.63);
        float surf=foam(d+.04*sin(a*39.+t),phase)*(1.-smoothstep(.12,1.12,d));
        vec2 localBoat=p-boat.xz;
        float hull=length(vec2(dot(localBoat,vec2(.91,-.41))*.65,dot(localBoat,vec2(.41,.91))));
        float ring=length(p-buoy.xz);
        water*=1.-.36*(1.-smoothstep(.2,1.24,hull))-.22*(1.-smoothstep(.16,.72,ring));
        water*=1.-.23*(1.-smoothstep(.0,.46,d));
        surf+=foam(hull,p.x*1.6)*(1.-smoothstep(.85,1.5,hull));
        surf+=foam(ring,p.y)*(1.-smoothstep(.4,1.,ring));
        float glint=shine((p+vec2(0.,sea.y*.66))*vec2(.79,1.18));
        glint+=shine(p*vec2(.64,1.32)+vec2(42.,sea.y))*0.5;
        water=mix(water,vec3(.99,1.,1.),min(1.,surf*.86+glint*.68)*(1.-night*.54));
        gl_FragColor=vec4(water,1.);
      }`,
  });
  return new THREE.Mesh(surface, material);
}
