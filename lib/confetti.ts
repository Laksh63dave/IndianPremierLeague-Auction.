// Zero-dependency HTML5 Canvas Confetti & Celebration Particle System

interface Particle {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  vx: number;
  vy: number;
  angle: number;
  vAngle: number;
  opacity: number;
  shape: "rect" | "circle" | "star";
}

export function fireTeamConfetti(colors: string[] = ["#ffd000", "#ff0000", "#004BA0", "#00ffcc"]) {
  if (typeof window === "undefined") return;

  let canvas = document.getElementById("auction-confetti-canvas") as HTMLCanvasElement;
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.id = "auction-confetti-canvas";
    canvas.style.position = "fixed";
    canvas.style.top = "0";
    canvas.style.left = "0";
    canvas.style.width = "100vw";
    canvas.style.height = "100vh";
    canvas.style.pointerEvents = "none";
    canvas.style.zIndex = "9999";
    document.body.appendChild(canvas);
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const width = (canvas.width = window.innerWidth);
  const height = (canvas.height = window.innerHeight);

  const particleCount = 120;
  const particles: Particle[] = [];

  for (let i = 0; i < particleCount; i++) {
    const isLeft = i % 2 === 0;
    const originX = isLeft ? width * 0.2 : width * 0.8;
    const originY = height * 0.6;

    particles.push({
      x: originX + (Math.random() - 0.5) * 80,
      y: originY + (Math.random() - 0.5) * 80,
      w: Math.random() * 8 + 6,
      h: Math.random() * 5 + 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      vx: (isLeft ? 1 : -1) * (Math.random() * 10 + 4) + (Math.random() - 0.5) * 6,
      vy: -Math.random() * 16 - 8,
      angle: Math.random() * 360,
      vAngle: (Math.random() - 0.5) * 12,
      opacity: 1,
      shape: Math.random() > 0.3 ? "rect" : "circle",
    });
  }

  let animationFrameId: number;
  let startTime = performance.now();
  const duration = 2800; // 2.8 seconds duration

  function render(time: number) {
    const elapsed = time - startTime;
    if (elapsed > duration) {
      if (ctx) ctx.clearRect(0, 0, width, height);
      return;
    }

    if (ctx) {
      ctx.clearRect(0, 0, width, height);

      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.45; // gravity
        p.vx *= 0.98; // air drag
        p.angle += p.vAngle;

        // Fade out towards the end
        if (elapsed > duration * 0.6) {
          p.opacity = Math.max(0, 1 - (elapsed - duration * 0.6) / (duration * 0.4));
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.angle * Math.PI) / 180);
        ctx.globalAlpha = p.opacity;
        ctx.fillStyle = p.color;

        if (p.shape === "rect") {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      });
    }

    animationFrameId = requestAnimationFrame(render);
  }

  animationFrameId = requestAnimationFrame(render);
}
