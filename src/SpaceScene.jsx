import { useEffect, useRef } from "react";
import * as THREE from "three";

const TEX = "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r160/examples/textures/planets/";
const VERT = `
varying vec2 vUv; varying vec3 vN; varying vec3 vP;
void main() {
  vUv = uv;
  vN = normalize(mat3(modelMatrix) * normal);
  vP = (modelMatrix * vec4(position, 1.0)).xyz;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}`;
const EARTH = `
uniform sampler2D day, night; uniform vec3 sunPos;
varying vec2 vUv; varying vec3 vN; varying vec3 vP;
void main() {
  float light = dot(normalize(vN), normalize(sunPos - vP));
  float rim = pow(1.0 - abs(dot(normalize(vN), normalize(cameraPosition - vP))), 2.0);
  vec3 c = mix(texture2D(night, vUv).rgb, texture2D(day, vUv).rgb, smoothstep(-0.25, 0.4, light));
  c += vec3(0.3, 0.7, 1.0) * rim * smoothstep(-0.4, 0.8, light);
  gl_FragColor = vec4(c, 1.0);
}`;

function glow() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  const r = g.createRadialGradient(128, 128, 30, 128, 128, 128);
  r.addColorStop(0, "rgba(255,190,80,.9)");
  r.addColorStop(1, "rgba(255,120,20,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

export default function SpaceScene({ speed }) {
  const box = useRef(null);
  const speedRef = useRef(speed);
  speedRef.current = speed;

  useEffect(() => {
    const el = box.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      el.textContent = "3D view is not available in this browser.";
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    const loader = new THREE.TextureLoader();

    const sunPos = new THREE.Vector3(-3.6, 0, 0);
    const sun = new THREE.Mesh(new THREE.SphereGeometry(1.1, 48, 48),
      new THREE.MeshBasicMaterial({ color: 0xffb347 }));
    sun.position.copy(sunPos);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), transparent: true, depthWrite: false }));
    halo.scale.set(4.4, 4.4, 1);
    halo.position.copy(sunPos);

    const earth = new THREE.Mesh(new THREE.SphereGeometry(0.75, 64, 64),
      new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: EARTH,
        uniforms: {
          day: { value: loader.load(TEX + "earth_atmos_2048.jpg") },
          night: { value: loader.load(TEX + "earth_lights_2048.png") },
          sunPos: { value: sunPos },
        },
      }));
    earth.position.set(3.4, 0, 0);
    earth.rotation.z = 0.4;

    const N = 350;
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++)
      pos.set([-2.4 + Math.random() * 4.9, (Math.random() - 0.5) * 1.8, (Math.random() - 0.5) * 1.8], i * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const wind = new THREE.Points(geo,
      new THREE.PointsMaterial({ color: 0xffd28a, size: 0.035, transparent: true, opacity: 0.8 }));
    scene.add(sun, halo, earth, wind);

    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      // keep both Sun and Earth visible on narrow screens
      camera.position.z = Math.max(9, 17 / camera.aspect);
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    resize();

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let last = performance.now();
    renderer.setAnimationLoop((t) => {
      const dt = still ? 0 : Math.min((t - last) / 1000, 0.05);
      last = t;
      earth.rotateY(dt * 0.15);
      const step = dt * (speedRef.current / 400);
      for (let i = 0; i < N * 3; i += 3) {
        pos[i] += step;
        if (pos[i] > 2.5) pos[i] = -2.4;
      }
      geo.attributes.position.needsUpdate = true;
      renderer.render(scene, camera);
    });

    return () => {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      scene.traverse((o) => {
        o.geometry?.dispose();
        o.material?.map?.dispose();
        o.material?.dispose();
      });
      Object.values(earth.material.uniforms).forEach((u) => u.value.isTexture && u.value.dispose());
      renderer.dispose();
      el.innerHTML = "";
    };
  }, []);

  return <div ref={box} className="space" role="img" aria-label="Solar wind flowing from the Sun to Earth, not to scale" />;
}