import * as THREE from 'three';

// Three tapered ribbons curl away from the mug above the cart.
export function makeSteam(clock: THREE.IUniform<number>) {
  const material = new THREE.ShaderMaterial({
    uniforms: { time: clock },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `
      uniform float time;
      varying float opacity;
      void main(){
        float phase=time*2.6 + modelMatrix[3].x*13.;
        float h=position.y;
        float wobble=sin(8.*h-phase);
        vec3 p=position;
        p.x+=.085*h*wobble+.06*h;
        p.z+=.08*h*cos(4.*h+phase*.62);
        p.x+=(uv.x-.5)*.067*(1.-h*.7);
        opacity=sin(h*3.14159)*(.63+.22*wobble);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader: `varying float opacity;void main(){gl_FragColor=vec4(1.,.97,.9,opacity);}`,
  });
  const ribbon = new THREE.PlaneGeometry(0.001, 1, 1, 24);
  ribbon.translate(0, 0.5, 0);
  const steam = new THREE.Group();
  steam.position.set(-4.46, 3.79, 3.1);
  for (const sign of [-1, 0, 1]) {
    const strip = new THREE.Mesh(ribbon, material);
    strip.position.x = sign * 0.166;
    strip.scale.y = sign === 0 ? 0.97 : 0.72;
    steam.add(strip);
  }
  return steam;
}
