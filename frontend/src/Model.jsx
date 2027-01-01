import React, { useRef, useEffect, useState } from "react";
import still from "./capsule.webp";
import { Pause, Play } from "lucide-react";

export default function Model() {
  const host = useRef(null),
    running = useRef(!matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [play, toggle] = useState(running.current),
    [ready, setReady] = useState(false);
  useEffect(() => {
    let disposed = false,
      frame,
      renderer,
      scene;
    async function init() {
      if (!document.createElement("canvas").getContext("webgl2"))
        throw Error("Use rendered frames");
      const T = await import("three");
      if (disposed) return;
      const el = host.current;
      renderer = new T.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
      });
      renderer.setSize(940, 468, false);
      el.appendChild(renderer.domElement);
      scene = new T.Scene();
      const camera = new T.OrthographicCamera(
        -4.52,
        4.52,
        2.25,
        -2.25,
        0.1,
        60,
      );
      camera.position.z = 12;
      const pill = new T.Group();
      scene.add(pill);
      const mat = (color, roughness = 0.23) =>
        new T.MeshStandardMaterial({ color, roughness });
      const add = (parent, geometry, material, x = 0, y = 0, z = 0) => {
        const mesh = new T.Mesh(geometry, material);
        mesh.position.set(x, y, z);
        parent.add(mesh);
        return mesh;
      };
      scene.add(new T.HemisphereLight(0xffffff, 0x999aff, 1.45));
      for (const [x, y, z, intensity, color] of [
        [-4, 6, 4, 2.1, 0xffffff],
        [4, 3, -2, 3.5, 0xb5eaff],
        [1, -4, 2, 0.7, 0xaaaaff],
      ]) {
        const light = new T.DirectionalLight(color, intensity);
        light.position.set(x, y, z);
        scene.add(light);
      }
      const shell = (r, top) => {
        const points = [
          new T.Vector2(r - 0.025, -0.055),
          new T.Vector2(r, -0.025),
        ];
        for (let i = 0; i <= 32; i++) {
          let a = (i * Math.PI) / 64;
          points.push(new T.Vector2(r * Math.cos(a), 1.13 + r * Math.sin(a)));
        }
        const geo = new T.LatheGeometry(points, 96);
        if (!top) geo.rotateZ(Math.PI);
        return geo;
      };
      const blue = mat(0x4442f1, 0.24);
      add(pill, shell(0.85, true), blue);
      const gloss = new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader:
          "varying vec3 n; void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `varying vec3 n;
    void main(){
      vec3 v=normalize(n);
      float rim=pow(1.-abs(v.z),1.8);
      float streak=smoothstep(.93,.995,dot(v,normalize(vec3(-.52,.72,.75))));
      float shine=pow(max(dot(v,normalize(vec3(.59,-.8,.5))),0.),60.);
      vec3 c=mix(vec3(.68,.85,1.),vec3(.31,.42,.96),rim);
      gl_FragColor=vec4(mix(c,vec3(1.),min(1.,streak+shine+pow(rim,5.))),min(1.,.21+rim+.7*streak+.54*shine));
    }`,
      });
      add(pill, shell(0.822, false), gloss);
      for (let [y, r, col] of [
        [-0.035, 0.838, 0x2929b1],
        [-0.086, 0.822, 0xb4caff],
        [0.009, 0.84, 0x8b86ff],
      ]) {
        const ring = add(
          pill,
          new T.TorusGeometry(r, 0.018, 12, 96),
          mat(col),
          0,
          y,
        );
        ring.rotation.x = Math.PI / 2;
      }
      let seed = 527;
      const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const beads = [],
        colors = [0x6150e5, 0x91adff, 0xffffff, 0x40d5ff, 0xfdfaff].map((c) =>
          mat(c, 0.33),
        );
      const sphere = new T.SphereGeometry(1, 24, 18);
      const cluster = new T.InstancedMesh(sphere, mat(0xffffff, 0.34), 105);
      pill.add(cluster);
      for (let i = 0; i < 4500 && beads.length < 105; i++) {
        const p = new T.Vector3(
          rand() * 1.4 - 0.7,
          -0.11 - rand() * 1.66,
          rand() * 1.4 - 0.7,
        );
        if (
          Math.hypot(p.x, Math.min(0, p.y + 1.13), p.z) > 0.663 ||
          beads.some((q) => q.distanceTo(p) < 0.281)
        )
          continue;
        const scale = 0.138 + rand() * 0.014;
        cluster.setMatrixAt(
          beads.length,
          new T.Matrix4().makeScale(scale, scale, scale).setPosition(p),
        );
        cluster.setColorAt(beads.length, colors[i % 5].color);
        beads.push(p);
      }
      cluster.count = beads.length;
      const white = mat(0xfafaff, 0.5);
      for (let [w, h] of [
        [0.16, 0.57],
        [0.57, 0.16],
      ]) {
        const g = new T.PlaneGeometry(w, h, 28, 3),
          pos = g.attributes.position;
        for (let i = 0; i < pos.count; i++)
          pos.setZ(i, Math.sqrt(0.854 ** 2 - pos.getX(i) ** 2));
        add(pill, g, white, 0, 0.88);
      }
      const satellites = [];
      for (const [x, y, r, color] of [
        [-2.46, 0.97, 0.27, 0x8c97ff],
        [2.62, -0.8, 0.37, 0x4f55ef],
        [-2.9, -0.65, 0.117, 0x4a9eff],
        [2.37, 1.48, 0.14, 0xffffff],
      ]) {
        const orb = add(scene, sphere, mat(color), x, y);
        orb.scale.setScalar(r);
        satellites.push([orb, y]);
      }
      let phase = 0,
        drag = false,
        lastX = 0,
        spin = 0,
        prior = 0,
        dirty = true;
      el.onpointerdown = (e) => {
        el.setPointerCapture(e.pointerId);
        drag = true;
        lastX = e.clientX;
      };
      el.onpointermove = (e) => {
        if (drag) {
          spin += (e.clientX - lastX) * 0.017;
          lastX = e.clientX;
          dirty = true;
        }
      };
      el.onlostpointercapture = () => (drag = false);
      function draw(now) {
        if (disposed) return;
        frame = requestAnimationFrame(draw);
        if (
          !dirty &&
          (!running.current ||
            drag ||
            document.hidden ||
            now - prior < 33 ||
            el.getBoundingClientRect().bottom < 0)
        )
          return;
        if (running.current && !drag)
          phase += Math.min(60, now - prior) * 0.001;
        prior = now;
        dirty = false;
        pill.rotation.order = "ZXY";
        pill.rotation.set(
          0.1 + 0.17 * Math.sin(phase * 0.92),
          spin + 0.38 * Math.sin(phase * 0.85),
          -0.91 +
            0.095 * Math.sin(phase * 0.76) +
            (running.current ? Math.min(window.scrollY, 340) * 0.002 : 0),
        );
        pill.position.y = Math.sin(phase * 1.45) * 0.12;
        satellites.forEach(
          ([o, y], i) => (o.position.y = y + Math.sin(phase * 1.3 + i) * 0.16),
        );
        renderer.render(scene, camera);
      }
      draw(0);
      setReady(true);
    }
    init().catch(async () => {
      if (disposed) return;
      const el = host.current;
      const sheet = new Image();
      sheet.src = new URL("./rotation.webp", import.meta.url).href;
      try {
        await sheet.decode();
      } catch {
        return;
      }
      if (disposed) return;
      const canvas = document.createElement("canvas");
      canvas.width = 600;
      canvas.height = 300;
      const ctx = canvas.getContext("2d");
      el.appendChild(canvas);
      let offset = 0,
        drag = false,
        last = 0,
        previous = 0,
        shown = -1;
      el.onpointerdown = (e) => {
        el.setPointerCapture(e.pointerId);
        drag = true;
        last = e.clientX;
      };
      el.onpointermove = (e) => {
        if (drag) {
          offset += (e.clientX - last) / 5;
          last = e.clientX;
        }
      };
      el.onlostpointercapture = () => (drag = false);
      function animate(now) {
        if (disposed) return;
        frame = requestAnimationFrame(animate);
        if (
          !drag &&
          running.current &&
          el.getBoundingClientRect().bottom >= 0
        ) {
          offset += Math.min(80, now - previous) / 105;
        }
        previous = now;
        const n = ((Math.floor(offset) % 40) + 40) % 40;
        if (n === shown) return;
        ctx.clearRect(0, 0, 600, 300);
        ctx.drawImage(
          sheet,
          (n % 8) * 600,
          Math.floor(n / 8) * 300,
          600,
          300,
          0,
          0,
          600,
          300,
        );
        shown = n;
      }
      animate(0);
      setReady(true);
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      scene?.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
      renderer?.dispose();
      renderer?.domElement.remove();
    };
  }, []);
  return (
    <div className="art">
      <div className="orbit" />
      <div className="orbit second" />
      <div
        ref={host}
        className="stage"
        role="img"
        aria-label="Blue and glass capsule filled with tiny beads. Drag to rotate."
      >
        {!ready && <img className="still" src={still} alt="" />}
      </div>
      {ready && (
        <button
          className="motion"
          aria-label={play ? "Pause motion" : "Play motion"}
          title="Drag capsule to rotate"
          onClick={() => {
            running.current = !play;
            toggle(!play);
          }}
        >
          {play ? <Pause /> : <Play />}
        </button>
      )}
    </div>
  );
}
