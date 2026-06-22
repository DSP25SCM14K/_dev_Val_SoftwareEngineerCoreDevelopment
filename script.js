const phrases = [
  "8M+ messages per second through the core",
  "cache-aware order books with bounded memory",
  "lock-free handoffs across pinned CPU cores",
  "Java hot paths rewritten without GC pauses",
  "packet gaps recovered through deterministic replay",
  "perf traces that map code to hardware behavior"
];

const rotatingSignal = document.getElementById("rotating-signal");
let phraseIndex = 0;

setInterval(() => {
  if (!rotatingSignal) return;
  phraseIndex = (phraseIndex + 1) % phrases.length;
  rotatingSignal.animate(
    [
      { opacity: 1, transform: "translateY(0)" },
      { opacity: 0, transform: "translateY(-6px)" }
    ],
    { duration: 180, easing: "ease-out" }
  ).onfinish = () => {
    rotatingSignal.textContent = phrases[phraseIndex];
    rotatingSignal.animate(
      [
        { opacity: 0, transform: "translateY(6px)" },
        { opacity: 1, transform: "translateY(0)" }
      ],
      { duration: 240, easing: "ease-out" }
    );
  };
}, 2600);

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.16, rootMargin: "0px 0px -40px 0px" }
);

document.querySelectorAll(".reveal").forEach((element) => revealObserver.observe(element));

const metricObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const target = entry.target;
      const endValue = Number(target.dataset.count || 0);
      const suffix = target.dataset.suffix || "";
      const startTime = performance.now();
      const duration = 1200;

      const update = (now) => {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        target.textContent = `${Math.round(eased * endValue)}${suffix}`;
        if (progress < 1) requestAnimationFrame(update);
      };

      requestAnimationFrame(update);
      metricObserver.unobserve(target);
    });
  },
  { threshold: 0.7 }
);

document.querySelectorAll("[data-count]").forEach((metric) => metricObserver.observe(metric));

document.querySelectorAll("[data-tilt-card]").forEach((card) => {
  card.addEventListener("pointermove", (event) => {
    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    card.style.transform = `perspective(1200px) rotateX(${y * -5}deg) rotateY(${x * 6}deg)`;
  });

  card.addEventListener("pointerleave", () => {
    card.style.transform = "";
  });
});

document.querySelectorAll(".filter-button").forEach((button) => {
  button.addEventListener("click", () => {
    const filter = button.dataset.filter;
    document.querySelectorAll(".filter-button").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");

    document.querySelectorAll(".project-card").forEach((card) => {
      const categories = card.dataset.category || "";
      card.hidden = !(filter === "all" || categories.split(" ").includes(filter));
    });
  });
});

const canvas = document.getElementById("core-canvas");
const context = canvas.getContext("2d");
const packets = [];
const cores = [];
let width = 0;
let height = 0;
let deviceRatio = Math.min(window.devicePixelRatio || 1, 2);

function resizeCanvas() {
  width = window.innerWidth;
  height = window.innerHeight;
  deviceRatio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(width * deviceRatio);
  canvas.height = Math.floor(height * deviceRatio);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  context.setTransform(deviceRatio, 0, 0, deviceRatio, 0, 0);
}

function seed() {
  packets.length = 0;
  cores.length = 0;
  const count = Math.min(105, Math.max(56, Math.floor(width / 15)));
  for (let index = 0; index < count; index += 1) {
    packets.push({
      x: Math.random() * width,
      lane: Math.floor(Math.random() * 9),
      speed: 0.65 + Math.random() * 2.1,
      size: 1 + Math.random() * 2.3,
      hue: [191, 151, 39, 352][index % 4],
      phase: Math.random() * Math.PI * 2
    });
  }

  for (let column = 0; column < 6; column += 1) {
    for (let row = 0; row < 4; row += 1) {
      cores.push({
        x: width * (0.12 + column * 0.15),
        y: height * (0.2 + row * 0.15),
        load: Math.random(),
        phase: Math.random() * Math.PI * 2
      });
    }
  }
}

function drawGrid() {
  context.save();
  context.globalAlpha = 0.34;
  context.strokeStyle = "rgba(140, 190, 230, 0.1)";
  context.lineWidth = 1;
  for (let y = 88; y < height; y += 92) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(width, y);
    context.stroke();
  }
  for (let x = 78; x < width; x += 116) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, height);
    context.stroke();
  }
  context.restore();
}

function drawCoreMap(time) {
  context.save();
  cores.forEach((core, index) => {
    const load = 0.35 + (Math.sin(time * 0.002 + core.phase) + 1) * 0.22;
    const color = index % 5 === 0 ? "255, 179, 63" : "37, 217, 255";
    context.fillStyle = `rgba(${color}, ${load})`;
    context.strokeStyle = `rgba(${color}, 0.16)`;
    context.lineWidth = 1;
    context.fillRect(core.x, core.y, 5 + core.load * 5, 5 + core.load * 5);
    context.strokeRect(core.x - 7, core.y - 7, 20, 20);
  });
  context.restore();
}

function drawPackets(time) {
  packets.forEach((packet, index) => {
    const laneY = height * 0.14 + packet.lane * height * 0.085;
    const y = laneY + Math.sin(time * 0.0017 + packet.phase) * 8;
    const color = `hsl(${packet.hue} 94% 60%)`;
    context.beginPath();
    context.fillStyle = color;
    context.shadowColor = color;
    context.shadowBlur = 14;
    context.arc(packet.x, y, packet.size, 0, Math.PI * 2);
    context.fill();

    if (index % 3 === 0) {
      context.beginPath();
      context.strokeStyle = `hsla(${packet.hue} 94% 60% / 0.23)`;
      context.lineWidth = 1;
      context.moveTo(packet.x - 58, y);
      context.lineTo(packet.x - 8, y);
      context.stroke();
    }

    packet.x += packet.speed;
    if (packet.x > width + 80) packet.x = -80;
  });
}

function drawLatencyTrace(time) {
  const baseY = height * 0.78;
  context.save();
  context.beginPath();
  context.strokeStyle = "rgba(255, 102, 120, 0.22)";
  context.lineWidth = 1.5;
  for (let x = 0; x <= width; x += 12) {
    const spike = Math.sin(x * 0.035 + time * 0.002) * 8;
    const rare = x % 180 < 14 ? 28 : 0;
    const y = baseY + spike - rare;
    if (x === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  }
  context.stroke();
  context.restore();
}

function render(time) {
  context.clearRect(0, 0, width, height);
  drawGrid();
  drawCoreMap(time);
  drawLatencyTrace(time);
  drawPackets(time);
  requestAnimationFrame(render);
}

resizeCanvas();
seed();
requestAnimationFrame(render);

window.addEventListener("resize", () => {
  resizeCanvas();
  seed();
});
