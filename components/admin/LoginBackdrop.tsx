"use client";

import { useEffect, useRef } from "react";

/**
 * Decorative three.js backdrop for the sign-in / sign-up screen: a slowly
 * rotating wireframe icosahedron wrapped in a drifting particle field, drawn
 * with a transparent canvas so the panel's CSS gradient shows through.
 *
 * The scene reacts to pointer movement with a soft parallax and renders a
 * single static frame when the visitor prefers reduced motion.
 */
export function LoginBackdrop() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // The panel that hosts this canvas is CSS-hidden below the `lg` breakpoint.
    // Skip the scene entirely there rather than animating an invisible canvas
    // and holding a WebGL context open on phones.
    if (!window.matchMedia("(min-width: 1024px)").matches) return;

    let disposed = false;
    let teardown = () => {};

    // three.js is heavy and purely decorative here, so it is fetched after
    // mount instead of being part of the route's initial bundle.
    void import("three").then((THREE) => {
      if (disposed || !container) return;

      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
      camera.position.set(0, 0, 7);

      const world = new THREE.Group();
      scene.add(world);

      // Everything disposable is tracked so the scene can be torn down
      // completely when the component unmounts.
      const disposables: Array<{ dispose: () => void }> = [];

      // Two nested wireframe shells echo the brand mark's leaf geometry.
      const outerGeometry = new THREE.IcosahedronGeometry(2.25, 1);
      const outerMaterial = new THREE.MeshBasicMaterial({
        color: 0xdcd7ff,
        wireframe: true,
        transparent: true,
        opacity: 0.22,
      });
      const outer = new THREE.Mesh(outerGeometry, outerMaterial);
      world.add(outer);
      disposables.push(outerGeometry, outerMaterial);

      const innerGeometry = new THREE.IcosahedronGeometry(1.5, 0);
      const innerMaterial = new THREE.MeshBasicMaterial({
        color: 0xfddc42,
        wireframe: true,
        transparent: true,
        opacity: 0.28,
      });
      const inner = new THREE.Mesh(innerGeometry, innerMaterial);
      world.add(inner);
      disposables.push(innerGeometry, innerMaterial);

      // Drifting particle layers — a cool dust shell plus warm pollen accents.
      function makeParticles(
        count: number,
        color: number,
        size: number,
        minRadius: number,
        maxRadius: number,
        opacity: number,
      ) {
        const positions = new Float32Array(count * 3);
        for (let i = 0; i < count; i += 1) {
          const radius = minRadius + Math.random() * (maxRadius - minRadius);
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
          positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
          positions[i * 3 + 2] = radius * Math.cos(phi);
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute(
          "position",
          new THREE.BufferAttribute(positions, 3),
        );
        const material = new THREE.PointsMaterial({
          color,
          size,
          sizeAttenuation: true,
          transparent: true,
          opacity,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        disposables.push(geometry, material);
        return new THREE.Points(geometry, material);
      }

      const dust = makeParticles(700, 0xffffff, 0.05, 3.4, 6.4, 0.6);
      world.add(dust);

      const pollen = makeParticles(160, 0xfddc42, 0.09, 2.6, 5.2, 0.85);
      world.add(pollen);

      // Pointer parallax targets, nudged toward the cursor.
      const pointer = { x: 0, y: 0 };
      const target = { x: 0, y: 0 };
      const onPointerMove = (event: PointerEvent) => {
        target.x = (event.clientX / window.innerWidth - 0.5) * 2;
        target.y = (event.clientY / window.innerHeight - 0.5) * 2;
      };

      const resize = () => {
        const width = container.clientWidth || 1;
        const height = container.clientHeight || 1;
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height, false);
        renderer.domElement.style.width = "100%";
        renderer.domElement.style.height = "100%";
        renderer.domElement.style.display = "block";
      };

      const resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(container);

      container.appendChild(renderer.domElement);
      resize();

      const timer = new THREE.Timer();
      timer.connect(document);
      let elapsed = 0;

      const renderFrame = () => {
        timer.update();
        const delta = timer.getDelta();
        elapsed += delta;

        world.rotation.y += delta * 0.12;
        world.rotation.x = Math.sin(elapsed * 0.16) * 0.22;
        inner.rotation.y -= delta * 0.45;
        inner.rotation.z += delta * 0.2;
        dust.rotation.y -= delta * 0.05;
        pollen.rotation.y += delta * 0.08;
        pollen.rotation.x -= delta * 0.03;

        pointer.x += (target.x - pointer.x) * 0.045;
        pointer.y += (target.y - pointer.y) * 0.045;
        camera.position.x = pointer.x * 0.9;
        camera.position.y = -pointer.y * 0.6;
        camera.lookAt(0, 0, 0);

        renderer.render(scene, camera);
      };

      if (reduceMotion) {
        renderer.render(scene, camera);
      } else {
        window.addEventListener("pointermove", onPointerMove);
        renderer.setAnimationLoop(renderFrame);
      }

      teardown = () => {
        renderer.setAnimationLoop(null);
        window.removeEventListener("pointermove", onPointerMove);
        resizeObserver.disconnect();
        timer.dispose();
        for (const item of disposables) item.dispose();
        renderer.domElement.remove();
        renderer.dispose();
        renderer.forceContextLoss();
      };
    });

    return () => {
      disposed = true;
      teardown();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    />
  );
}
