import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useReducedMotion } from 'framer-motion';

const VERTEX_SHADER = `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;
  varying float vThickness;

  attribute float aThickness;

  void main() {
    vLocalPos = position;
    vThickness = aThickness;

    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPosition.xyz);

    gl_Position = projectionMatrix * mvPosition;
  }
`;

const FRAGMENT_SHADER = `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;
  varying float vThickness;

  // Subtle procedural membrane micro-texture
  float hash(vec3 p) {
    p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewDir);

    // Subtle organic cellular membrane bump
    float n = noise(vLocalPos * 6.5 + vec3(0.0, uTime * 0.05, 0.0));
    N = normalize(N + (n - 0.5) * 0.08);

    // Key light (top-left) and rim light (bottom-right)
    vec3 L1 = normalize(vec3(-0.6, 0.8, 0.7));
    vec3 L2 = normalize(vec3(0.7, -0.5, -0.4));

    float diff1 = max(dot(N, L1), 0.0);
    float diff2 = max(dot(N, L2), 0.0);

    // Fresnel edge glow (translucent biological membrane)
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.35);

    // Subsurface scattering: thin center dimple is deep dark burgundy, thick outer ring glows rich crimson
    vec3 deepCore = vec3(0.09, 0.008, 0.015);     // #170204
    vec3 midBlood = vec3(0.48, 0.03, 0.055);      // #7A080E
    vec3 brightCrimson = vec3(0.86, 0.11, 0.14);  // #DB1C24
    vec3 rimGlow = vec3(1.0, 0.28, 0.28);         // #FF4747

    // Base color driven by biconcave thickness
    vec3 baseCol = mix(deepCore, midBlood, smoothstep(0.08, 0.52, vThickness));
    baseCol = mix(baseCol, brightCrimson, smoothstep(0.45, 0.95, vThickness) * (0.45 + 0.55 * diff1));

    // Soft diffused cellular sheen (no harsh plastic dot)
    vec3 H = normalize(L1 + V);
    float softSpec = pow(max(dot(N, H), 0.0), 26.0) * 0.22;

    // Backlight / subsurface rim transmission
    vec3 color = baseCol;
    color += brightCrimson * diff2 * 0.22 * vThickness;
    color += rimGlow * fresnel * (0.65 + 0.35 * vThickness);
    color += vec3(1.0, 0.72, 0.72) * softSpec * vThickness;

    // Subtle membrane grain
    color *= (0.95 + 0.08 * n);

    gl_FragColor = vec4(color, 1.0);
  }
`;

/**
 * Photorealistic 3D Translucent Red Blood Cell (Erythrocyte)
 * Uses Evans-Fung biconcave geometry + custom GLSL Fresnel & subsurface shader.
 */
const BloodCell3D = ({ className = '' }) => {
  const containerRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer;
    let frameId;
    let geometry;
    let material;

    try {
      const isMobile = window.innerWidth < 640;
      const width = container.clientWidth || (isMobile ? 300 : 520);
      const height = container.clientHeight || (isMobile ? 260 : 520);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
      camera.position.set(0, 0, isMobile ? 5.2 : 4.9);

      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: isMobile ? 'default' : 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.75 : 2));
      renderer.setSize(width, height);

      const handleContextLost = (e) => {
        e.preventDefault();
        setWebglFailed(true);
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);

      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      // Build deep biconcave erythrocyte geometry (lighter mesh on mobile GPUs)
      geometry = new THREE.SphereGeometry(1, isMobile ? 64 : 128, isMobile ? 48 : 96);
      const pos = geometry.attributes.position;
      const thicknessAttr = new Float32Array(pos.count);
      const v = new THREE.Vector3();

      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const r2 = Math.min(1, v.x * v.x + v.z * v.z);

        // Pronounced biconcave dimple in center, thick torus-like outer rim
        const profile =
          0.52 *
          Math.sqrt(Math.max(0.0001, 1 - r2 * 0.97)) *
          (0.11 + 2.45 * r2 - 1.42 * r2 * r2);

        const signY = v.y >= 0 ? 1 : -1;
        const shapedY = signY * Math.pow(Math.abs(v.y), 0.68) * profile * 1.45;
        pos.setXYZ(i, v.x * 1.45, shapedY, v.z * 1.45);

        // Store normalized thickness for subsurface shading (thin in center, thick at rim)
        thicknessAttr[i] = Math.min(1.0, Math.max(0.0, profile * 1.85));
      }

      geometry.setAttribute('aThickness', new THREE.BufferAttribute(thicknessAttr, 1));
      geometry.computeVertexNormals();

      material = new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms: {
          uTime: { value: 0 },
        },
      });

      const cellMesh = new THREE.Mesh(geometry, material);
      // Angled so the iconic biconcave center dimple is clearly visible (like HEMO reference)
      cellMesh.rotation.set(1.05, -0.28, 0.38);
      scene.add(cellMesh);

      const targetPointer = { x: 0, y: 0 };
      const currentPointer = { x: 0, y: 0 };

      const handlePointerMove = (e) => {
        const rect = container.getBoundingClientRect();
        targetPointer.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        targetPointer.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      };
      window.addEventListener('pointermove', handlePointerMove, { passive: true });

      const handleResize = () => {
        if (!container || !renderer) return;
        const w = container.clientWidth || 300;
        const h = container.clientHeight || 260;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener('resize', handleResize);
      const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
      resizeObserver?.observe(container);

      const clock = new THREE.Clock();

      const renderScene = () => {
        const t = clock.getElapsedTime();
        material.uniforms.uTime.value = t;

        currentPointer.x += (targetPointer.x - currentPointer.x) * 0.04;
        currentPointer.y += (targetPointer.y - currentPointer.y) * 0.04;

        if (!prefersReducedMotion) {
          cellMesh.rotation.x = 1.05 + Math.sin(t * 0.45) * 0.14 + currentPointer.y * 0.18;
          cellMesh.rotation.y = -0.28 + Math.sin(t * 0.32) * 0.25 + currentPointer.x * 0.22;
          cellMesh.rotation.z = 0.38 + t * 0.14;
          cellMesh.position.y = Math.sin(t * 0.85) * 0.07;
        }

        renderer.render(scene, camera);
        if (!prefersReducedMotion) {
          frameId = requestAnimationFrame(renderScene);
        }
      };

      renderScene();

      return () => {
        if (frameId) cancelAnimationFrame(frameId);
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('resize', handleResize);
        resizeObserver?.disconnect();
        renderer?.domElement?.removeEventListener('webglcontextlost', handleContextLost);
        geometry?.dispose();
        material?.dispose();
        renderer?.dispose();
      };
    } catch (err) {
      console.warn('WebGL 3D blood cell fallback activated:', err);
      setWebglFailed(true);
    }
  }, [prefersReducedMotion]);

  if (webglFailed) {
    return (
      <div className={`relative flex items-center justify-center ${className}`}>
        <svg viewBox="0 0 320 320" className="w-full h-full max-w-[440px]">
          <defs>
            <radialGradient id="rbcFallback" cx="48%" cy="48%" r="52%">
              <stop offset="0%" stopColor="#160204" />
              <stop offset="38%" stopColor="#5C060C" />
              <stop offset="76%" stopColor="#C62828" />
              <stop offset="94%" stopColor="#FF5252" />
              <stop offset="100%" stopColor="#781D2A" />
            </radialGradient>
          </defs>
          <ellipse cx="160" cy="160" rx="124" ry="104" transform="rotate(-24 160 160)" fill="url(#rbcFallback)" />
        </svg>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`relative w-full h-full min-h-[240px] sm:min-h-[320px] select-none pointer-events-none ${className}`}
    />
  );
};

export default BloodCell3D;
