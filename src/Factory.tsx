import { ArrowUpRight } from "lucide-react";
import type { Result } from "./simulation";
import { bay } from "./Bay";
import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { stations } from "./simulation";

function scene(host: HTMLDivElement, select: (n: number) => void) {
  const renderer = new T.WebGLRenderer({
    antialias: true,
    powerPreference: "low-power",
  });
  const canvas = renderer.domElement;
  host.append(canvas);
  const world = new T.Scene();
  world.background = new T.Color(0x0b1725);
  const cam = new T.OrthographicCamera(-6, 6, 4, -4, 0.1, 100);
  const controls = new OrbitControls(cam, canvas);
  controls.minZoom = 0.55;
  controls.maxZoom = 4;
  controls.maxPolarAngle = 1.49;
  const shop = bay(world, cam);
  const draw = () => {
    shop.cut();
    renderer.render(world, cam);
  };
  let animation = 0;
  function cancelMove() {
    cancelAnimationFrame(animation);
    animation = 0;
  }
  controls.addEventListener("start", cancelMove);
  function home(mode = 0, instant = false) {
    cancelMove();
    const from = controls.target.clone();
    const to = new T.Vector3(0, 1.68, 0);
    const a = new T.Spherical().setFromVector3(cam.position.clone().sub(from));
    const destination = new T.Vector3().fromArray(
      [
        [4, 6, 14],
        [0, 16, 0.01],
        [0, 2.1, 15],
        [-3, 3.6, 10],
      ][mode],
    );
    const b = new T.Spherical().setFromVector3(destination.sub(to));
    // Follow the short arc, including after an orbit through +/- pi.
    const delta = Math.atan2(
      Math.sin(b.theta - a.theta),
      Math.cos(b.theta - a.theta),
    );
    const z = cam.zoom,
      end = [1, 0.87, 1.08, 1.45][mode];
    const duration =
      instant || matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 0
        : 900;
    const start = performance.now();
    function move(now: number) {
      const t = duration
        ? T.MathUtils.clamp((now - start) / duration, 0, 1)
        : 1;
      const k = t * t * (3 - 2 * t);
      controls.target.lerpVectors(from, to, k);
      cam.position
        .setFromSphericalCoords(
          T.MathUtils.lerp(a.radius, b.radius, k),
          T.MathUtils.lerp(a.phi, b.phi, k),
          a.theta + delta * k,
        )
        .add(controls.target);
      cam.zoom = T.MathUtils.lerp(z, end, k);
      cam.updateProjectionMatrix();
      controls.update();
      if (t < 1) animation = requestAnimationFrame(move);
      else {
        animation = 0;
        draw();
      }
    }
    move(start);
  }
  const light = new T.DirectionalLight(0xfffaff, 2.1);
  light.position.set(-3, 8, 4);
  world.add(light, new T.HemisphereLight(0xdbeeff, 0x577899, 1.85));
  const steel = 0x87a2b9,
    navy = 0x21354a,
    aqua = 0x16d8bc,
    blue = 0x478aff,
    amber = 0xffb64c;
  const cube = new T.BoxGeometry(),
    round = new T.CylinderGeometry(0.5, 0.5, 1, 16);
  const mats = new Map<number, T.MeshStandardMaterial>();
  let station = -1;
  function part(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    geo: T.BufferGeometry = cube,
    parent: T.Object3D = world,
  ) {
    if (!mats.has(c))
      mats.set(
        c,
        new T.MeshStandardMaterial({
          color: c,
          metalness: 0.18,
          roughness: 0.45,
        }),
      );
    const mesh = new T.Mesh(geo, mats.get(c));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.userData.station = station;
    parent.add(mesh);
    return mesh;
  }
  part(0, -0.1, 0, 14, 0.18, 7, 0x223449);
  const grid = new T.GridHelper(14, 28, 0x466078, 0x314961);
  grid.scale.z = 0.5;
  world.add(grid);
  for (const z of [-1.5, 1.5]) part(0, 0.01, z, 11, 0.012, 0.055, amber);
  part(0, 0.012, 0, 9.6, 0.015, 1.35, 0x101d2a);
  station = 0;
  for (const z of [-0.43, 0.43]) {
    part(0, 0.89, z, 9.3, 0.26, 0.09, steel);
    part(0, 0.89, z * 1.12, 9, 0.085, 0.02, navy);
    for (const x of [-4, -1, 2, 4]) {
      part(x, 0.45, z, 0.12, 0.9, 0.12, steel);
      part(x, 0.06, z, 0.28, 0.1, 0.25, navy);
    }
  }
  part(0, 1, 0, 9.2, 0.13, 0.77, 0x192432);
  const slats = Array.from({ length: 36 }, (_, i) =>
    part(i / 4 - 4.5, 1.067, 0, 0.025, 0.012, 0.73, 0x637d91),
  );
  const wheels = [-4.45, 4.45].map((x) => {
    const hub = part(x, 0.9, 0, 0.35, 1, 0.35, navy, round);
    hub.rotation.x = Math.PI / 2;
    return part(x, 0.9, 0.515, 0.24, 0.04, 0.02, amber);
  });
  part(-4, 0.65, 0.67, 0.74, 0.47, 0.44, blue);
  for (let i = 0; i < 6; i++)
    part(-4.26 + i * 0.1, 0.65, 0.9, 0.04, 0.31, 0.04, navy);
  const heads: T.Mesh[] = [],
    lamps: T.Mesh[] = [];
  for (const [i, x] of [-1, 2].entries()) {
    station = i + 1;
    const accent = i ? blue : aqua;
    part(x, 1.3, -0.68, 0.62, 2.6, 0.42, steel);
    part(x, 1.5, -0.45, 0.32, 1.8, 0.06, navy);
    part(x, 2.42, -0.24, 1.03, 0.45, 1.43, navy);
    part(x, 2.45, 0.489, 1.04, 0.29, 0.04, accent);
    for (let j = 0; j < 4; j++)
      part(x - 0.36 + j * 0.08, 2.45, 0.52, 0.033, 0.16, 0.02, navy);
    lamps.push(part(x + 0.34, 2.45, 0.52, 0.1, 0.1, 0.04, 0x16d8bd));
    part(x, 2.16, 0, 0.15, 0.36, 0.15, steel, round);
    heads.push(
      part(x, 2.03, 0, i ? 0.29 : 0.12, 0.24, i ? 0.29 : 0.12, accent, round),
    );
    if (!i) {
      part(x, 2.91, -0.3, 0.68, 0.5, 0.68, steel, round);
      part(x, 2.93, -0.3, 0.7, 0.27, 0.7, aqua, round);
    } else
      for (let j = 0; j < 6; j++)
        part(x, 2.68 + j * 0.065, 0, 0.28, 0.05, 0.28, blue, round);
  }
  const stream = part(-1, 1.6, 0, 0.045, 0.3, 0.045, aqua, round);
  station = -1;
  const glass = 0xa6e4ff;
  const shoulder = new T.CylinderGeometry(0.08, 0.18, 0.12, 16);
  const bottles = Array.from({ length: 10 }, (_, j) => {
    const group = new T.Group();
    world.add(group);
    part(0, 0.24, 0, 0.36, 0.48, 0.36, glass, round, group);
    part(0, 0.54, 0, 1, 1, 1, glass, shoulder, group);
    part(0, 0.66, 0, 0.16, 0.12, 0.16, glass, round, group);
    const liquid = part(0, 0.22, 0, 0.32, 0.44, 0.32, aqua, round, group);
    const cap = part(0, 0.73, 0, 0.21, 0.08, 0.21, blue, round, group);
    return { group, liquid, cap, i: j - 1 };
  });
  Object.assign(mats.get(glass)!, {
    transparent: true,
    opacity: 0.31,
    depthWrite: false,
  });
  const highlight = part(0, 0.03, 0, 1.48, 0.02, 2.2, 0x126b70);
  part(4, 0.53, 1.12, 0.74, 1, 0.94, 0x642e42);
  part(4, 1.04, 1.12, 0.77, 0.06, 0.96, 0xfd7757);
  part(4, 1.2, -0.68, 0.52, 0.31, 0.35, navy);
  const gate = part(4, 1.28, -0.28, 0.37, 0.27, 0.08, 0xff9950);
  const lamp = part(4, 1.44, -0.68, 0.21, 0.12, 0.21, 0xff7755, round);
  const beacons = [-4, -1, 2, 4.8].map((x) =>
    part(x, 3.4, 0, 0.35, 0.23, 0.35, 0xff354d, round),
  );
  function frame(
    qc: Result,
    upcoming: Result,
    previous: Result,
    capProgress: number,
    phase: number,
    id: number,
    running: boolean,
    alarms: number,
  ) {
    beacons.forEach((b, i) => (b.visible = !!(alarms & (1 << i))));
    const u = phase % 1,
      travel = (1 - Math.cos(Math.PI * Math.max(0, 2 * u - 1))) / 2;
    const fill = Math.min(1, Math.max(0, (u - 0.08) / 0.32));
    const down = Math.sin(Math.PI * Math.min(1, 2 * u));
    const bad = qc !== "Pass";
    const push = bad ? Math.min(1, Math.max(0, (u - 0.17) / 0.29)) : 0;
    gate.position.z =
      -0.28 + push * 1.12 * Math.min(1, Math.max(0, (0.75 - u) / 0.25));
    (lamp.material as T.MeshStandardMaterial).color.setHex(
      bad ? 0xff5544 : 0x39eaba,
    );
    shop.frame(phase, (u >= 0.75 ? qc : previous) === "Pass" && phase >= 0.75);
    shop.tags.forEach((tag, i) =>
      tag.material.color.setHex(
        alarms & (1 << i) ? 0xff4455 : id === i ? 0x51ffda : 0xffffff,
      ),
    );
    highlight.position.x = [-4, -1, 2][id];
    heads.forEach(
      (h, i) =>
        (h.position.y =
          2.03 - (i ? Math.sin(Math.PI * capProgress) * 0.085 : down * 0.06)),
    );
    lamps.forEach((l) =>
      (l.material as T.MeshStandardMaterial).color.setHex(
        running ? aqua : amber,
      ),
    );
    stream.visible = fill > 0 && fill < 1;
    stream.scale.y = 0.84 - 0.06 * down - 0.44 * fill;
    stream.position.y = 1.075 + 0.44 * fill + stream.scale.y / 2;
    slats.forEach((m, j) => (m.position.x = ((j / 4 + travel) % 9) - 4.5));
    wheels.forEach(
      (w) => (w.rotation.z = -(Math.floor(phase) + travel) / 0.175),
    );
    for (const { group, liquid, cap, i } of bottles) {
      const x = i - 4 + travel;
      const fault = i === 8 ? qc : i === 7 ? upcoming : "Pass";
      group.position.set(
        i === 8 && bad ? 4 : x,
        1.075,
        i === 8 ? push * 1.12 : 0,
      );
      group.visible = Math.abs(x) < 4.5;
      liquid.scale.y =
        (fault === "Underfill" ? 0.44 * 0.84 : 0.44) *
        (i < 3 ? 0 : i === 3 ? fill : 1);
      liquid.visible = liquid.scale.y > 0;
      liquid.position.y = 0.01 + liquid.scale.y / 2;
      cap.visible =
        (fault !== "Missing cap" && i > 6) || (i === 6 && capProgress >= 0.5);
    }
    draw();
  }
  function resize() {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const a = Math.max(7.4, (3.58 * w) / h);
    Object.assign(cam, {
      left: -a,
      right: a,
      top: (a * h) / w,
      bottom: (-a * h) / w,
    });
    cam.updateProjectionMatrix();
    draw();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  home(0, true);
  controls.addEventListener("change", draw);
  let start = [0, 0];
  canvas.onpointerdown = (e) => {
    start = [e.clientX, e.clientY];
  };
  canvas.onclick = (e) => {
    if (Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 5) return;
    const b = canvas.getBoundingClientRect(),
      ray = new T.Raycaster();
    ray.setFromCamera(
      new T.Vector2(
        (2 * (e.clientX - b.left)) / b.width - 1,
        1 - (2 * (e.clientY - b.top)) / b.height,
      ),
      cam,
    );
    const hit = ray
      .intersectObjects(world.children, false)
      .find((h) => h.object.userData.station >= 0);
    if (hit) select(hit.object.userData.station);
  };
  return {
    options(detail: boolean, labels: boolean) {
      shop.room.visible = true;
      shop.tags.forEach((t) => (t.visible = labels));
      renderer.setPixelRatio(detail ? Math.min(1.4, devicePixelRatio) : 1);
      resize();
    },
    home,
    frame,
    dispose() {
      cancelMove();
      controls.removeEventListener("start", cancelMove);
      controls.removeEventListener("change", draw);
      observer.disconnect();
      controls.dispose();
      grid.dispose();
      shop.dispose();
      for (const g of [cube, shoulder, round, ...mats.values()]) g.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
export default function Factory({
  visible,
  qc,
  upcoming,
  previous,
  capProgress,
  phase,
  id,
  choose,
  running,
  alarms,
}: {
  visible: boolean;
  qc: Result;
  upcoming: Result;
  previous: Result;
  capProgress: number;
  phase: number;
  id: number;
  choose: (n: number) => void;
  running: boolean;
  alarms: number;
}) {
  const host = useRef<HTMLDivElement>(null),
    view = useRef<ReturnType<typeof scene> | null>(null);
  const [detail, setDetail] = useState(true),
    [labels, setLabels] = useState(true);
  const [error, fail] = useState(false);
  useEffect(() => {
    try {
      view.current = scene(host.current!, choose);
    } catch {
      const frame = requestAnimationFrame(() => fail(true));
      return () => cancelAnimationFrame(frame);
    }
    return () => {
      view.current?.dispose();
      view.current = null;
    };
  }, [choose]);
  useEffect(() => {
    view.current?.options(detail, labels);
  }, [detail, labels, choose]);
  useEffect(() => {
    if (!visible) return;
    view.current?.frame(
      qc,
      upcoming,
      previous,
      capProgress,
      phase,
      id,
      running,
      alarms,
    );
  }, [
    visible,
    qc,
    upcoming,
    previous,
    capProgress,
    phase,
    id,
    running,
    alarms,
  ]);
  return (
    <article id="machines">
      <div className="row presets">
        <h2>3D bottling bay</h2>
        <a className="openTwin" href="#twin">
          Open digital twin <ArrowUpRight />
        </a>
        <div className="group presets">
          {["Top", "Front", "Operator"].map((n, i) => (
            <button key={n} onClick={() => view.current?.home(i + 1)}>
              {n}
            </button>
          ))}
          <button onClick={() => view.current?.home()}>Home view</button>
        </div>
      </div>
      {error ? (
        <p>3D unavailable. Select 2D to continue.</p>
      ) : (
        <>
          <div className="viewport" ref={host} />
          <div className="group presets">
            <button aria-pressed={detail} onClick={() => setDetail(!detail)}>
              {detail ? "Use Lite" : "Use Full"}
            </button>
            <button onClick={() => setLabels(!labels)}>
              {labels ? "Hide labels" : "Show labels"}
            </button>
            <small>
              {detail ? "Robot transfer · schematic" : "Lite · 1× resolution"}
            </small>
          </div>
          <p>
            Drag to orbit · Scroll to zoom · Right-drag to pan · Click a machine
          </p>
        </>
      )}
      <div className="tabs">
        {stations.map((n, i) => (
          <button key={n} aria-pressed={id === i} onClick={() => choose(i)}>
            {n}
          </button>
        ))}
      </div>
    </article>
  );
}
