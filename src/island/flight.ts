import * as THREE from 'three';

// The gull looks along +Z. Each forewing has a second joint at the wrist.
export function gulls(model: THREE.Group) {
  const lookout = model.getObjectByName('IslandPerchHead')!;
  const body = model.getObjectByName('IslandGull')!;
  for (const side of ['Left', 'Right']) {
    const wing = model.getObjectByName('Island' + side + 'Wing')!;
    wing.attach(model.getObjectByName('Island' + side + 'Tip')!);
    body.attach(wing);
  }
  const flock = [body, body.clone(), body.clone()].map((bird, i) => {
    bird.scale.setScalar([0.74, 0.55, 0.59][i]);
    model.add(bird);
    const wings = bird.children.map((wing) => ({
      wing,
      wrist: wing.children[0],
      side: Math.sign(wing.position.x),
    }));
    return { bird, wings };
  });

  return (time: number, portrait: boolean) => {
    // The fourth bird stays planted on the post and glances down toward the waves.
    const glance = THREE.MathUtils.smoothstep(Math.sin(time * 1.18), 0.1, 0.94);
    lookout.rotation.set(0.24 * glance, -0.72 * glance + 0.08 * Math.sin(time * 2), 0.15 * glance);
    flock.forEach(({ bird, wings }, i) => {
      // A pair banks around the eastern trees, a lone gull circles to the west.
      const direction = i === 2 ? -1 : 1;
      const angle = time * (i === 2 ? 0.32 : 0.39) + (i === 1 ? -0.7 : i === 2 ? -2.27 : -1.32);
      const rx = portrait ? 2.02 : 2.31;
      const rz = portrait ? 2.74 : 1.93;
      const cx = portrait ? 5.95 : 7.22;
      const cz = portrait ? -11.83 : -7.03;
      const flap = time * (i === 0 ? 11.9 : 13.6) + i * 2.2;
      const effort = THREE.MathUtils.smoothstep(Math.sin(time * 1.41 + i * 2.1), -0.63, 0.25);
      const lift = Math.sin(angle * 2 + i) * 0.34 - Math.sin(flap) * 0.046 * effort;
      bird.position.set(
        direction * (cx + rx * Math.sin(angle)),
        3.94 - 0.23 * i + lift,
        cz + rz * Math.cos(angle),
      );
      const yaw = Math.atan2(direction * rx * Math.cos(angle), -rz * Math.sin(angle));
      bird.rotation.set(
        -0.12 * Math.cos(angle * 2 + i),
        yaw,
        direction * (0.2 + 0.16 * Math.sin(angle)),
        'YXZ',
      );
      for (const { wing, wrist, side } of wings) {
        wing.rotation.z = side * (-0.26 + effort * 0.61 * Math.sin(flap));
        wrist.rotation.z = side * (0.36 + effort * (0.31 * Math.sin(flap - 0.95) - 0.13));
        wrist.rotation.y = side * 0.16 * effort * (1 + Math.cos(flap));
      }
    });
  };
}
