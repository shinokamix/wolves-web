import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play } from '@phosphor-icons/react';

const films = {
  cover: {
    poster: new URL('./media/cover.webp', import.meta.url).href,
    src: new URL('./media/wide.mp4', import.meta.url).href,
  },
  phone: {
    poster: new URL('./media/phone.webp', import.meta.url).href,
    src: new URL('./media/phone.mp4', import.meta.url).href,
  },
  packing: {
    poster: new URL('./media/packing.webp', import.meta.url).href,
    src: new URL('./media/packing.mp4', import.meta.url).href,
  },
  orders: {
    poster: new URL('./media/orders.webp', import.meta.url).href,
    src: new URL('./media/orders.mp4', import.meta.url).href,
  },
  checking: {
    poster: new URL('./media/checking.webp', import.meta.url).href,
    src: new URL('./media/checking.mp4', import.meta.url).href,
  },
  finish: {
    poster: new URL('./media/finish.webp', import.meta.url).href,
    src: new URL('./media/finish.mp4', import.meta.url).href,
  },
};

export function Film({ scene }: { scene: Exclude<keyof typeof films, 'phone'> }) {
  const video = useRef<HTMLVideoElement>(null);
  const paused = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [chapter, setChapter] = useState(0);
  const cover = scene === 'cover';
  const [{ poster, src }] = useState(() =>
    cover && window.matchMedia('(max-width: 700px)').matches ? films.phone : films[scene],
  );

  function play(element: HTMLVideoElement) {
    void element.play().catch((error) => {
      if (error.name !== 'AbortError') paused.current = true;
    });
  }

  useEffect(() => {
    const element = video.current;
    if (!element) return undefined;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    paused.current = motion.matches;
    let visible = false;
    const sync = () => {
      if (!visible || document.hidden || paused.current) element.pause();
      else play(element);
    };
    const updateMotion = () => {
      paused.current = motion.matches;
      sync();
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      sync();
    });
    observer.observe(element);
    motion.addEventListener('change', updateMotion);
    document.addEventListener('visibilitychange', sync);
    return () => {
      observer.disconnect();
      motion.removeEventListener('change', updateMotion);
      document.removeEventListener('visibilitychange', sync);
      element.pause();
    };
  }, [failed]);

  if (failed) return <img className="film" src={poster} alt="" />;

  return (
    <>
      <video
        ref={video}
        className="film"
        muted
        loop
        playsInline
        preload="none"
        src={src}
        poster={poster}
        aria-hidden="true"
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => setFailed(true)}
        onTimeUpdate={
          cover
            ? (event) => {
                const element = event.currentTarget;
                if (element.duration)
                  setChapter(Math.floor((4 * element.currentTime) / element.duration));
              }
            : undefined
        }
      />
      <div className="film-controls">
        {cover && (
          <div className="chapters" aria-hidden="true">
            {[0, 1, 2, 3].map((index) => (
              <span key={index} data-current={index === chapter} />
            ))}
          </div>
        )}
        <button
          type="button"
          className="glass play"
          onClick={() => {
            const element = video.current;
            if (!element) return;
            paused.current = !element.paused;
            if (paused.current) element.pause();
            else play(element);
          }}
          aria-label={playing ? 'Приостановить видео' : 'Воспроизвести видео'}
        >
          {playing ? <Pause size={17} weight="fill" /> : <Play size={17} weight="fill" />}
        </button>
      </div>
    </>
  );
}
