import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader';
import { lagoon, floatOnWater } from './lagoon';
import { islandMaterial } from './lighting';
import { makeDdujji } from './Ddujji';
import { makeSteam } from './steam';
import { makeLetter } from './letter';
import { gulls } from './flight';
import { frameIsland, overviewScale, type Focus } from './framing';

const landmarks = [
  { name: 'Cottage', id: 'developer', top: new THREE.Vector3(-2, 4.69, -3.74) },
  { name: 'Piano', id: 'piano', top: new THREE.Vector3(-6.12, 2.57, -0.6) },
  { name: 'Post', id: 'blog', top: new THREE.Vector3(6.07, 2.86, -1.53) },
  { name: 'Arcade', id: 'ai', top: new THREE.Vector3(4.85, 2.81, 2.24) },
  { name: 'Coffee', id: 'coffee', top: new THREE.Vector3(-4.45, 0.69, 4.03) },
];

export function mountIsland(
  canvas: HTMLCanvasElement,
  nav: HTMLElement,
  compass: HTMLElement,
  onLoad: (state: 'ready' | 'failed') => void,
  onTalk: () => void,
) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const scene = new THREE.Scene();
  const { post, envelope } = makeLetter();
  scene.add(post);
  let letterOpen = false;
  let letterAmount = 0;
  const camera = new THREE.OrthographicCamera(-10, 10, 6, -6, 0.1, 120);
  camera.position.set(0, canvas.clientWidth < canvas.clientHeight ? 26 : 19.5, 30);
  renderer.setClearColor(0, 0);
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 1.5, 0);
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.rotateSpeed = 0.65;
  controls.minPolarAngle = 0.77;
  controls.maxPolarAngle = 1.17;
  controls.update();
  controls.saveState();
  const framing = frameIsland(canvas, camera, controls);
  let paused = false;
  const night = { value: nav.closest('main')!.dataset.light === 'night' ? 1 : 0 };
  let targetNight = night.value;
  const clock = { value: 0 };
  scene.add(makeSteam(clock));
  const decoder = new DRACOLoader().setDecoderPath('/draco/gltf/').setWorkerLimit(2);
  const loader = new GLTFLoader().setDRACOLoader(decoder);
  const mirror = { value: false };
  const reflection = new THREE.WebGLRenderTarget(1, 1);
  const material = islandMaterial(night, mirror);
  let pet: ReturnType<typeof makeDdujji> | undefined;
  let water: ReturnType<typeof lagoon>;
  let boat: THREE.Object3D, buoy: THREE.Object3D;
  let fly: ReturnType<typeof gulls>;
  let disposed = false,
    frame = 0,
    previous = 0;
  const pins = landmarks.map(({ id, top, name }) => ({
    link: nav.querySelector<HTMLButtonElement>('.pin-' + id)!,
    top,
    name,
  }));
  const nightSwitch = canvas.parentElement!.querySelector<HTMLButtonElement>('.island-tools [role="switch"]')!;
  const blockers: THREE.Object3D[] = [];
  const targets = new Map<THREE.Object3D, HTMLButtonElement | 'pet'>();

  function projectPins() {
    compass.style.transform = 'rotate(' + -controls.getAzimuthalAngle() + 'rad)';
    if (framing.current) return;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    const compact = w <= 600 || h <= 650;
    camera.updateMatrixWorld();
    const boxes: THREE.Box2[] = [];
    for (const { link, top, name } of pins) {
      const below = name === 'Coffee' || (name === 'Arcade' && compact);
      const point = top.clone();
      if (below && name === 'Arcade') point.set(4.85, 0.64, 3.25);
      point.project(camera);
      const width = link.offsetWidth,
        height = link.offsetHeight;
      let x = (point.x + 1) * 0.5 * w;
      if (w <= 600 && name === 'Coffee') x -= 16;
      if (w <= 600) x += name === 'Cottage' ? 10 : name === 'Piano' ? -14 : name === 'Post' ? 10 : 0;
      x = THREE.MathUtils.clamp(x, width / 2 + 8, w - width / 2 - 8);
      const gap = h <= 490 ? 10 : 16;
      const y = (1 - point.y) * 0.5 * h + (below ? gap : -height - gap);
      // Keep labels individually reachable even when the camera lines up two buildings.
      const box = new THREE.Box2().setFromCenterAndSize(
        new THREE.Vector2(x, y + height / 2),
        new THREE.Vector2(width + 6, height + 8),
      );
      const minY = Math.min(h * 0.08, 28),
        maxY = h - Math.min(h * 0.12, 92) - height;
      const fit = (v: number) => THREE.MathUtils.clamp(v, minY, maxY);
      for (const shift of [0, 1, -1, 2, -2, 3, -3]) {
        const next = fit(y + shift * (height + 10));
        box.translate(new THREE.Vector2(0, next - box.min.y - 4));
        if (!boxes.some((other) => box.intersectsBox(other))) break;
      }
      boxes.push(box);
      link.style.left = x + 'px';
      link.style.top = box.min.y + 4 + 'px';
      link.classList.toggle('below', below);
    }
  }

  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const scale = overviewScale(w, h);
    framing.resize();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8, Math.sqrt(2800000 / (w * h))));
    renderer.setSize(w, h, false);
    reflection.setSize(Math.ceil(w * 0.4), Math.ceil(h * 0.4));
    if (water) {
      const diameter = Math.hypot(w, h * 2.66) / scale + 12;
      water.scale.set(diameter, 1, diameter);
    }
    projectPins();
    invalidate();
  }

  function draw(now: number) {
    frame = 0;
    if (disposed || !water || document.hidden) return;
    const delta = previous ? Math.min(0.1, (now - previous) * 0.001) : 0;
    previous = now;
    const goal = letterOpen ? 1 : 0;
    letterAmount = paused ? goal : THREE.MathUtils.damp(letterAmount, goal, 10, delta);
    post.visible = letterAmount > 0.005;
    envelope.scale.y = letterAmount;
    if (!paused) clock.value += delta;
    const time = clock.value;
    night.value = paused ? targetNight : THREE.MathUtils.damp(night.value, targetNight, 6, delta);
    const aspect = canvas.clientWidth / canvas.clientHeight;
    const narrow = aspect < 1.39;
    const phase = time * 0.38;
    boat.position.x = (narrow ? -7.18 : -10.26) + (narrow ? 0.77 : 1.02) * Math.sin(phase);
    // Move the mooring further offshore on tall displays, while keeping the mast in frame.
    const offshore = THREE.MathUtils.clamp(13 / aspect - 4, 8.19, 17.97);
    boat.position.z = (narrow ? -offshore : -7.56) + 0.61 * Math.cos(phase * 1.33);
    floatOnWater(boat, time, -0.43 + 0.23 * Math.sin(time * 0.47), 0.82);
    buoy.position.x = narrow ? 6.87 : 11.03;
    buoy.position.z = narrow ? Math.min(14.76, offshore * 0.92) : -1.56;
    floatOnWater(buoy, time, 0.23, 0.22);
    fly(time, aspect < 0.78);
    pet?.update(delta, time, framing.current, camera, paused);
    const moving = framing.step(delta, pet?.root.position);
    // Reflect the moving hull and objects at the waterline into a low-resolution buffer.
    mirror.value = true;
    camera.layers.set(1);
    renderer.setRenderTarget(reflection);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    camera.layers.set(0);
    mirror.value = false;
    renderer.render(scene, camera);
    if (!paused || moving) invalidate();
  }
  function invalidate() {
    if (!frame && water && !disposed && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function change() {
    projectPins();
    invalidate();
  }
  function reset() {
    if (framing.current) {
      framing.aim(framing.current, true);
      invalidate();
      return;
    }
    controls.reset();
    change();
  }
  function visibility() {
    previous = 0;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    invalidate();
  }
  function keydown(e: KeyboardEvent) {
    if (!controls.enabled) return;
    if (e.key === 'Home') reset();
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      camera.position
        .sub(controls.target)
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), e.key === 'ArrowLeft' ? 0.15 : -0.15)
        .add(controls.target);
      controls.update();
    } else return;
    e.preventDefault();
  }

  const ray = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  function pick(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    mouse.set((2 * (e.clientX - rect.left)) / rect.width - 1, 1 - (2 * (e.clientY - rect.top)) / rect.height);
    ray.setFromCamera(mouse, camera);
    const hit = ray.intersectObjects([...targets.keys()], false)[0];
    if (!hit) return undefined;
    // A building behind the beacon must not activate through the wall.
    const front = ray.intersectObjects(blockers, false)[0];
    if (!front || front.distance >= hit.distance) {
      if (hit.object.name === 'IslandKeys' && hit.uv && framing.current === 'piano')
        return 47 + Math.round(hit.uv.y * 256);
      return targets.get(hit.object);
    }
    return undefined;
  }
  let press: { x: number; y: number; id: number } | undefined;
  function down(e: PointerEvent) {
    press =
      controls.enabled && e.isPrimary && e.button === 0
        ? { x: e.clientX, y: e.clientY, id: e.pointerId }
        : undefined;
  }
  function move(e: PointerEvent) {
    if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 5) press = undefined;
    if (!e.buttons && e.pointerType === 'mouse') {
      const hit = pick(e);
      canvas.style.cursor = hit ? 'pointer' : 'grab';
      canvas.title =
        hit === 'pet' ? 'Talk to Ddujji' : hit === nightSwitch ? 'Switch the lighthouse on or off' : '';
    }
  }
  function up(e: PointerEvent) {
    if (press && press.id === e.pointerId && Math.hypot(e.clientX - press.x, e.clientY - press.y) <= 5) {
      const hit = pick(e);
      if (typeof hit === 'number') canvas.dispatchEvent(new CustomEvent('note', { detail: hit }));
      else if (hit === 'pet') {
        if (framing.current === 'chat') greet();
        else onTalk();
      } else hit?.click();
    }
    press = undefined;
  }
  function cancel() {
    press = undefined;
  }
  let greetingTimer = 0;
  function greet() {
    pet?.greet();
    invalidate();
    window.clearTimeout(greetingTimer);
    if (paused)
      greetingTimer = window.setTimeout(() => {
        pet?.endGreeting();
        invalidate();
      }, 1850);
  }
  const events = new AbortController();
  const options = { signal: events.signal };
  canvas.addEventListener('pointerdown', down, options);
  canvas.addEventListener('pointermove', move, options);
  canvas.addEventListener('pointerup', up, options);
  canvas.addEventListener('pointercancel', cancel, options);
  canvas.addEventListener('keydown', keydown, options);
  canvas.addEventListener('webglcontextrestored', invalidate, options);
  compass.addEventListener('click', reset, options);
  document.addEventListener('visibilitychange', visibility, options);

  controls.addEventListener('change', change);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  void document.fonts.ready.then(() => {
    if (!disposed) projectPins();
  });

  function release(root: THREE.Object3D) {
    root.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        o.material.dispose();
      }
    });
  }
  Promise.all([
    loader.loadAsync('/island/lighthouse.glb'),
    loader.loadAsync('/Room/character-guide-smooth.glb').catch((error) => {
      console.error('Ddujji could not load', error);
      return null;
    }),
  ])
    .then(([{ scene: model }, companion]) => {
      if (disposed) {
        release(model);
        if (companion) release(companion.scene);
        return;
      }
      scene.add(model);
      model.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.material.dispose();
          child.material = material;
        }
      });
      boat = model.getObjectByName('IslandSailboat')!;
      buoy = model.getObjectByName('IslandBuoy')!;
      for (const { name, link } of pins) targets.set(model.getObjectByName('Island' + name)!, link);
      targets.set(model.getObjectByName('IslandKeys')!, pins[1].link);
      targets.set(
        model.getObjectByName('IslandRobot')!,
        canvas.parentElement!.querySelector<HTMLButtonElement>('.island-mail')!,
      );
      targets.set(model.getObjectByName('IslandBeacon')!, nightSwitch);
      if (companion) {
        pet = makeDdujji(companion.scene, material);
        scene.add(pet.root);
        pet.meshes.forEach((mesh) => targets.set(mesh, 'pet'));
      }
      for (const name of ['Scenery', 'Waterfront']) {
        blockers.push(model.getObjectByName('Island' + name)!);
      }
      fly = gulls(model);
      for (const object of [boat, buoy, model.getObjectByName('IslandWaterfront')!]) object.layers.enable(1);
      water = lagoon(clock, night, boat, buoy, reflection.texture);
      scene.add(water);
      resize();
      onLoad('ready');
    })
    .catch((error) => {
      if (!disposed) {
        console.error('Cannot load the island', error);
        onLoad('failed');
      }
    })
    .then(() => decoder.dispose());

  return {
    focus(place: Focus | null) {
      if ((place === 'walk' || place === 'chat') && pet) framing.track(pet.root.position);
      if (place === 'chat') greet();
      framing.aim(place, true);
      if (!place) projectPins();
      invalidate();
    },
    setKeys(notes: ReadonlySet<number>) {
      const keys = material.uniforms.keys.value as Float32Array;
      keys.fill(0);
      notes.forEach((note) => {
        if (note >= 48 && note < 84) keys[note - 48] = 1;
      });
      invalidate();
    },
    hasPet: () => !!pet,
    speak() {
      pet?.speak();
      invalidate();
    },
    greet,
    music(seconds: number, playing: boolean) {
      pet?.beat(seconds, playing);
    },
    setBeat(value: number) {
      material.uniforms.beat.value = value;
      invalidate();
    },
    setLetter(open: boolean) {
      letterOpen = open;
      invalidate();
    },
    setPaused(value: boolean) {
      paused = value;
      previous = 0;
      invalidate();
    },
    setNight(value: boolean) {
      targetNight = value ? 1 : 0;
      invalidate();
    },
    dispose() {
      disposed = true;
      events.abort();
      window.clearTimeout(greetingTimer);
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect();
      controls.removeEventListener('change', change);
      controls.dispose();
      release(scene);
      material.dispose();
      reflection.dispose();
      renderer.dispose();
    },
  };
}
