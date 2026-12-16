import * as THREE from 'three';

// Hinge the envelope at the slot, in the Blender mailbox's local coordinates.
export function makeLetter() {
  const post = new THREE.Group();
  post.position.set(6.07, 0.628, -1.53);
  post.rotation.y = -0.41;
  const envelope = new THREE.Group();
  envelope.position.set(0, 1.712, 0.52);
  envelope.rotation.x = -1.04;
  post.add(envelope);
  const paper = new THREE.MeshBasicMaterial({ color: 0xfff5dd, side: THREE.DoubleSide });
  const seam = new THREE.MeshBasicMaterial({ color: 0xad754c });
  const seal = new THREE.MeshBasicMaterial({ color: 0xe4422b });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.53, 0.33, 0.013), paper);
  body.position.y = -0.165;
  envelope.add(body);
  for (const sign of [-1, 1]) {
    const fold = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.009, 0.008), seam);
    fold.position.set(sign * 0.13, -0.11, 0.009);
    fold.rotation.z = sign * 0.63;
    envelope.add(fold);
  }
  const stamp = new THREE.Mesh(new THREE.CircleGeometry(0.041, 20), seal);
  stamp.position.set(0, -0.196, 0.016);
  envelope.add(stamp);
  post.visible = false;
  return { post, envelope };
}
