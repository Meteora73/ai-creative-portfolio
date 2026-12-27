/* Desktop only. A single draw call for a trail of light beneath the introduction. */
(() => {
  "use strict";
  const mount = document.querySelector(".flight-field");
  const enabled = matchMedia("(min-width: 960px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  let inView = false, loading = false, unavailable = false, field;

  function createField(THREE, context) {
    const canvas = context.canvas;
    const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true });
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, .1, 14);
    camera.position.z = 6;
    const geometry = new THREE.BufferGeometry();
    const seeds = [];
    for (let i = 0; i < 920; i++) {
      seeds.push(Math.random(), Math.random() * 2 - 1, Math.random());
    }
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(seeds, 3));
    const uniforms = { time: { value: 0 }, aspect: { value: 1 }, ratio: { value: 1 } };
    const material = new THREE.ShaderMaterial({
      uniforms,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `
        uniform float time, aspect, ratio;
        varying vec4 tint;
        void main(){
          float t = fract(position.x + time * (0.052 + position.z * 0.023));
          float phase = position.z * 220.0;
          float spread = position.y * position.y * position.y;
          float z = sin(phase) * 1.65 + cos(t*7.0 + time * .5) * .54;
          float y = -.66 - .16*sin(t*4.5 + .44) + spread * (.09 + .18*(1.-t));
          y += sin(phase + time * .45 + t*8.0) * .034;
          float x = -1.16 + 1.32*t;
          vec3 p = vec3(vec2(x*aspect, y) * (6.0-z) * .41421, z);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
          float star = pow(position.z, 6.);
          gl_PointSize = ratio * (1.75 + 4.2 * star) * (6.0 / (6.0-z));
          vec3 color = mix(vec3(.58,.81,1.),vec3(1.,.84,.58),step(.92,position.z));
          float fade = smoothstep(0.,.13,t)*(1.-smoothstep(.55,.98,t));
          tint = vec4(color,fade*(.3 + .36*star + .16*sin(phase+time*1.9)));
        }`,
      fragmentShader: `
        varying vec4 tint;
        void main(){
          float d = length(gl_PointCoord - .5);
          gl_FragColor = vec4(tint.rgb,tint.a*(1.-smoothstep(.03,.5,d)));
        }`
    });
    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    scene.add(points);
    mount.append(canvas);
    const resize = new ResizeObserver(() => {
      const w = mount.clientWidth, h = mount.clientHeight;
      if (!w || !h) return;
      camera.aspect = uniforms.aspect.value = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(uniforms.ratio.value = Math.min(1.25, devicePixelRatio, 1820 / w));
      renderer.setSize(w, h, false);
    });
    resize.observe(mount);
    let x = 0, y = 0, last = 0, frame = 0;
    const move = event => {
      x = (event.clientX / innerWidth - .5) * .17;
      y = (event.clientY / innerHeight - .5) * .15;
    };
    window.addEventListener("pointermove", move, { passive: true });
    function render(now) {
      frame = requestAnimationFrame(render);
      if (now - last < 32) return;
      uniforms.time.value += Math.min(now - last, 48) / 1000;
      last = now;
      camera.position.x += (x - camera.position.x) * .085;
      camera.position.y += (y - camera.position.y) * .085;
      renderer.render(scene, camera);
    }
    function stop() { cancelAnimationFrame(frame); frame = 0; }
    return {
      start() { if (!frame) frame = requestAnimationFrame(render); },
      stop,
      dispose() {
        stop();
        resize.disconnect();
        window.removeEventListener("pointermove", move);
        canvas.remove();
        geometry.dispose();
        material.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
      }
    };
  }

  function sync() {
    if (!enabled.matches || unavailable) {
      field?.dispose();
      field = null;
      return;
    }
    if (!inView || document.hidden) return field?.stop();
    if (field) return field.start();
    if (loading) return;
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", { alpha: true, powerPreference: "low-power" });
    if (!gl) { unavailable = true; return; }
    function mountField() {
      loading = false;
      if (!enabled.matches) return;
      field = createField(window.FlightThree, gl);
      sync();
    }
    if (window.FlightThree) return mountField();
    loading = true;
    const script = document.createElement("script");
    script.src = "assets/vendor/three-flight.min.js";
    script.onload = mountField;
    script.onerror = () => { unavailable = true; };
    document.head.append(script);
  }
  if (!mount) return;
  enabled.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    sync();
  });
  observer.observe(mount);
})();
