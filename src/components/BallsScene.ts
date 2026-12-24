import * as THREE from "three";

/** Draws slowly turning cricket balls into the canvas. Returns a function that stops and frees it. */
export function startBalls(canvas: HTMLCanvasElement): () => void {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.z = 14;
  scene.add(new THREE.AmbientLight(0xffffff, 1.4));
  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.position.set(4, 6, 8);
  scene.add(sun);

  const leather = new THREE.MeshStandardMaterial({ color: 0x9f1d20, roughness: 0.45 });
  const thread = new THREE.MeshStandardMaterial({ color: 0xf2ead8, roughness: 0.8 });
  const sphere = new THREE.SphereGeometry(1, 32, 24);
  const seam = new THREE.TorusGeometry(1.005, 0.018, 6, 64);

  const balls = [
    [-6, 3.5, -2, 1.3], [5.5, 2.5, -4, 1.0], [-4, -4, -5, 0.8],
    [6.5, -3, -1, 1.5], [0.5, 5, -8, 0.9], [1.5, -5.5, -6, 0.7],
  ].map(([x, y, z, size], i) => {
    const ball = new THREE.Group();
    ball.add(new THREE.Mesh(sphere, leather));
    for (const offset of [-0.07, 0, 0.07]) {
      const stitch = new THREE.Mesh(seam, thread);
      stitch.position.z = offset;
      ball.add(stitch);
    }
    ball.position.set(x, y, z);
    ball.scale.setScalar(size);
    ball.rotation.set(i, i * 2, 0);
    scene.add(ball);
    return { ball, baseX: x, baseY: y, speed: 0.12 + i * 0.025 };
  });

  const draw = (seconds: number) => {
    for (const { ball, baseY, speed } of balls) {
      ball.rotation.x = seconds * speed;
      ball.rotation.y = seconds * speed * 1.4;
      ball.position.y = baseY + Math.sin(seconds * speed * 2) * 0.5;
    }
    renderer.render(scene, camera);
  };

  const resize = () => {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    // Keep the balls on screen when it is tall and narrow.
    for (const { ball, baseX } of balls) ball.position.x = baseX * Math.min(1, camera.aspect / 1.5);
    draw(performance.now() / 1000);
  };
  resize();
  window.addEventListener("resize", resize);

  // 30 frames a second is enough for a slow drift and halves the battery cost.
  // Frames stop on their own in a hidden tab, and never start with reduced motion.
  let frame = 0;
  let last = 0;
  const loop = (time: number) => {
    frame = requestAnimationFrame(loop);
    if (time - last < 33) return;
    last = time;
    draw(time / 1000);
  };
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) frame = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", resize);
    sphere.dispose();
    seam.dispose();
    leather.dispose();
    thread.dispose();
    renderer.dispose();
  };
}
