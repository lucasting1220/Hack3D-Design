'use client';

import { useEffect, useRef, useMemo } from 'react';
import * as THREE from 'three';

interface VoxelViewerProps {
  density: number[];
  nx: number;
  ny: number;
  nz: number;
  threshold: number;
}

function densityToColor(d: number, threshold: number): THREE.Color {
  const t = Math.max(0, Math.min(1, (d - threshold) / (1 - threshold)));
  if (t < 0.25) {
    const s = t / 0.25;
    return new THREE.Color(0, s * 0.7, 1.0);
  } else if (t < 0.5) {
    const s = (t - 0.25) / 0.25;
    return new THREE.Color(0, 0.7 + s * 0.3, 1 - s);
  } else if (t < 0.75) {
    const s = (t - 0.5) / 0.25;
    return new THREE.Color(s, 1.0, 0);
  } else {
    const s = (t - 0.75) / 0.25;
    return new THREE.Color(1.0, 1 - s, 0);
  }
}

export default function VoxelViewer({ density, nx, ny, nz, threshold }: VoxelViewerProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const frameRef = useRef<number>(0);
  const isDragging = useRef(false);
  const lastMouse = useRef({ x: 0, y: 0 });
  const spherical = useRef({ theta: Math.PI / 4, phi: Math.PI / 3, radius: 2.5 });

  const activeCount = useMemo(
    () => density.filter((d) => d > threshold).length,
    [density, threshold]
  );

  useEffect(() => {
    if (!mountRef.current) return;
    const container = mountRef.current;
    const w = container.clientWidth;
    const h = container.clientHeight;

    // Scene
    const scene = new THREE.Scene();
    scene.background = null;
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.01, 100);
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Lights
    scene.add(new THREE.AmbientLight(0xffffff, 0.4));
    const dir1 = new THREE.DirectionalLight(0xffffff, 1.2);
    dir1.position.set(2, 3, 2);
    scene.add(dir1);
    const dir2 = new THREE.DirectionalLight(0x4488ff, 0.3);
    dir2.position.set(-2, -1, -2);
    scene.add(dir2);

    // Mouse controls
    const onMouseDown = (e: MouseEvent) => {
      isDragging.current = true;
      lastMouse.current = { x: e.clientX, y: e.clientY };
    };
    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging.current) return;
      const dx = e.clientX - lastMouse.current.x;
      const dy = e.clientY - lastMouse.current.y;
      spherical.current.theta -= dx * 0.01;
      spherical.current.phi = Math.max(0.1, Math.min(Math.PI - 0.1, spherical.current.phi + dy * 0.01));
      lastMouse.current = { x: e.clientX, y: e.clientY };
    };
    const onMouseUp = () => { isDragging.current = false; };
    const onWheel = (e: WheelEvent) => {
      spherical.current.radius = Math.max(0.5, Math.min(8, spherical.current.radius + e.deltaY * 0.005));
    };
    renderer.domElement.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    renderer.domElement.addEventListener('wheel', onWheel);

    // Resize observer
    const resizeObserver = new ResizeObserver(() => {
      const w2 = container.clientWidth;
      const h2 = container.clientHeight;
      camera.aspect = w2 / h2;
      camera.updateProjectionMatrix();
      renderer.setSize(w2, h2);
    });
    resizeObserver.observe(container);

    // Animate
    let autoAngle = Math.PI / 4;
    const animate = () => {
      frameRef.current = requestAnimationFrame(animate);
      if (!isDragging.current) {
        autoAngle += 0.005;
        spherical.current.theta = autoAngle;
      }
      const { theta, phi, radius } = spherical.current;
      camera.position.set(
        radius * Math.sin(phi) * Math.sin(theta),
        radius * Math.cos(phi),
        radius * Math.sin(phi) * Math.cos(theta)
      );
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameRef.current);
      renderer.domElement.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      resizeObserver.disconnect();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Update voxels whenever density/threshold changes
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    // Remove old mesh
    const old = scene.getObjectByName('voxels');
    if (old) scene.remove(old);

    const positions: [number, number, number][] = [];
    const colors: THREE.Color[] = [];

    const sx = 0.98 / nx;
    const sy = 0.98 / ny;
    const sz = 0.98 / nz;

    let idx = 0;
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < ny; j++) {
        for (let k = 0; k < nz; k++) {
          if (idx < density.length && density[idx] > threshold) {
            positions.push([
              (i + 0.5) * (1 / nx) - 0.5,
              (j + 0.5) * (1 / ny) - 0.5 * (1 / nx),
              (k + 0.5) * (1 / nz) - 0.5 * (1 / nx),
            ]);
            colors.push(densityToColor(density[idx], threshold));
          }
          idx++;
        }
      }
    }

    if (positions.length === 0) return;

    const geometry = new THREE.BoxGeometry(sx, sy, sz);
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.6 });
    const mesh = new THREE.InstancedMesh(geometry, material, positions.length);
    mesh.name = 'voxels';

    const matrix = new THREE.Matrix4();
    const color = new THREE.Color();
    for (let i = 0; i < positions.length; i++) {
      matrix.setPosition(positions[i][0], positions[i][1], positions[i][2]);
      mesh.setMatrixAt(i, matrix);
      color.copy(colors[i]);
      mesh.setColorAt(i, color);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    scene.add(mesh);
  }, [density, nx, ny, nz, threshold]);

  return (
    <div className="relative w-full h-full">
      <div ref={mountRef} className="w-full h-full" />
      <div className="absolute bottom-2 left-2 text-xs font-mono text-slate-500 bg-slate-950/60 px-2 py-1 rounded">
        {activeCount.toLocaleString()} / {density.length} elements shown
      </div>
      <div className="absolute bottom-2 right-2 text-xs font-mono text-slate-500 bg-slate-950/60 px-2 py-1 rounded">
        drag to rotate · scroll to zoom
      </div>
      <div className="absolute top-2 right-2 flex flex-col items-end gap-1">
        <span className="text-xs text-slate-500 font-mono">density</span>
        <div
          className="h-3 w-20 rounded-sm"
          style={{ background: 'linear-gradient(to right, #0070ff, #00ff88, #ffff00, #ff4400)' }}
        />
        <div className="flex justify-between w-20 text-xs text-slate-500 font-mono">
          <span>lo</span>
          <span>hi</span>
        </div>
      </div>
    </div>
  );
}
