import * as T from "three";

// Batch static fittings by wall and floor so rear views can cut the wall away.
export function bay(world: T.Scene, camera: T.Camera) {
  const room = new T.Group(),
    wall = new T.Group();
  world.add(room);
  room.add(wall);
  const box = new T.BoxGeometry(),
    cyl = new T.CylinderGeometry(0.5, 0.5, 1, 16);
  const surface = new T.MeshStandardMaterial({
    roughness: 0.65,
    metalness: 0.16,
  });
  const steel = 0x71869e,
    dark = 0x172637,
    white = 0xc4d4df,
    gold = 0xffb528,
    teal = 0x22d8c4;
  const items: { matrix: T.Matrix4; color: T.Color; back: boolean }[] = [];
  function block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    back = false,
    angle = 0,
  ) {
    const o = new T.Object3D();
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.rotation.y = angle;
    o.updateMatrix();
    items.push({ matrix: o.matrix, color: new T.Color(c), back });
  }
  block(0, 1.85, -3.4, 14, 3.7, 0.12, 0x394d65, true);
  for (let x = -6; x <= 6; x += 2) {
    block(x, 2.35, -3.31, 1.78, 1.48, 0.06, 0x638fa9, true);
    block(x, 2.35, -3.26, 0.055, 1.5, 0.06, dark, true);
    block(x, 2.35, -3.26, 1.8, 0.06, 0.06, dark, true);
    block(x, 3.48, -3.1, 1.45, 0.067, 0.23, 0xe0ffff, true);
    block(x, 1.85, -3.25, 0.11, 3.7, 0.17, steel, true);
  }
  for (let i = -1; i <= 1; i++)
    block(i * 6.8, 1.9, -3.2, 0.18, 3.8, 0.28, dark, true);
  for (const y of [0.65, 0.96])
    block(0, y, -3.15, 13.7, 0.095, 0.1, y < 0.8 ? teal : steel, true);
  block(-1, 2.95, -1.68, 0.12, 0.12, 2.46, teal);
  block(-1, 2, -2.9, 0.12, 1.96, 0.12, teal);
  for (let i = -5; i <= 4; i++) {
    block(i, 0.41, -1.44, 0.055, 0.82, 0.055, gold);
    for (const y of [0.34, 0.78])
      block(i + 0.5, y, -1.44, 1, 0.042, 0.042, gold);
  }
  block(-5.7, 0.92, -0.45, 1.12, 1.84, 0.68, white);
  block(-5.7, 1.23, -0.09, 0.85, 0.56, 0.06, dark);
  for (let j = 0; j < 4; j++) {
    block(
      -5.92 + j * 0.14,
      1.12 + j * 0.044,
      -0.05,
      0.085,
      0.13 + j * 0.085,
      0.02,
      teal,
    );
    block(
      -5.94 + j * 0.17,
      0.82,
      -0.06,
      0.092,
      0.092,
      0.05,
      [teal, gold, steel, 0xe64e4e][j],
    );
    block(-5.7, 0.22 + j * 0.08, -0.084, 0.72, 0.028, 0.06, dark);
  }
  block(0, 0.009, 2.46, 13, 0.012, 0.91, 0x185052);
  for (const z of [2, 2.92]) block(0, 0.022, z, 13, 0.012, 0.04, white);
  for (let i = -6; i <= 6; i += 3)
    for (const j of [-1, 1])
      block(
        i,
        0.025,
        2.46 + j * 0.1,
        0.34,
        0.012,
        0.055,
        white,
        false,
        j * 0.62,
      );
  for (const x of [-5.6, 5.55]) {
    block(x, 0.025, 1.58, 2, 0.02, 0.28, dark);
    for (let j = -4; j <= 4; j++)
      block(x + j * 0.2, 0.04, 1.58, 0.105, 0.02, 0.29, gold, false, 0.45);
  }
  for (const x of [4.6, 5.8]) {
    block(x, 0.1, -2.23, 1.1, 0.18, 1.04, 0xad764b);
    for (const z of [-2.48, -1.98])
      for (let j = 0; j < (x > 5 ? 3 : 2); j++) {
        block(x, 0.385 + j * 0.41, z, 0.98, 0.39, 0.47, 0xce9555);
        block(x, 0.39 + j * 0.41, z, 0.13, 0.395, 0.475, 0xf8ce89);
      }
  }
  const batches = [false, true].map((back) => {
    const group = items.filter((o) => o.back === back);
    const mesh = new T.InstancedMesh(box, surface, group.length);
    group.forEach((o, i) => {
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, o.color);
    });
    (back ? wall : room).add(mesh);
    return mesh;
  });
  const materials = new Map<number, T.MeshStandardMaterial>();
  function piece(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    geo: T.BufferGeometry = box,
  ) {
    if (!materials.has(c))
      materials.set(c, new T.MeshStandardMaterial({ color: c }));
    const mesh = new T.Mesh(geo, materials.get(c));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    room.add(mesh);
    return mesh;
  }
  piece(5.78, 0.51, -0.65, 0.7, 1.02, 0.7, dark, cyl);
  piece(5.78, 1.07, -0.65, 0.51, 0.18, 0.51, gold, cyl);
  piece(5.58, 0.49, 0.91, 0.74, 0.98, 0.65, steel);
  piece(5.58, 1, 0.91, 0.86, 0.12, 0.78, dark);
  const links = [gold, gold, dark].map((c) => piece(0, 0, 0, 0.17, 1, 0.17, c));
  const joint = piece(0, 0, 0, 0.32, 0.32, 0.32, dark, cyl);
  const gripper = piece(0, 0, 0, 0.36, 0.12, 0.31, gold);
  const bottle = piece(0, 0, 0, 0.35, 0.55, 0.35, teal, cyl),
    cap = piece(0, 0, 0, 0.2, 0.15, 0.2, 0x478aff, cyl);
  const up = new T.Vector3(0, 1, 0);
  function connect(mesh: T.Mesh, a: T.Vector3, b: T.Vector3) {
    const dir = b.clone().sub(a);
    mesh.scale.y = dir.length();
    mesh.position.lerpVectors(a, b, 0.5);
    mesh.quaternion.setFromUnitVectors(up, dir.normalize());
  }
  // One transfer per indexed cycle. The outfeed removes each bottle at release.
  function frame(phase: number, accepted: boolean) {
    const t = (phase + 0.25) % 1;
    const f = t < 0.55 ? t / 0.55 : 1 - (t - 0.55) / 0.45;
    const u = (1 - Math.cos(Math.PI * f)) / 2;
    const target = new T.Vector3(
      4.5 + u * 1.08,
      1.9 + 0.56 * Math.sin(Math.PI * f),
      u * 0.91,
    );
    const base = new T.Vector3(5.78, 1.15, -0.65);
    const wrist = target.clone();
    wrist.y += 0.2;
    const delta = wrist.clone().sub(base);
    const normal = up
      .clone()
      .addScaledVector(delta, -delta.y / delta.lengthSq())
      .normalize();
    joint.position
      .lerpVectors(base, wrist, 0.5)
      .addScaledVector(
        normal,
        Math.sqrt(Math.max(0, 1.32 ** 2 - delta.lengthSq() / 4)),
      );
    connect(links[0], base, joint.position);
    connect(links[1], joint.position, wrist);
    connect(links[2], wrist, target);
    gripper.position.copy(target);
    bottle.position.copy(target);
    bottle.position.y -= 0.54;
    cap.position.copy(target);
    cap.position.y -= 0.19;
    bottle.visible = cap.visible = accepted && t < 0.55;
  }
  const tags = [-4, -1, 2].map((x, i) => {
    const el = document.createElement("canvas");
    el.width = 192;
    el.height = 56;
    const ctx = el.getContext("2d")!;
    ctx.fillStyle = "#0c2238";
    ctx.fillRect(0, 0, 192, 56);
    ctx.fillStyle = "#dffaff";
    ctx.font = "bold 26px Arial";
    ctx.textAlign = "center";
    ctx.fillText(["01  DRIVE", "02  FILL", "03  CAP"][i], 96, 37);
    const map = new T.CanvasTexture(el);
    map.colorSpace = T.SRGBColorSpace;
    const tag = new T.Sprite(new T.SpriteMaterial({ map, depthTest: false }));
    tag.scale.set(1.36, 0.397, 1);
    tag.position.set(x, i ? 3.56 : 1.98, 0);
    tag.renderOrder = 5;
    world.add(tag);
    return tag;
  });
  return {
    frame,
    room,
    tags,
    cut() {
      const direction = camera.getWorldDirection(new T.Vector3());
      const facing = T.MathUtils.smoothstep(-direction.z, 0.02, 0.28);
      wall.scale.y = Math.max(0.001, facing);
      wall.visible = facing > 0;
      const above = T.MathUtils.smoothstep(-direction.y, 0.55, 0.97);
      for (const tag of tags) tag.position.z = -1.82 * above;
    },
    dispose() {
      world.remove(room, ...tags);
      for (const tag of tags) {
        tag.material.map?.dispose();
        tag.material.dispose();
      }
      for (const o of [box, cyl, surface, ...materials.values(), ...batches])
        o.dispose();
    },
  };
}
