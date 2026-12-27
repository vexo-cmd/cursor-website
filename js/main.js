(function () {
  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  var progress = document.querySelector(".progress");
  function onScroll() {
    if (!progress) return;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var ratio = max > 0 ? window.scrollY / max : 0;
    progress.style.transform = "scaleX(" + ratio + ")";
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  document.querySelectorAll("[data-tilt]").forEach(function (card) {
    if (reduce) return;
    card.addEventListener("pointermove", function (event) {
      var rect = card.getBoundingClientRect();
      var x = (event.clientX - rect.left) / rect.width - 0.5;
      var y = (event.clientY - rect.top) / rect.height - 0.5;
      card.style.transform =
        "rotateX(" + (-y * 10).toFixed(2) + "deg) rotateY(" + (x * 12).toFixed(2) + "deg) translateY(-6px)";
    });
    card.addEventListener("pointerleave", function () {
      card.style.transform = "";
    });
  });

  var form = document.getElementById("project-form");
  var thanks = document.getElementById("thanks");
  var error = document.getElementById("form-error");
  if (form && thanks) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var data = new FormData(form);
      var name = String(data.get("name") || "").trim();
      var email = String(data.get("email") || "").trim();
      var message = String(data.get("message") || "").trim();
      var valid = name.length > 1 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && message.length > 4;
      if (!valid) {
        if (error) error.hidden = false;
        return;
      }
      if (error) error.hidden = true;
      form.hidden = true;
      thanks.hidden = false;
    });
  }

  var canvas = document.getElementById("stage");
  if (!canvas || typeof THREE === "undefined") return;

  var stage = canvas.parentElement;
  var renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: true,
    alpha: true
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  if (THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(32, 1, 0.1, 40);
  camera.position.set(0, 0.15, 7.2);

  var group = new THREE.Group();
  scene.add(group);

  var knot = new THREE.Mesh(
    new THREE.TorusKnotGeometry(1.05, 0.32, 180, 24),
    new THREE.MeshStandardMaterial({
      color: 0xe7ff6a,
      metalness: 0.55,
      roughness: 0.28
    })
  );
  group.add(knot);

  var wire = new THREE.Mesh(
    new THREE.TorusKnotGeometry(1.35, 0.02, 120, 8),
    new THREE.MeshBasicMaterial({
      color: 0xfff6e8,
      wireframe: true,
      transparent: true,
      opacity: 0.28
    })
  );
  group.add(wire);

  var shards = new THREE.Group();
  var shardGeo = new THREE.BoxGeometry(0.1, 0.42, 0.1);
  for (var i = 0; i < 16; i++) {
    var shard = new THREE.Mesh(
      shardGeo,
      new THREE.MeshStandardMaterial({
        color: i % 3 === 0 ? 0xff7a45 : 0xf4efe6,
        metalness: 0.45,
        roughness: 0.32
      })
    );
    var phi = Math.acos(1 - (2 * (i + 0.5)) / 16);
    var theta = Math.PI * (1 + Math.sqrt(5)) * i;
    var radius = 2.35;
    shard.position.set(
      radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.cos(phi) * 0.72,
      radius * Math.sin(phi) * Math.sin(theta)
    );
    shard.lookAt(0, 0, 0);
    shards.add(shard);
  }
  group.add(shards);

  var ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.15, 0.012, 12, 80),
    new THREE.MeshBasicMaterial({ color: 0xe7ff6a, transparent: true, opacity: 0.55 })
  );
  ring.rotation.x = Math.PI / 2.4;
  group.add(ring);

  scene.add(new THREE.AmbientLight(0x9aa4b2, 0.55));
  var key = new THREE.DirectionalLight(0xfff8ee, 2.4);
  key.position.set(4, 5, 6);
  scene.add(key);
  var fill = new THREE.PointLight(0xff7a45, 18, 12);
  fill.position.set(-3.2, -1.2, 2.4);
  scene.add(fill);
  var rim = new THREE.PointLight(0xe7ff6a, 14, 10);
  rim.position.set(2.4, 1.6, -2);
  scene.add(rim);

  var pointer = { x: 0, y: 0 };
  var dragging = false;
  var drag = { x: 0, y: 0, rotX: 0, rotY: 0 };

  stage.addEventListener("pointerdown", function (event) {
    dragging = true;
    drag.x = event.clientX;
    drag.y = event.clientY;
    drag.rotX = group.rotation.x;
    drag.rotY = group.rotation.y;
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener("pointerup", function () { dragging = false; });
  stage.addEventListener("pointercancel", function () { dragging = false; });
  stage.addEventListener("pointermove", function (event) {
    var rect = stage.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width - 0.5) * 0.8;
    pointer.y = ((event.clientY - rect.top) / rect.height - 0.5) * 0.5;
    if (!dragging) return;
    group.rotation.y = drag.rotY + (event.clientX - drag.x) * 0.01;
    group.rotation.x = drag.rotX + (event.clientY - drag.y) * 0.01;
  });

  function resize() {
    var width = stage.clientWidth;
    var height = stage.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize);
  resize();

  stage.classList.add("is-live");

  var clock = new THREE.Clock();
  var running = true;
  document.addEventListener("visibilitychange", function () {
    running = !document.hidden;
    if (running) clock.getDelta();
  });

  function frame() {
    requestAnimationFrame(frame);
    if (!running) return;
    var t = clock.getElapsedTime();
    if (!dragging) {
      var targetY = t * (reduce ? 0 : 0.28) + pointer.x;
      var targetX = pointer.y * 0.6;
      group.rotation.y += (targetY - group.rotation.y) * 0.06;
      group.rotation.x += (targetX - group.rotation.x) * 0.06;
    }
    if (!reduce) {
      group.position.y = Math.sin(t * 0.8) * 0.12;
      shards.rotation.y = t * 0.18;
      ring.rotation.z = t * 0.2;
      wire.rotation.y = -t * 0.15;
    }
    renderer.render(scene, camera);
  }
  frame();
})();
