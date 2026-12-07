
import { useEffect, useRef } from 'react';
import gsap from 'gsap';

function Hero() {
  const heroRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.hero-content > *', {
        y: 35,
        opacity: 0,
        duration: 1,
        stagger: 0.18,
        ease: 'power3.out',
        delay: 0.2,
      });
    }, heroRef);

    return () => ctx.revert();
  }, []);

  return (
    <section className="hero" ref={heroRef}>
      <div className="hero-image">
        <img
          src="https://images.unsplash.com/photo-1539109136881-3be0616acf4b?w=2000&q=90"
          alt="VAYRA fashion collection"
        />
      </div>

      <div className="hero-overlay" />

      <div className="hero-content">
        <span className="hero-label">THE NEW COLLECTION — 2026</span>

        <h1>
          Elegance in
          <br />
          Every <i>Detail.</i>
        </h1>

        <p>
          Discover timeless silhouettes and effortless
          sophistication, designed for the modern woman.
        </p>

        <a href="#collections" className="hero-button">
          EXPLORE COLLECTION
          <span>↗</span>
        </a>
      </div>

      <div className="hero-bottom">
        <span>01 / 03</span>
        <span>VAYRA WEARS — TIMELESS BY DESIGN</span>
      </div>
    </section>
  );
}

export default Hero;
