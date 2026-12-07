import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { supabase } from '../lib/supabase';
import './CategorySlider.css';

gsap.registerPlugin(ScrollTrigger);

function slugify(text = '') {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function pickCategoryOwnImage(cat) {
  if (!cat || typeof cat !== 'object') return '';
  return (
    cat.image_url ||
    cat.image ||
    cat.photo_url ||
    cat.photo ||
    cat.thumbnail_url ||
    cat.thumbnail ||
    cat.cover_url ||
    cat.icon_url ||
    ''
  );
}

function pickProductImage(product) {
  if (!product) return '';
  const imgs = Array.isArray(product.product_images)
    ? [...product.product_images].sort(
        (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
      )
    : [];
  const front = imgs.find((i) => i.view_type?.toLowerCase() === 'front');
  return (
    front?.image_url ||
    imgs[0]?.image_url ||
    product.image_url ||
    product.image ||
    ''
  );
}

export default function CategorySlider() {
  const sectionRef = useRef(null);
  const trackRef = useRef(null);
  const [searchParams] = useSearchParams();
  const [stories, setStories] = useState([]);

  const activeSubcategory = searchParams.get('subcategory') || 'ALL';

  useEffect(() => {
    let active = true;

    async function loadCategories() {
      try {
        const [catRes, prodRes] = await Promise.all([
          supabase.from('categories').select('*').order('name', { ascending: true }),
          supabase
            .from('products')
            .select(
              'id, name, category_id, image_url, product_images(image_url, view_type, sort_order)'
            )
            .eq('status', 'published'),
        ]);

        if (!active) return;

        const dbCategories = catRes.data || [];
        const products = prodRes.data || [];

        const fallbackProductByCatId = {};
        for (const prod of products) {
          const img = pickProductImage(prod);
          if (prod.category_id && img && !fallbackProductByCatId[prod.category_id]) {
            fallbackProductByCatId[prod.category_id] = img;
          }
        }

        const mapped = dbCategories.map((cat, idx) => {
          const name = cat.name || cat.title || 'Category';
          const slug = cat.slug || slugify(name) || cat.id;
          return {
            id: cat.id || `cat-${idx}`,
            name,
            slug,
            image: pickCategoryOwnImage(cat) || fallbackProductByCatId[cat.id] || '',
          };
        });

        setStories(mapped);
      } catch {
        setStories([]);
      }
    }

    loadCategories();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track || stories.length === 0) return;

    const ctx = gsap.context(() => {
      const overflow = track.scrollWidth - section.clientWidth;

      let motionAnim;
      if (overflow > 20) {
        motionAnim = gsap.to(track, {
          x: -overflow,
          duration: Math.max(6, overflow / 35),
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
          paused: true,
        });
      } else {
        // Gentle side-by-side sway when only 1 or a few categories exist
        motionAnim = gsap.to(track, {
          x: 18,
          duration: 2.6,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
          paused: true,
        });
      }

      ScrollTrigger.create({
        trigger: section,
        start: 'top 95%',
        end: 'bottom top',
        onEnter: () => motionAnim.play(),
        onEnterBack: () => motionAnim.play(),
        onLeave: () => motionAnim.pause(),
        onLeaveBack: () => motionAnim.pause(),
      });

      const pauseOnHover = () => motionAnim.pause();
      const resumeOnLeave = () => {
        const rect = section.getBoundingClientRect();
        if (rect.top < window.innerHeight && rect.bottom > 0) {
          motionAnim.play();
        }
      };

      section.addEventListener('mouseenter', pauseOnHover);
      section.addEventListener('mouseleave', resumeOnLeave);

      return () => {
        section.removeEventListener('mouseenter', pauseOnHover);
        section.removeEventListener('mouseleave', resumeOnLeave);
      };
    }, sectionRef);

    return () => ctx.revert();
  }, [stories]);

  if (stories.length === 0) return null;

  return (
    <section
      ref={sectionRef}
      className="ig-stories-section"
      aria-label="Categories"
    >
      <div ref={trackRef} className="ig-stories-track">
        {stories.map((item) => {
          const isActive = activeSubcategory === item.slug;

          return (
        <Link
  key={item.id}
  to={`/category/${encodeURIComponent(item.slug)}`}
  className={`ig-story-item ${isActive ? 'is-active' : ''}`}
>
              <span className="ig-story-ring">
                <span className="ig-story-avatar">
                  {item.image ? (
                    <img src={item.image} alt={item.name} loading="lazy" />
                  ) : (
                    <span className="ig-story-initial">
                      {item.name.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                </span>
              </span>
              <span className="ig-story-label">{item.name}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}