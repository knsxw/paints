import * as THREE from "three";
import { prints, SHEET, crop } from "./data.js";
export function createGallery(host, hooks) {
  const small = matchMedia(
    "(max-width: 819px), (orientation: portrait) and (max-width: 1100px), (orientation: landscape) and (max-height: 500px)",
  );
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true });
  } catch {
    host.innerHTML =
      '<p class="fallback">Your browser cannot display the 3D room. Choose List to explore all nine prints.</p>';
    return { setEnabled() {}, step() {}, back() {}, focusIndex() {} };
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  host.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#FFF9EC");
  scene.fog = new THREE.Fog("#FFF9EC", 10, 46);
  const camera = new THREE.PerspectiveCamera(
    56,
    innerWidth / innerHeight,
    0.05,
    100,
  );
  scene.add(
    new THREE.HemisphereLight(0xfffdf6, 0xe9cfa6, 1.55),
    new THREE.AmbientLight(0xfff6e6, 0.55),
  );
  const R = 18,
    RI = 12.2,
    H = 6.2,
    PW = 1.36,
    PH = (PW * 763) / 567,
    PY = 1.95,
    STEP = (Math.PI * 2) / 36;
  const portrait = () => small.matches && innerHeight > innerWidth;
  const offset = () => 0.14 + (portrait() ? 0.9 * STEP : 0);
  const walk = (th) => ({
    th,
    r: portrait() ? 15.4 : 15.6,
    yaw: portrait() ? -0.42 : -0.3,
    y: portrait() ? 1.9 : 1.92,
    pitch: portrait() ? -0.1 : -0.12,
  });
  let pose = walk(offset() + 0.16),
    target = offset(),
    focused = null,
    glide = null,
    enabled = true,
    started = false,
    down = null,
    previous = performance.now();
  pose.r -= 0.35;
  function texture(w, h, draw) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext("2d"), w, h);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  function gradient(stops) {
    return texture(4, 256, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      stops.forEach(([p, color]) => g.addColorStop(p, color));
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    });
  }
  function mesh(geometry, material, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial(material));
    m.position.set(x, y, z);
    scene.add(m);
    return m;
  }
  mesh(
    new THREE.CylinderGeometry(R, R, H, 160, 1, true),
    {
      side: THREE.BackSide,
      map: gradient([
        [0, "#F5EBD8"],
        [0.2, "#FBF3E3"],
        [0.6, "#FBF3E3"],
        [0.86, "#F8EDD9"],
        [1, "#EFDFC4"],
      ]),
    },
    0,
    H / 2,
  );
  mesh(
    new THREE.CylinderGeometry(RI, RI, H, 120, 1, true),
    {
      map: gradient([
        [0, "#F7EEDD"],
        [0.3, "#FFFAF0"],
        [0.8, "#FDF5E6"],
        [1, "#F1E1C6"],
      ]),
    },
    0,
    H / 2,
  );
  const floor = mesh(new THREE.CircleGeometry(R, 160), {
    map: texture(1024, 1024, (c, w) => {
      const g = c.createRadialGradient(512, 512, (512 * RI) / R, 512, 512, 512);
      g.addColorStop(0, "#EDD6B0");
      g.addColorStop(0.55, "#F3E1C3");
      g.addColorStop(1, "#EFDAB8");
      c.fillStyle = g;
      c.fillRect(0, 0, w, w);
    }),
  });
  floor.rotation.x = -Math.PI / 2;
  const ceiling = mesh(
    new THREE.CircleGeometry(R, 160),
    { color: "#FAF1E0", side: THREE.BackSide },
    0,
    H,
  );
  ceiling.rotation.x = -Math.PI / 2;
  const radial = (color, stop) =>
    texture(256, 256, (c) => {
      const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, color);
      g.addColorStop(stop, color);
      g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, 256, 256);
    });
  const halo = radial("rgba(255,255,255,.95)", 0.35),
    shadow = radial("rgba(120,90,50,.28)", 0.25);
  const hitPlanes = [],
    labels = [];
  let sheet;
  const loaded = new Promise((resolve) => {
    sheet = new THREE.TextureLoader()
      .setCrossOrigin("anonymous")
      .load(SHEET, resolve, undefined, () => {
        const notice = document.createElement("div");
        notice.className = "asset-error";
        notice.textContent =
          "Artwork could not load. Check your connection and refresh.";
        host.append(notice);
        resolve();
      });
  });
  sheet.colorSpace = THREE.SRGBColorSpace;
  sheet.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const maps = prints.map((p, i) => {
    const t = sheet.clone(),
      c = crop(i);
    t.repeat.set(c.w / 1744, c.h / 2336);
    t.offset.set(c.x / 1744, 1 - (c.y + c.h) / 2336);
    return t;
  });
  function frame(i, angle, outer) {
    const group = new THREE.Group(),
      radius = outer ? 17.98 : 12.22;
    group.position.set(radius * Math.cos(angle), 0, radius * Math.sin(angle));
    group.lookAt(
      outer
        ? new THREE.Vector3(0, 0, 0)
        : group.position.clone().multiplyScalar(2),
    );
    scene.add(group);
    function add(geo, mat, x, y, z) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial(mat));
      m.position.set(x, y, z);
      group.add(m);
      return m;
    }
    add(
      new THREE.PlaneGeometry(PW * 2.1, PH * 1.75),
      { map: halo, transparent: true, depthWrite: false },
      0,
      PY + 0.05,
      0.005,
    );
    add(
      new THREE.PlaneGeometry(PW * 1.25, PH * 1.18),
      { map: shadow, transparent: true, depthWrite: false },
      0.05,
      PY - 0.06,
      0.01,
    );
    add(
      new THREE.BoxGeometry(PW + 0.07, PH + 0.07, 0.06),
      { color: "#D3AA72" },
      0,
      PY,
      0.045,
    );
    const plane = add(
      new THREE.PlaneGeometry(PW, PH),
      { map: maps[i] },
      0,
      PY,
      0.077,
    );
    plane.userData = { id: i, angle, outer };
    hitPlanes.push(plane);
    labels.push({ group, i });
  }
  for (let s = 0; s < 36; s++) frame(s % 9, s * STEP, true);
  for (let k = 0; k < 24; k++)
    frame((k + 4) % 9, ((k + 0.5) * Math.PI * 2) / 24, false);
  Promise.all([
    document.fonts.load("500 58px Newsreader"),
    document.fonts.load("italic 400 54px Newsreader"),
    document.fonts.load('400 30px "DM Mono"'),
  ]).then(() => {
    for (const { group, i } of labels) {
      const p = prints[i],
        map = texture(640, 260, (c) => {
          c.fillStyle = "#3A3550";
          c.font = "500 58px Newsreader";
          c.fillText(p.artist, 30, 82, 580);
          c.font = "italic 400 54px Newsreader";
          c.fillText(p.title, 30, 150, 580);
          c.globalAlpha = 0.7;
          c.font = '400 30px "DM Mono"';
          c.fillText(p.year + " · PRINT", 30, 215);
        });
      const label = new THREE.Mesh(
        new THREE.PlaneGeometry(0.92, (0.92 * 260) / 640),
        new THREE.MeshBasicMaterial({
          map,
          transparent: true,
          depthWrite: false,
        }),
      );
      label.position.set(-PW / 2 + 0.46, PY - PH / 2 - 0.42, 0.02);
      group.add(label);
    }
  });
  function transition(end, duration = 0.95, intro = false) {
    glide = {
      start: { ...pose },
      end,
      time: performance.now(),
      duration: reduced ? 0 : duration * 1000,
      intro,
    };
  }
  function start() {
    if (started) return;
    started = true;
    host.querySelector("#veil")?.classList.add("loaded");
    transition(walk(target), 1.4, true);
    document.querySelectorAll(".mask > *, .nav > *").forEach((el, i) => {
      if (!reduced)
        el.animate(
          el.closest(".nav")
            ? [{ opacity: 0 }, { opacity: 1 }]
            : [
                { transform: "translateY(105%)" },
                { transform: "translateY(0)" },
              ],
          {
            duration: 1000,
            delay: 250 + i * 60,
            easing: "cubic-bezier(.2,.7,.2,1)",
            fill: "backwards",
          },
        );
    });
  }
  Promise.all([loaded, document.fonts.ready]).then(() => {
    maps.forEach((t) => (t.needsUpdate = true));
    start();
  });
  setTimeout(start, 4000);
  function focus(plane) {
    focused = plane;
    const d = plane.userData;
    let th = d.angle;
    th += Math.round((pose.th - th) / (Math.PI * 2)) * Math.PI * 2;
    transition({
      th,
      r: d.outer
        ? R - (portrait() ? 5.2 : 4.26)
        : RI + (portrait() ? 5.2 : 4.26),
      yaw: d.outer ? Math.PI / 2 : -Math.PI / 2,
      y: PY - (portrait() ? 1.05 : 0.52),
      pitch: 0,
    });
    hooks.onFocus(true);
  }
  function back() {
    if (!focused) return;
    focused = null;
    target = pose.th + offset();
    transition(walk(target));
    hooks.onFocus(false);
    hooks.onHover(false, 0, 0);
  }
  function step(d) {
    if (focused) {
      back();
      return;
    }
    target = (Math.round((target - offset()) / STEP) - d) * STEP + offset();
  }
  function focusIndex(id) {
    const candidates = hitPlanes.filter(
      (p) => p.userData.outer && p.userData.id === id,
    );
    candidates.sort(
      (a, b) =>
        Math.abs(
          Math.atan2(
            Math.sin(a.userData.angle - pose.th),
            Math.cos(a.userData.angle - pose.th),
          ),
        ) -
        Math.abs(
          Math.atan2(
            Math.sin(b.userData.angle - pose.th),
            Math.cos(b.userData.angle - pose.th),
          ),
        ),
    );
    focus(candidates[0]);
  }
  const ray = new THREE.Raycaster(),
    pointer = new THREE.Vector2();
  function pick(x, y) {
    pointer.set((x / innerWidth) * 2 - 1, (-y / innerHeight) * 2 + 1);
    ray.setFromCamera(pointer, camera);
    return ray.intersectObjects(hitPlanes)[0]?.object;
  }
  function rect(plane) {
    plane.updateWorldMatrix(true, false);
    const points = [
      [-PW / 2, -PH / 2],
      [PW / 2, -PH / 2],
      [-PW / 2, PH / 2],
      [PW / 2, PH / 2],
    ]
      .map(([x, y]) =>
        new THREE.Vector3(x, y, 0)
          .applyMatrix4(plane.matrixWorld)
          .project(camera),
      )
      .map((p) => ({
        x: ((p.x + 1) * innerWidth) / 2,
        y: ((1 - p.y) * innerHeight) / 2,
      }));
    const left = Math.min(...points.map((p) => p.x)),
      top = Math.min(...points.map((p) => p.y));
    return {
      left,
      top,
      width: Math.max(...points.map((p) => p.x)) - left,
      height: Math.max(...points.map((p) => p.y)) - top,
    };
  }
  host.addEventListener(
    "wheel",
    (e) => {
      if (!enabled) return;
      e.preventDefault();
      if (focused) {
        back();
        return;
      }
      target -= e.deltaY * (e.deltaMode === 1 ? 33 : 1) * 0.0016;
    },
    { passive: false },
  );
  host.addEventListener("pointerdown", (e) => {
    if (!enabled) return;
    down = { x: e.clientX, y: e.clientY, angle: target, moved: false };
    host.setPointerCapture(e.pointerId);
  });
  host.addEventListener("pointermove", (e) => {
    if (!enabled) return;
    if (down) {
      const dx = e.clientX - down.x,
        dy = e.clientY - down.y;
      if (Math.hypot(dx, dy) > 6) {
        if (focused) {
          back();
          down.angle = target;
        }
        down.moved = true;
        target =
          down.angle +
          (Math.abs(dx) > Math.abs(dy) ? dx : dy) *
            (small.matches ? 0.0042 : 0.0022);
        host.style.cursor = "grabbing";
      }
    } else {
      const hit = pick(e.clientX, e.clientY);
      host.style.cursor = hit ? "pointer" : "grab";
      hooks.onHover(hit === focused && !!focused, e.clientX, e.clientY);
    }
  });
  host.addEventListener("pointerup", (e) => {
    if (!down) return;
    if (!down.moved) {
      const hit = pick(e.clientX, e.clientY);
      if (hit === focused && focused && !glide)
        hooks.onOpen(hit.userData.id, rect(hit));
      else if (hit) focus(hit);
      else back();
    }
    down = null;
    host.style.cursor = "grab";
  });
  host.addEventListener("pointercancel", () => (down = null));
  function resize() {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.fov = innerWidth >= innerHeight ? 56 : 70;
    camera.updateProjectionMatrix();
  }
  addEventListener("resize", resize);
  resize();
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min((now - previous) / 1000, 0.1);
    previous = now;
    if (!enabled) return;
    if (glide) {
      const t = glide.duration
        ? Math.min((now - glide.time) / glide.duration, 1)
        : 1;
      for (const key of Object.keys(pose)) {
        const ease = glide.intro
          ? t === 1
            ? 1
            : 1 - Math.pow(2, -10 * t)
          : 1 - Math.pow(1 - t, key === "th" ? 4 : key === "yaw" ? 2 : 3);
        pose[key] =
          glide.start[key] + (glide.end[key] - glide.start[key]) * ease;
      }
      if (t === 1) glide = null;
    } else if (!focused && started) {
      pose = walk(
        pose.th + (target - pose.th) * (reduced ? 1 : 1 - Math.exp(-dt / 0.36)),
      );
    }
    camera.position.set(
      pose.r * Math.cos(pose.th),
      pose.y,
      pose.r * Math.sin(pose.th),
    );
    const dx =
        Math.cos(pose.yaw) * Math.sin(pose.th) +
        Math.sin(pose.yaw) * Math.cos(pose.th),
      dz =
        -Math.cos(pose.yaw) * Math.cos(pose.th) +
        Math.sin(pose.yaw) * Math.sin(pose.th);
    camera.lookAt(
      camera.position.x + dx,
      pose.y + pose.pitch,
      camera.position.z + dz,
    );
    renderer.render(scene, camera);
    if (small.matches && focused && !glide) {
      const r = rect(focused);
      hooks.onHover(true, r.left + r.width / 2, r.top + r.height * 0.55);
    }
  }
  requestAnimationFrame(loop);
  return {
    step,
    back,
    focusIndex,
    setEnabled(value) {
      enabled = value;
    },
  };
}
