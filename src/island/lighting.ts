import * as THREE from 'three';

// The GLB stores the artist's display palette multiplied by contact occlusion.
// Light response is calculated once per vertex for the miniature's matte finish.
export function islandMaterial(night: THREE.IUniform<number>, mirror: THREE.IUniform<boolean>) {
  return new THREE.ShaderMaterial({
    uniforms: { night, mirror, keys: { value: new Float32Array(36) }, beat: { value: 0 } },
    side: THREE.DoubleSide,
    vertexColors: true,
    vertexShader: `
      uniform float night;
      uniform bool mirror;
      uniform float keys[36];
      uniform float beat;
      varying vec3 tint;
      float lantern(vec3 p, vec3 centre, float falloff) {
        vec3 d=p-centre;
        return 1./(1.+dot(d,d)*falloff);
      }
      void main(){
        vec3 p=(modelMatrix*vec4(position,1.)).xyz;
        vec3 n=normalize(mat3(modelMatrix)*normal);
        vec3 sun=normalize(vec3(-.43,1.,.52));
        float direct=max(0.,dot(n,sun))*uv.x;
        float sky=clamp(n.y*.5+.5,0.,1.);
        float rim=max(0.,dot(n,normalize(vec3(.6,.65,-.7))));
        vec3 base=color.rgb;
        if (p.y < .66) base*=vec3(.89,.865,.85);
        vec3 day=base*(vec3(.59,.605,.65)+.125*sky+vec3(.39,.337,.27)*direct+.154*rim);
        day+=vec3(.05,.044,.037)*pow(direct,2.)+.051*pow(rim,3.);
        vec3 dusk=base*(vec3(.14,.228,.39)+vec3(.084,.154,.23)*sky+vec3(.18,.26,.38)*rim+.18*direct);
        float glow=lantern(p,vec3(-.48,2.21,-.93),1.27)*1.4
                  +lantern(p,vec3(1.78,4.95,-2.55),1.74)
                  +lantern(p,vec3(-3.51,1.38,1.19),2.8)
                  +lantern(p,vec3(1.52,1.38,4.38),2.8)
                  +lantern(p,vec3(4.85,1.38,.23),2.8)
                  +lantern(p,vec3(-4.27,2.4,3.79),1.16)*1.24
                  +lantern(p,vec3(-2.35,1.51,3.71),1.4)*.46
                  +lantern(p,vec3(4.48,1.72,3.16),1.9)*.71
                  +lantern(p,vec3(.14,1.93,4.83),1.8)*.55
                  +lantern(p,vec3(-6.18,2.42,.59),2.)*.65;
        dusk+=(base+.08)*glow*vec3(.91,.52,.18);
        tint=mix(day,dusk,night);
        if(uv.y>.84) tint=vec3(.65,1.,1.);
        else if(uv.y>.49) tint=mix(vec3(1.,.75,.39),vec3(1.,.93,.68),night);
        else if(uv.y>.16) tint=mix(day,vec3(1.,.72,.33),night);
        if (uv.y>.001 && uv.y<.15 && keys[int(floor(uv.y*256.+.5))-1]>.5) {
          p.y-=.035;
          tint=vec3(1.,.65,.21);
        }
        if (uv.y>.84 && p.x>1.) tint=mix(tint,vec3(1.,.47,.19),beat);
        if (mirror) p.y=-abs(p.y);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      varying vec3 tint;
      void main(){gl_FragColor=vec4(tint,1.);}
    `,
  });
}
