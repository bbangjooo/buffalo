import * as THREE from 'three';
import { TRACK } from '../design/rhythm-game';
import type { Focus } from './framing';

// The two routes share stops at the cart and arcade. The inner lane passes the
// cottage, the return lane skirts the jetty. Parameterize travel by distance.
function lane(points: number[][]) {
  return new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0.664, z)));
}
const lanes = [
  lane([
    [-2.46, 3.87],
    [-1.74, 2.99],
    [-1.46, 1.77],
    [-0.35, 1.39],
    [1.25, 1.15],
    [2.51, 1.55],
    [3.08, 3.18],
  ]),
  lane([
    [3.08, 3.18],
    [2.17, 3.62],
    [1.14, 2.95],
    [-0.21, 2.27],
    [-1.18, 2.86],
    [-1.48, 3.94],
    [-2.46, 3.87],
  ]),
];
const lengths = lanes.map((path) => path.getLength());
const perimeter = lengths[0] + lengths[1];
const wrap = (n: number) => THREE.MathUtils.euclideanModulo(n, perimeter);
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

function heart() {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.48);
  shape.bezierCurveTo(-1, 0.25, -0.36, 0.72, 0, 0.29);
  shape.bezierCurveTo(0.36, 0.72, 1, 0.25, 0, -0.48);
  return new THREE.Mesh(
    new THREE.ShapeGeometry(shape),
    new THREE.MeshBasicMaterial({ color: 0xff385b, side: THREE.DoubleSide }),
  );
}

export function makeDdujji(model: THREE.Group, material: THREE.ShaderMaterial) {
  const root = new THREE.Group();
  root.name = 'Ddujji';
  const character = model.getObjectByName('GuideCharacter')!;
  const head = model.getObjectByName('GuideHead')!;
  const feet = ['GuideFootLeft', 'GuideFootRight'].map((n) => model.getObjectByName(n)!);
  const arms = ['GuideArmLeft', 'GuideArm'].map((n) => model.getObjectByName(n)!);
  const meshes: THREE.Mesh[] = [];
  // Preserve the original plush palette, lit by the same day/night shader as the island.
  model.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    meshes.push(o);
    const rgb = o.material.color.clone().convertLinearToSRGB();
    const count = o.geometry.attributes.position.count;
    const colors = new Float32Array(count * 3),
      light = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      rgb.toArray(colors, i * 3);
      light[i * 2] = 0.82;
    }
    o.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    o.geometry.setAttribute('uv', new THREE.BufferAttribute(light, 2));
    o.material.dispose();
    o.material = material;
  });
  model.scale.setScalar(1.04);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.72, 1.28),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 v;void main(){gl_FragColor=vec4(.11,.085,.04,.38*(1.-smoothstep(.05,.5,length(v-.5))));}',
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.003;
  const love = heart();
  root.add(shadow, model, love);
  love.visible = false;
  let distance = lengths[0] + lengths[1] * 0.14,
    yaw = -0.23,
    stride = 0,
    wait = 1.55;
  let speaking = 0,
    greeting = 0,
    musicTime = 0,
    playing = false,
    lastPlace: Focus | null = null;
  const tangent = new THREE.Vector3();
  function greet() {
    greeting = 1.85;
  }
  function update(dt: number, time: number, place: Focus | null, camera: THREE.Camera, paused: boolean) {
    const goal = place === 'coffee' ? 0 : place === 'ai' ? lengths[0] : null;
    if (lastPlace !== place) {
      if (goal !== null) {
        wait = 0;
        greeting = 0;
      } else if (lastPlace === 'coffee' || lastPlace === 'ai') wait = 0.7;
      lastPlace = place;
    }
    const remaining =
      goal === null
        ? (distance < lengths[0] ? lengths[0] : perimeter) - distance
        : wrap(goal - distance + perimeter / 2) - perimeter / 2;
    if (paused && goal !== null) distance = goal;
    const walking =
      place !== 'chat' &&
      !paused &&
      wait <= 0 &&
      (greeting <= 0 || goal !== null) &&
      (goal === null || distance !== goal);
    const speed = goal === null ? 1.23 : 2.38;
    if (walking) {
      const step = Math.min(Math.abs(remaining), speed * dt);
      const nextStop = distance < lengths[0] ? lengths[0] : 0;
      distance = wrap(distance + Math.sign(remaining) * step);
      stride += (step * Math.PI) / 0.37;
      if (Math.abs(remaining) - step < 0.00001) {
        distance = goal ?? nextStop;
        wait = 2.1;
      }
    }
    if (!paused) wait = Math.max(0, wait - dt);
    const index = distance < lengths[0] ? 0 : 1;
    const u = (distance - (index ? lengths[0] : 0)) / lengths[index];
    lanes[index].getPointAt(u, root.position);
    lanes[index].getTangentAt(u, tangent).multiplyScalar(Math.sign(remaining));
    const toCamera = Math.atan2(camera.position.x - root.position.x, camera.position.z - root.position.z);
    const facing = walking ? Math.atan2(tangent.x, tangent.z) : toCamera;
    yaw += turn(facing - yaw) * (paused ? 1 : 1 - Math.exp(-9 * dt));
    model.rotation.y = yaw;
    const dance = place === 'ai' && playing && !walking && !paused;
    const beat = ((musicTime * TRACK.bpm) / 60) * Math.PI;
    const wave = greeting > 0 && !walking;
    if (place !== 'chat' || paused) speaking = 0;
    const nod = Math.sin(13 * speaking) * Math.sin((Math.PI * speaking) / 1.45);
    speaking = Math.max(0, speaking - dt);
    const gait = walking ? Math.sin(stride) : 0;
    const bob = walking ? 0.053 * gait * gait : dance ? 0.13 * Math.abs(Math.sin(beat)) : 0;
    character.position.y = bob;
    character.rotation.z = dance ? 0.11 * Math.sin(beat) : gait * 0.045;
    head.rotation.y = THREE.MathUtils.clamp(turn(toCamera - yaw), -0.49, 0.49);
    head.rotation.x =
      -0.17 + 0.12 * nod + (walking ? 0.04 * Math.cos(stride * 2) : 0.046 * Math.cos(time * 2.2));
    head.rotation.z = wave ? 0.16 : Math.sin(time * 1.65) * 0.045;
    for (const [i, sign] of [1, -1].entries()) {
      const swing = sign * gait;
      feet[i].position.z = 0.085 - sign * (walking ? 0.161 * Math.cos(stride) : 0);
      feet[i].position.y =
        0.085 - bob + (dance ? Math.max(0, sign * Math.sin(beat)) * 0.14 : Math.max(0, swing) * 0.145);
      feet[i].rotation.x = swing * 0.22;
      arms[i].rotation.x = wave
        ? -0.68
        : dance
          ? -0.55 + sign * 0.54 * Math.sin(beat)
          : swing * 0.42 - 0.28 * nod * sign;
      arms[i].rotation.z = wave
        ? -sign * (0.43 + 0.39 * Math.sin(time * 15))
        : sign * 0.05 * Math.cos(time * 2);
    }
    love.visible = wave;
    if (wave) {
      love.quaternion.copy(camera.quaternion);
      love.position.y = 1.78 + (1.85 - greeting) * 0.34;
      love.scale.setScalar(0.48 * Math.min(1, greeting * 3));
      if (!paused) greeting = Math.max(0, greeting - dt);
    }
  }
  return {
    root,
    meshes,
    update,
    greet,
    speak() {
      speaking = 1.45;
      greeting = 0;
    },
    endGreeting() {
      greeting = 0;
    },
    beat(seconds: number, active: boolean) {
      musicTime = seconds;
      playing = active;
    },
  };
}
