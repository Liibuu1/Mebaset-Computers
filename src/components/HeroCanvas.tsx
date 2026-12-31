import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Laptop } from 'lucide-react';
import {
  buildEliteBook,
  createContactShadowTexture,
  detectSoftwareGl,
  disposeObject3D,
} from '../three/proceduralModels';

export function HeroCanvas() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallback(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 480;
    renderer.setSize(width, height);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
    camera.position.set(0.55, 2.05, 6.1);
    camera.lookAt(0, 0.85, 0);

    // 3-point warm/cool lighting rig
    const hemi = new THREE.HemisphereLight(0x7dd3fc, 0x0f172a, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4e6, 2.4);
    keyLight.position.set(4.5, 6.5, 5.0);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x2563eb, 1.35);
    fillLight.position.set(-5.0, 2.5, 3.2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.85);
    rimLight.position.set(-1.5, 3.8, -5.0);
    scene.add(rimLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const rig = new THREE.Group();
    scene.add(rig);

    const laptop = buildEliteBook(maxAniso, 'hero');
    laptop.rotation.set(0.14, -0.46, 0.03);
    laptop.position.set(0, 0.12, 0);
    rig.add(laptop);

    // Subtle glowing orbital rings surrounding the centerpiece
    const ringGeo = new THREE.TorusGeometry(2.55, 0.012, 12, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.42,
    });
    const orbitalRing = new THREE.Mesh(ringGeo, ringMat);
    orbitalRing.rotation.set(Math.PI / 2 - 0.24, 0.22, 0);
    orbitalRing.position.set(0, 0.72, -0.2);
    rig.add(orbitalRing);

    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.92, 0.006, 8, 96),
      new THREE.MeshBasicMaterial({
        color: 0x2563eb,
        transparent: true,
        opacity: 0.28,
      }),
    );
    outerRing.rotation.set(Math.PI / 2 + 0.18, -0.35, 0);
    outerRing.position.set(0, 0.78, -0.25);
    rig.add(outerRing);

    // Floating cyan ambient micro-particles
    const particleCount = 68;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const r = 2.1 + Math.random() * 2.4;
      const theta = Math.random() * Math.PI * 2;
      positions[i * 3] = Math.cos(theta) * r;
      positions[i * 3 + 1] = -0.3 + Math.random() * 3.1;
      positions[i * 3 + 2] = Math.sin(theta) * r * 0.75;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.045,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    // Soft floating glow shadow beneath laptop
    const shadowTex = createContactShadowTexture();
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 2.9),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      }),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0, -0.34, 0);
    scene.add(shadowPlane);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const pointer = { x: 0, y: 0 };
    const currentTilt = { x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      pointer.x = (e.clientX / w) * 2 - 1;
      pointer.y = (e.clientY / h) * 2 - 1;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      const w = container.clientWidth || 1;
      const h = container.clientHeight || 1;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    const onContextLost = (event: Event) => {
      event.preventDefault();
      setFallback(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick(now: number) {
      if (disposed) return;
      const delta = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;
      elapsed += delta;

      if (!prefersReducedMotion) {
        currentTilt.x = THREE.MathUtils.damp(currentTilt.x, pointer.x * 0.34, 4.2, delta);
        currentTilt.y = THREE.MathUtils.damp(currentTilt.y, pointer.y * 0.16, 4.2, delta);

        laptop.position.y = 0.12 + Math.sin(elapsed * 1.4) * 0.11;
        laptop.rotation.y = -0.46 + currentTilt.x + Math.sin(elapsed * 0.45) * 0.07;
        laptop.rotation.x = 0.14 + currentTilt.y;

        orbitalRing.rotation.z = elapsed * 0.18;
        outerRing.rotation.z = -elapsed * 0.12;
        particles.rotation.y = elapsed * 0.05;
        shadowPlane.scale.setScalar(1 - Math.sin(elapsed * 1.4) * 0.06);
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(() => tick(performance.now()));
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick(performance.now());

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      disposeObject3D(scene);
      envTex.dispose();
      shadowTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (fallback) {
    return (
      <div className="flex h-full min-h-[340px] w-full items-center justify-center rounded-2xl border border-slate-700/40 bg-slate-900/60">
        <div className="flex flex-col items-center gap-3 text-center">
          <Laptop className="h-14 w-14 text-[#38bdf8]" strokeWidth={1.3} />
          <p className="font-display text-lg font-medium text-slate-200">Mebaset Showroom</p>
          <p className="text-sm text-slate-400">Interactive 3D view ready on WebGL-enabled browsers</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-[380px] w-full sm:h-[460px] lg:h-[520px]">
      <div ref={mountRef} className="h-full w-full" />
    </div>
  );
}
