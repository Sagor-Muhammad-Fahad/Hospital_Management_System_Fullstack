import React, { useCallback, useEffect, useRef, useState } from 'react';
import { HERO_BANNER_SLIDES } from './types';

export interface HeroSlideshowProps {
  isBn: boolean;
  onSelectSection: (sectionId: string) => void;
}

const AUTOPLAY_INTERVAL_MS = 4000;

export const HeroSlideshow: React.FC<HeroSlideshowProps> = ({ isBn, onSelectSection }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);

  const slideCount = HERO_BANNER_SLIDES.length;

  const nextSlide = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % slideCount);
  }, [slideCount]);

  const prevSlide = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + slideCount) % slideCount);
  }, [slideCount]);

  const goToSlide = (idx: number) => {
    setActiveIndex(idx);
  };

  // Continuous automatic playback (resets timer smoothly whenever activeIndex changes)
  useEffect(() => {
    const timer = window.setInterval(nextSlide, AUTOPLAY_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [activeIndex, nextSlide]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      prevSlide();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      nextSlide();
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current !== null && e.changedTouches[0]) {
      const deltaX = e.changedTouches[0].clientX - touchStartX.current;
      if (Math.abs(deltaX) > 45) {
        if (deltaX < 0) nextSlide();
        else prevSlide();
      }
    }
    touchStartX.current = null;
  };

  return (
    <section
      id="hero-slideshow"
      className="hero-slideshow-section"
      role="region"
      aria-roledescription="carousel"
      aria-label={
        isBn
          ? 'আইএসডিবি কেয়ার হাসপাতালের প্রধান ব্যানার স্লাইডশো'
          : 'IsDBCare Hospital featured services slideshow'
      }
      onKeyDown={handleKeyDown}
    >
      <div
        className="hero-slideshow-viewport"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="hero-slideshow-track"
          style={{ transform: `translate3d(-${activeIndex * 100}%, 0, 0)` }}
          aria-live="off"
        >
          {HERO_BANNER_SLIDES.map((slide, idx) => {
            const isActive = idx === activeIndex;
            return (
              <div
                key={slide.id}
                className={`hero-slide${isActive ? ' is-active' : ''}`}
                role="group"
                aria-roledescription="slide"
                aria-label={`${idx + 1} / ${slideCount}: ${isBn ? slide.altBn : slide.altEn}`}
                aria-hidden={!isActive}
              >
                <img
                  src={slide.imageUrl}
                  alt={isBn ? slide.altBn : slide.altEn}
                  className="hero-slide-img"
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                  draggable={false}
                  onClick={() => onSelectSection(slide.targetSection)}
                />
              </div>
            );
          })}
        </div>

        {/* Previous Slide Button */}
        <button
          type="button"
          className="slideshow-arrow slideshow-arrow-prev"
          onClick={prevSlide}
          aria-label={isBn ? 'পূর্ববর্তী স্লাইড' : 'Previous slide'}
          title={isBn ? 'পূর্ববর্তী স্লাইড' : 'Previous slide'}
        >
          <i className="bi bi-chevron-left" aria-hidden="true"></i>
        </button>

        {/* Next Slide Button */}
        <button
          type="button"
          className="slideshow-arrow slideshow-arrow-next"
          onClick={nextSlide}
          aria-label={isBn ? 'পরবর্তী স্লাইড' : 'Next slide'}
          title={isBn ? 'পরবর্তী স্লাইড' : 'Next slide'}
        >
          <i className="bi bi-chevron-right" aria-hidden="true"></i>
        </button>

        {/* Bottom Slide Indicators */}
        <div className="slideshow-controls-bar">
          <div
            className="slideshow-indicators"
            role="tablist"
            aria-label={isBn ? 'স্লাইড নির্বাচন করুন' : 'Choose slide to display'}
          >
            {HERO_BANNER_SLIDES.map((slide, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  className={`slideshow-dot${isActive ? ' active' : ''}`}
                  aria-selected={isActive}
                  aria-label={
                    isBn ? `স্লাইড ${idx + 1} দেখুন` : `Go to slide ${idx + 1} of ${slideCount}`
                  }
                  onClick={() => goToSlide(idx)}
                />
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
