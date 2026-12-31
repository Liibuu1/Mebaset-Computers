import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Box, Pause, Play, RotateCcw, Send } from 'lucide-react';
import {
  SHOWCASE_MODELS,
  buildTelegramUrl,
  type ShowcaseModelId,
} from '../data/catalog';
import {
  buildShowcaseModel,
  createContactShadowTexture,
  createStudioFloorGridTexture,
  detectSoftwareGl,
  disposeObject3D,
} from '../three/proceduralModels';

interface ShowcaseViewerProps {
  selectedModel: ShowcaseModelId;
  onSelectModel: (id: ShowcaseModelId) => void;
}

const MODEL_CAMERA_PRESETS: Record<ShowcaseModelId, { pos: [number, number, number]; target: [number, number, number] }> = {
  elitebook: { pos: [3.4, 2.35, 4.9], target: [0, 0.88, -0.15] },
  latitude: { pos: [-3.5, 2.45, 5.0], target: [0, 0.9, -0.1] },
  ecotank: { pos: [3.65, 2.35, 4.7], target: [0.05, 0.92, 0.15] },
  'router-ssd': { pos: [3.05, 2.35, 4.35], target: [0.18, 0.52, 0.05] },
};

export function ShowcaseViewer({ selectedModel, onSelectModel }: ShowcaseViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [fallback, setFallback] = useState(false);

  const selectedRef = useRef<ShowcaseModelId>(selectedModel);
  const autoRotateRef = useRef<boolean>(autoRotate);
  const swapModelRef = useRef<((id: ShowcaseModelId) => void) | null>(null);
  const resetCamRef = useRef<(() => void) | null>(null);
  const setAutoRotateEngineRef = useRef<((enabled: boolean) => void) | null>(null);

  const activeInfo = SHOWCASE_MODELS.find((m) => m.id === selectedModel) ?? SHOWCASE_MODELS[0];

  useEffect(() => {
    selectedRef.current = selectedModel;
    swapModelRef.current?.(selectedModel);
  }, [selectedModel]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
    setAutoRotateEngineRef.current?.(autoRotate);
  }, [autoRotate]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallback(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 520;
    renderer.setSize(width, height);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0c0e);
    scene.fog = new THREE.FogExp2(0x0b0c0e, 0.055);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const preset0 = MODEL_CAMERA_PRESETS[selectedRef.current];
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
    camera.position.set(...preset0.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 2.6;
    controls.maxDistance = 8.6;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.minPolarAngle = 0.18;
    controls.target.set(...preset0.target);
    controls.autoRotate = !isSoftwareGl && !prefersReducedMotion && autoRotateRef.current;
    controls.autoRotateSpeed = 1.2;
    controls.update();

    // Lighting rig: warm key, cool fill/hemi, crisp cyan rim
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4e6, 2.3);
    keyLight.position.set(5, 7, 5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x3b82f6, 1.15);
    fillLight.position.set(-5, 3, 2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.65);
    rimLight.position.set(-1.5, 4.2, -5.5);
    scene.add(rimLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // Studio floor grid + soft contact shadow
    const floorGridTex = createStudioFloorGridTexture(maxAniso);
    const floorGridMat = new THREE.MeshBasicMaterial({
      map: floorGridTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const floorGrid = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 9.2), floorGridMat);
    floorGrid.rotation.x = -Math.PI / 2;
    floorGrid.position.y = -0.005;
    scene.add(floorGrid);

    const contactTex = createContactShadowTexture();
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 3.2),
      new THREE.MeshBasicMaterial({
        map: contactTex,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.002;
    scene.add(contactShadow);

    // Pedestal ring base
    const pedestalRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.35, 0.012, 10, 96),
      new THREE.MeshBasicMaterial({
        color: 0x3d7bff,
        transparent: true,
        opacity: 0.42,
      }),
    );
    pedestalRing.rotation.x = Math.PI / 2;
    pedestalRing.position.y = 0.004;
    scene.add(pedestalRing);

    const stageRoot = new THREE.Group();
    scene.add(stageRoot);

    let currentMesh = buildShowcaseModel(selectedRef.current, maxAniso);
    stageRoot.add(currentMesh);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const desiredPos = new THREE.Vector3(...preset0.pos);
    const desiredTarget = new THREE.Vector3(...preset0.target);
    let transitioning = false;
    let scaleProgress = 1;

    const triggerCameraPreset = (id: ShowcaseModelId) => {
      const p = MODEL_CAMERA_PRESETS[id];
      desiredPos.set(...p.pos);
      desiredTarget.set(...p.target);
      transitioning = true;
    };

    let disposed = false;
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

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

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        if (disposed) return;
        const delta = Math.min((now - lastTime) / 1000, 0.08);
        lastTime = now;
        renderDirty = false;

        let needsMore = false;

        if (scaleProgress < 1) {
          scaleProgress = Math.min(1, scaleProgress + delta * 3.8);
          const eased = 1 - Math.pow(1 - scaleProgress, 3);
          stageRoot.scale.setScalar(0.84 + eased * 0.16);
          stageRoot.position.y = (1 - eased) * -0.14;
          if (scaleProgress < 1) needsMore = true;
        }

        if (transitioning) {
          if (isSoftwareGl) {
            camera.position.copy(desiredPos);
            controls.target.copy(desiredTarget);
            transitioning = false;
          } else {
            camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredPos.x, 5.5, delta);
            camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredPos.y, 5.5, delta);
            camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredPos.z, 5.5, delta);
            controls.target.x = THREE.MathUtils.damp(controls.target.x, desiredTarget.x, 5.5, delta);
            controls.target.y = THREE.MathUtils.damp(controls.target.y, desiredTarget.y, 5.5, delta);
            controls.target.z = THREE.MathUtils.damp(controls.target.z, desiredTarget.z, 5.5, delta);
            if (
              camera.position.distanceTo(desiredPos) < 0.02 &&
              controls.target.distanceTo(desiredTarget) < 0.02
            ) {
              transitioning = false;
            } else {
              needsMore = true;
            }
          }
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsMore || controls.autoRotate) {
            requestRender();
          }
        };

        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    };

    controls.addEventListener('start', () => {
      transitioning = false;
    });
    controls.addEventListener('change', () => {
      requestRender();
    });

    swapModelRef.current = (id: ShowcaseModelId) => {
      if (disposed) return;
      stageRoot.remove(currentMesh);
      disposeObject3D(currentMesh);
      currentMesh = buildShowcaseModel(id, maxAniso);
      stageRoot.add(currentMesh);
      scaleProgress = isSoftwareGl || prefersReducedMotion ? 1 : 0;
      stageRoot.scale.setScalar(scaleProgress === 1 ? 1 : 0.84);
      stageRoot.position.y = 0;
      triggerCameraPreset(id);
      requestRender();
    };

    resetCamRef.current = () => {
      triggerCameraPreset(selectedRef.current);
      requestRender();
    };

    setAutoRotateEngineRef.current = (enabled: boolean) => {
      controls.autoRotate = !isSoftwareGl && !prefersReducedMotion && enabled;
      if (controls.autoRotate) requestRender();
    };

    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth || 1;
      const h = container.clientHeight || 1;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    resizeObserver.observe(container);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setFallback(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      disposeObject3D(scene);
      envTex.dispose();
      floorGridTex.dispose();
      contactTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      swapModelRef.current = null;
      resetCamRef.current = null;
      setAutoRotateEngineRef.current = null;
    };
  }, []);

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0b0c0e]">
      {/* Viewport container — center 100% unobstructed */}
      <div className="relative h-[400px] w-full sm:h-[490px] lg:h-[540px]">
        {fallback ? (
          <div className="flex h-full w-full items-center justify-center px-6 text-center">
            <div className="flex flex-col items-center gap-3">
              <Box className="h-12 w-12 text-[#7aa4ff]" strokeWidth={1.3} />
              <p className="font-display text-xl font-semibold text-[#eef0f3] uppercase">{activeInfo.title}</p>
              <p className="max-w-md text-sm text-[#8d929b]">
                WebGL is unavailable in this browser context. Select any item below to inspect its hardware highlights.
              </p>
            </div>
          </div>
        ) : (
          <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
        )}

        {/* Top-left minimal label (solid rgba, zero backdrop-blur over WebGL) */}
        <div className="pointer-events-none absolute top-4 start-4 rounded-xl border border-white/12 bg-[#121317]/92 px-3.5 py-2">
          <p className="font-label text-[11px] font-semibold tracking-wider text-[#7aa4ff] uppercase">
            {activeInfo.categoryLabel}
          </p>
          <p className="font-display text-base font-bold text-[#eef0f3] uppercase">{activeInfo.title}</p>
        </div>

        {/* Bottom consolidated control dock (solid rgba, zero backdrop-blur over WebGL) */}
        <div className="absolute right-3 bottom-4 left-3 flex flex-col items-center gap-2 sm:flex-row sm:justify-center">
          <div
            role="tablist"
            aria-label="Select 3D electronics model"
            className="flex max-w-full flex-wrap items-center justify-center gap-1 rounded-full border border-white/14 bg-[#121317]/94 p-1.5"
          >
            {SHOWCASE_MODELS.map((model) => {
              const isActive = model.id === selectedModel;
              return (
                <button
                  key={model.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onSelectModel(model.id)}
                  className={`font-label whitespace-nowrap shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold tracking-wider uppercase transition-colors ${
                    isActive
                      ? 'bg-[#3d7bff] text-white'
                      : 'text-[#a8adb8] hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  {model.tabLabel}
                </button>
              );
            })}

            <div className="mx-1 hidden h-5 w-px bg-white/15 sm:block" aria-hidden="true" />

            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              aria-pressed={autoRotate}
              title={autoRotate ? 'Pause rotation' : 'Resume rotation'}
              className="flex whitespace-nowrap shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-[#a8adb8] transition-colors hover:bg-white/[0.06] hover:text-white"
            >
              {autoRotate ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{autoRotate ? 'Auto-Rotate On' : 'Auto-Rotate Off'}</span>
            </button>

            <button
              type="button"
              onClick={() => resetCamRef.current?.()}
              title="Reset camera angle"
              className="flex whitespace-nowrap shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-[#a8adb8] transition-colors hover:bg-white/[0.06] hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </div>

      {/* Concise hardware spec strip below the 3D viewport */}
      <div className="grid gap-6 border-t border-white/10 bg-[#121317] p-6 md:grid-cols-12 md:items-center md:p-7">
        <div className="md:col-span-5">
          <h3 className="font-display text-2xl font-bold text-[#eef0f3] uppercase">{activeInfo.title}</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#8d929b]">{activeInfo.description}</p>
        </div>

        <div className="grid grid-cols-3 gap-4 md:col-span-5">
          {activeInfo.highlights.map((item) => (
            <div key={item.label}>
              <p className="font-label text-[11px] font-semibold tracking-wider text-[#8d929b] uppercase">
                {item.label}
              </p>
              <p className="mt-1 text-sm font-medium text-[#eef0f3]">{item.value}</p>
            </div>
          ))}
        </div>

        <div className="flex md:col-span-2 md:justify-end">
          <a
            href={buildTelegramUrl(activeInfo.inquiryText)}
            target="_blank"
            rel="noopener noreferrer"
            className="font-label inline-flex whitespace-nowrap shrink-0 items-center justify-center gap-2 rounded-full bg-[#3d7bff] px-5 py-2.5 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:bg-[#2d66e5]"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Ask Price</span>
          </a>
        </div>
      </div>
    </div>
  );
}
