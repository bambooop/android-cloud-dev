import * as THREE from 'three';
import type { Avatar, CharacterPose, LocomotionState } from './Avatar';
import { createAnimeFace } from './Face';
import { createAnimeHair } from './Hair';
import { createArm, createLeg, createPleatedSkirt, createSailorJacket, createTorso } from './Outfit';
import { addOutline, createOutlineMaterial, createToonMaterials } from './Toon';

function joint(parent: THREE.Object3D, name: string, height: number) {
  const group = new THREE.Group();
  group.name = name;
  group.position.y = height;
  parent.add(group);
  return group;
}

export function createPlaceholderAvatar(): Avatar {
  const root = new THREE.Group();
  root.name = 'Coastal hero';
  const hips = joint(root, 'Hips', 0.84);
  const spine = joint(hips, 'Spine', 0.07);
  const chest = joint(spine, 'Chest', 0.13);
  const neck = joint(chest, 'Neck', 0.27);
  const head = joint(neck, 'Head', 0.17);
  const jetpackSocket = joint(chest, 'JetpackSocket', 0.14);
  jetpackSocket.position.z = 0.125;

  const materials = createToonMaterials();
  const outline = createOutlineMaterial(0.0032);
  const outlines: THREE.Mesh[] = [];
  const torso = createTorso(materials);
  const skirt = createPleatedSkirt(materials);
  addOutline(torso, outline, outlines);
  addOutline(skirt, outline, outlines);
  hips.add(skirt);
  chest.add(torso, createSailorJacket(materials));
  const limbs = [-1, 1].map(side => {
    const arm = createArm(materials, side), leg = createLeg(materials, side);
    chest.add(arm.shoulder);
    hips.add(leg.hip);
    return { ...arm, ...leg };
  });
  const face = createAnimeFace(materials.skinRamp);
  const hair = createAnimeHair(materials, outline, outlines);
  head.add(face.group, hair.group);

  let previous: LocomotionState | undefined;
  let landingTime = 1, flight = 0, jump = 0, gait = 0, run = 0;
  function update(dt: number, pose: CharacterPose) {
    const { state, simTime: time, walkPhase: phase, speedRatio } = pose;
    if (state === 'land' && previous !== 'land') landingTime = 0;
    const blend = previous && dt > 0 ? 1 - Math.exp(-15 * dt) : 1;
    previous = state;
    landingTime += dt;
    const land = Math.sin(Math.PI * Math.min(1, landingTime / 0.12));
    flight += (Number(state === 'fly') - flight) * blend;
    jump += (Number(state === 'jump') - jump) * blend;
    run += (Number(state === 'run') - run) * blend;
    gait += ((state === 'walk' || state === 'run' ? 0.45 + 0.55 * speedRatio : 0) - gait) * blend;
    const breath = Math.sin(time * Math.PI * 1.8);
    const swing = Math.sin(phase) * gait;
    const stride = swing * (0.32 + 0.14 * run);
    const tuck = jump * (0.76 + 0.18 * Math.tanh(pose.verticalVelocity * 0.5));
    const lean = -0.28 * flight - 0.16 * run - 0.04 * gait * (1 - run) - 0.12 * land - 0.09 * jump;
    spine.rotation.x = lean;
    chest.rotation.y = -0.095 * swing;
    chest.position.y = 0.13 + 0.003 * breath;
    head.rotation.x = -lean * 0.78 + 0.012 * breath;
    head.rotation.y = -0.75 * chest.rotation.y + 0.022 * Math.sin(time * 1.52);
    head.rotation.z = 0.018 * Math.cos(time * 1.1) - 0.025 * swing;
    skirt.rotation.x = -0.025 - 0.09 * run - 0.27 * flight + 0.03 * Math.cos(phase * 2) * gait;
    skirt.rotation.z = 0.048 * swing + 0.022 * flight * Math.sin(time * 5);
    skirt.rotation.y = 0.07 * swing;

    let reach = 0;
    for (const { side, hip, knee, ankle, shoulder, elbow, restAngle } of limbs) {
      const leading = side === 1;
      const lift = gait * Math.max(0, side * Math.cos(phase));
      // A positive hip rotation swings the foot toward -Z. The knee folds toward +Z.
      hip.rotation.x = side * stride + lift * 0.22 + land * 0.39
        + (leading ? 0.75 : -0.17) * tuck - (leading ? 0.14 : 0.52) * flight;
      knee.rotation.x = -lift * (0.58 + run * 0.44) - land * 0.78
        - (leading ? 1.05 : 0.74) * tuck - (leading ? 0.72 : 0.32) * flight;
      hip.rotation.z = side * (0.08 * flight + 0.04 * jump);
      const shin = hip.rotation.x + knee.rotation.x;
      ankle.rotation.x = -shin * (1 - jump - flight) - 0.25 * flight - 0.15 * jump;
      reach = Math.max(reach, 0.378 * Math.cos(hip.rotation.x) + 0.366 * Math.cos(shin));

      shoulder.position.y = 0.218 + breath * 0.002;
      shoulder.rotation.z = restAngle + side * (0.016 * breath + 0.30 * flight + 0.19 * jump);
      shoulder.rotation.x = -0.085 - side * stride * 1.45 - 0.23 * run - 0.54 * flight - 0.38 * side * jump;
      elbow.rotation.x = 0.16 + 0.66 * run + 0.19 * gait + 0.44 * jump - 0.09 * flight;
    }
    // Adjust pelvis height from the longer leg, leaving the root at the ground contact.
    hips.position.y = THREE.MathUtils.lerp(0.096 + reach, 0.84, jump + flight);
    face.setBlink(!pose.disableBlink && time % 4.35 > 4.21);
    hair.update(dt, pose);
  }

  return {
    name: 'Coastal hero', height: 1.65, root, jetpackSocket, update,
    setOutlinesEnabled(enabled) {
      for (const mesh of outlines) mesh.visible = enabled;
    },
    dispose() {
      root.removeFromParent();
      // The controller owns the pack; never dispose it during an avatar swap.
      jetpackSocket.clear();
      face.dispose();
      hair.dispose();
      root.traverse(node => {
        if (node instanceof THREE.Mesh && node.material !== outline) node.geometry.dispose();
      });
      outlines.length = 0;
      outline.dispose();
      materials.dispose();
    },
  };
}
