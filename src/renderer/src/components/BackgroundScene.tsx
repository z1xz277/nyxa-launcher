import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { useApp } from '../context/AppContext';

interface Star {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  speed: number;
  phase: number;
}

export function BackgroundScene() {
  const { settings } = useApp();
  const systemReduceMotion = useReducedMotion();
  const reduceMotion = Boolean(systemReduceMotion || settings.reduceMotion);
  const intensity = settings.backgroundIntensity;
  const animated = !reduceMotion && intensity !== 'off';
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [imageLoaded, setImageLoaded] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) {
      return;
    }

    const context = canvas.getContext('2d');
    if (!context) {
      return;
    }

    let frame = 0;
    let width = 0;
    let height = 0;
    let stars: Star[] = [];

    const resize = () => {
      width = container.clientWidth;
      height = container.clientHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);

      const count = intensity === 'subtle' ? 48 : intensity === 'normal' ? 104 : 0;
      stars = Array.from({ length: count }, () => ({
        x: Math.random(),
        y: Math.random() * 0.78,
        radius: Math.random() * 1.15 + 0.25,
        alpha: Math.random() * 0.45 + 0.16,
        speed: Math.random() * 0.0022 + 0.0005,
        phase: Math.random() * Math.PI * 2,
      }));
    };

    const draw = (time: number) => {
      context.clearRect(0, 0, width, height);
      context.fillStyle = '#F5F5F5';
      for (const star of stars) {
        const drift = animated ? time * star.speed : 0;
        const x = (star.x * width + drift) % width;
        const twinkle = animated ? 0.72 + Math.sin(time * 0.00055 + star.phase) * 0.28 : 0.82;
        context.globalAlpha = star.alpha * twinkle;
        context.beginPath();
        context.arc(x, star.y * height, star.radius, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;
    };

    const tick = (time: number) => {
      draw(time);
      frame = window.requestAnimationFrame(tick);
    };

    resize();
    draw(0);
    if (animated) {
      frame = window.requestAnimationFrame(tick);
    }

    const handleVisibilityChange = () => {
      if (document.hidden) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      } else if (animated && frame === 0) {
        frame = window.requestAnimationFrame(tick);
      }
    };

    const observer = new ResizeObserver(() => {
      resize();
      if (!animated) {
        draw(0);
      }
    });
    observer.observe(container);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.cancelAnimationFrame(frame);
    };
  }, [animated, intensity]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !animated) {
      return;
    }

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let frame = 0;

    const render = () => {
      currentX += (targetX - currentX) * 0.045;
      currentY += (targetY - currentY) * 0.045;
      container.style.setProperty('--parallax-x', `${currentX * 13}px`);
      container.style.setProperty('--parallax-y', `${currentY * 9}px`);
      frame = window.requestAnimationFrame(render);
    };

    const handlePointerMove = (event: PointerEvent) => {
      targetX = event.clientX / window.innerWidth - 0.5;
      targetY = event.clientY / window.innerHeight - 0.5;
    };

    const handlePointerLeave = () => {
      targetX = 0;
      targetY = 0;
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      } else if (frame === 0) {
        frame = window.requestAnimationFrame(render);
      }
    };

    frame = window.requestAnimationFrame(render);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', handlePointerLeave);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', handlePointerMove);
      document.documentElement.removeEventListener('pointerleave', handlePointerLeave);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      container.style.setProperty('--parallax-x', '0px');
      container.style.setProperty('--parallax-y', '0px');
    };
  }, [animated]);

  return (
    <div
      ref={containerRef}
      className={`background-scene ${animated ? 'is-animated' : ''} intensity-${intensity}`}
      aria-hidden="true"
    >
      <div className="background-space-gradient" />

      <svg
        className="mountain-fallback"
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        focusable="false"
      >
        <defs>
          <linearGradient id="mountain-far" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3A3A3E" />
            <stop offset="1" stopColor="#111113" />
          </linearGradient>
          <linearGradient id="mountain-mid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#242427" />
            <stop offset="1" stopColor="#09090A" />
          </linearGradient>
          <linearGradient id="mountain-near" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#141416" />
            <stop offset="1" stopColor="#050506" />
          </linearGradient>
          <filter id="mountain-blur-far" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
          <filter id="mountain-blur-mid" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3.5" />
          </filter>
          <filter id="fog-blur" x="-30%" y="-60%" width="160%" height="220%">
            <feGaussianBlur stdDeviation="34" />
          </filter>
        </defs>
        <path
          d="M0 590C130 548 218 566 322 505C420 448 492 472 586 520C698 577 746 488 862 458C982 427 1042 518 1158 489C1282 458 1398 498 1600 430V900H0Z"
          fill="url(#mountain-far)"
          filter="url(#mountain-blur-far)"
          opacity=".78"
        />
        <ellipse
          cx="830"
          cy="585"
          rx="620"
          ry="74"
          fill="#A1A1AA"
          opacity=".1"
          filter="url(#fog-blur)"
        />
        <path
          d="M0 690C126 638 232 656 350 590C458 530 548 574 654 622C772 675 842 572 962 552C1082 532 1186 612 1302 578C1412 546 1502 572 1600 540V900H0Z"
          fill="url(#mountain-mid)"
          filter="url(#mountain-blur-mid)"
        />
        <path
          d="M0 770C148 714 250 758 386 706C512 658 620 704 736 748C864 796 956 694 1090 690C1222 686 1338 756 1460 724C1522 708 1570 716 1600 706V900H0Z"
          fill="url(#mountain-near)"
        />
      </svg>

      <img
        className={`background-photo ${imageLoaded ? 'is-loaded' : ''}`}
        src={`${import.meta.env.BASE_URL}assets/yosemite-night.jpg`}
        alt=""
        draggable={false}
        onLoad={() => setImageLoaded(true)}
        onError={() => setImageLoaded(false)}
      />

      <div className="background-haze" />
      <div className="background-vignette" />
      <canvas ref={canvasRef} className="starfield-canvas" />
      <div className="background-grain" />
    </div>
  );
}
