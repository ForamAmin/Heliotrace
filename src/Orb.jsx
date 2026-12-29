import { useEffect, useRef } from "react";
import * as THREE from "three";
import { motion } from "./api";

const BASE = "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/textures/planets/";

const vertex = `
varying vec2 vUv; varying vec3 vPos, vNormalW, vView;
void main(){
  vUv = uv; vPos = position;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vec4 world = modelMatrix * vec4(position, 1.0);
  vView = normalize(cameraPosition - world.xyz);
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

const sunShader = `
uniform float time; varying vec3 vPos, vNormalW, vView;
float hash(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7))) * 43758.5453); }
float noise(vec3 p){
  vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(hash(i), hash(i+vec3(1,0,0)), f.x), mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x), mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p){ float v = 0.0, a = 0.5; for(int i=0;i<5;i++){ v += a*noise(p); p *= 2.1; a *= 0.5; } return v; }
void main(){
  float flow = fbm(vPos*3.0 + time*0.08);
  float grain = fbm(vPos*18.0 + flow*2.0 - time*0.25);
  float heat = smoothstep(0.25, 0.8, grain*0.65 + flow*0.45);
  vec3 col = mix(vec3(0.85,0.25,0.0), vec3(1.0,0.72,0.12), heat);
  col = mix(col, vec3(1.0,0.96,0.7), smoothstep(0.75,1.0,heat));
  col *= 1.0 - 0.7*smoothstep(0.68, 0.78, fbm(vPos*4.0 + 7.0));   // sunspots
  float facing = max(dot(vNormalW, vView), 0.0);
  col *= mix(vec3(0.75,0.38,0.2), vec3(1.15), pow(facing, 0.5));  // darker edge
  gl_FragColor = vec4(col, 1.0);
}`;

const earthShader = `
uniform sampler2D day, night, clouds; uniform float time; varying vec2 vUv; varying vec3 vNormalW, vView;
void main(){
  float light = dot(vNormalW, normalize(vec3(-1.0, 0.25, 0.8)));
  float cloud = smoothstep(0.2, 1.0, texture2D(clouds, vUv + vec2(time*0.003, 0.0)).b);
  vec3 lit = mix(texture2D(day, vUv).rgb, vec3(1.0), cloud) * (0.15 + 1.1*max(light, 0.0));
  vec3 dark = texture2D(night, vUv).rgb * (1.0 - cloud*0.8);
  vec3 col = mix(dark, lit, smoothstep(-0.2, 0.3, light));
  vec3 air = mix(vec3(0.74,0.29,0.04), vec3(0.3,0.7,1.0), smoothstep(-0.25, 0.75, light));
  float rim = pow(1.0 - max(dot(vNormalW, vView), 0.0), 2.0);
  col = mix(col, air, rim * smoothstep(-0.5, 1.0, light));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

export default function Orb({ type }) {
  const box = useRef();
  useEffect(() => {
    const sun = type === "sun";
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 10);
    camera.position.z = 3.2;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(260, 260);
    box.current.appendChild(renderer.domElement);

    const textures = [];
    const load = (name, color) => {
      const t = new THREE.TextureLoader().load(BASE + name);
      if (color) t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      textures.push(t);
      return { value: t };
    };
    const time = { value: 0 };
    const material = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: sun ? sunShader : earthShader,
      uniforms: sun ? { time } : {
        time,
        day: load("earth_day_4096.jpg", true),
        night: load("earth_night_4096.jpg", true),
        clouds: load("earth_bump_roughness_clouds_4096.jpg"),
      },
    });
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 96), material);
    if (!sun) ball.rotation.z = 0.4;
    scene.add(ball);

    const clock = new THREE.Clock();
    renderer.setAnimationLoop(() => {
      const dt = clock.getDelta() * (motion.stopped ? 0 : 1);
      time.value += dt;
      ball.rotation.y += dt * (sun ? 0.04 : 0.12);
      renderer.render(scene, camera);
    });

    return () => {
      renderer.setAnimationLoop(null);
      ball.geometry.dispose();
      material.dispose();
      textures.forEach((t) => t.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [type]);

  return <div ref={box} className={`orb ${type}`} />;
}