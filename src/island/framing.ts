import * as THREE from 'three';
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import type { RoomId } from '../design/rooms';

export type Place = RoomId | 'guestbook' | 'coffee' | 'chat';
export type Focus = Place | 'walk';

// World-space focus, horizontal yaw, elevation, and the amount of scenery to keep visible.
const views = {
  chat: { target: [0, 1.59, 2.4], yaw: 0, elevation: 0.51, width: 4.4, height: 3.7 },
  walk: { target: [0, 1.59, 2.4], yaw: -0.055, elevation: 0.63, width: 5.4, height: 5.8 },
  developer: { target: [-0.87, 2.54, -1.43], yaw: -0.08, elevation: 0.47, width: 8.45, height: 6.65 },
  piano: { target: [-5.96, 1.62, -0.16], yaw: 0.3, elevation: 0.54, width: 4.8, height: 3.8 },
  blog: { target: [5.9, 1.64, -1.34], yaw: -0.13, elevation: 0.43, width: 4.25, height: 3.9 },
  ai: { target: [4.27, 1.64, 2.64], yaw: -0.27, elevation: 0.42, width: 5.35, height: 4.12 },
  coffee: { target: [-3.73, 2.01, 3.51], yaw: 0.08, elevation: 0.42, width: 5.63, height: 5.14 },
  guestbook: { target: [0.1, 1.62, 4.51], yaw: -0.05, elevation: 0.36, width: 4.7, height: 3.6 },
};

export function overviewScale(w: number, h: number) {
  return Math.min(w / 20.15, h / (h <= 650 ? 17.5 : 15.95));
}

export function frameIsland(
  canvas: HTMLCanvasElement,
  camera: THREE.OrthographicCamera,
  controls: OrbitControls,
) {
  let place: Focus | null = null;
  const orbit = () => new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
  let home = orbit();
  const initialTarget = controls.target.clone();
  const tracking = new THREE.Vector3().fromArray(views.walk.target),
    shift = new THREE.Vector3();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let move: ((delta: number) => boolean) | undefined;

  function track(p: THREE.Vector3) {
    tracking.copy(p);
    tracking.y += 0.93;
  }

  function aim(next: Focus | null, animate: boolean) {
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    if (!width || !height) return;
    const from = orbit();
    if (!place && next) home = from.clone();
    place = next;
    const view = next && views[next];
    const panel = canvas.parentElement!.querySelector<HTMLElement>('.island-panel');
    const sheet = panel && panel.offsetWidth > width * 0.74;
    const roomWidth = panel && !sheet ? panel.offsetLeft : width;
    const roomHeight = panel && sheet ? panel.offsetTop : height;
    const bar = canvas.parentElement!.querySelector<HTMLElement>('.island-top')!.getBoundingClientRect().bottom;
    const available = Math.max(100, roomHeight - bar - (sheet ? 0 : Math.min(98, height * 0.16)));
    const scale = view
      ? Math.min(roomWidth / view.width, available / view.height)
      : overviewScale(width, height);
    const x = roomWidth * 0.5;
    const y = view ? bar + available * 0.5 : height * (width <= height ? 0.5 : 0.49);
    const start = controls.target.clone();
    const target =
      next === 'walk' || next === 'chat'
        ? tracking
        : view
          ? new THREE.Vector3().fromArray(view.target)
          : initialTarget;
    const yaw = (view?.yaw ?? home.theta) - from.theta;
    const arc = Math.atan2(Math.sin(yaw), Math.cos(yaw));
    const phi = view ? Math.PI / 2 - view.elevation : home.phi;
    const old = [camera.left, camera.right, camera.top, camera.bottom];
    const nextBounds = [-x / scale, (width - x) / scale, y / scale, (y - height) / scale];
    let elapsed = 0;
    move = (delta) => {
      elapsed += delta;
      const t = animate && !reduced.matches ? THREE.MathUtils.smootherstep(elapsed, 0, 0.72) : 1;
      controls.target.lerpVectors(start, target, t);
      camera.position
        .setFromSphericalCoords(from.radius, from.phi + (phi - from.phi) * t, from.theta + arc * t)
        .add(controls.target);
      [camera.left, camera.right, camera.top, camera.bottom] = nextBounds.map(
        (n, i) => old[i] + (n - old[i]) * t,
      );
      camera.updateProjectionMatrix();
      controls.update();
      return t < 1;
    };
    if (!move(0)) move = undefined;
    controls.enabled = !move;
  }
  return {
    get current() {
      return place;
    },
    aim,
    track,
    resize() {
      if (!place) home = orbit();
      aim(place, false);
    },
    step(delta: number, petPosition?: THREE.Vector3) {
      if (petPosition) {
        track(petPosition);
        if (!move && place === 'walk') {
          // Translate camera and orbit centre together so user rotation is preserved.
          shift.subVectors(tracking, controls.target).multiplyScalar(1 - Math.exp(-delta * 7));
          camera.position.add(shift);
          controls.target.add(shift);
        }
      }
      if (!move) return false;
      if (move(delta)) return true;
      controls.enabled = true;
      move = undefined;
      return false;
    },
  };
}
