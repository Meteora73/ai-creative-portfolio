(() => {
  "use strict";

  const box = document.querySelector("#lightbox");
  const boxTitle = box.querySelector("#lightbox-title");
  const boxContent = box.querySelector("#lightbox-content");
  let boxOpener;

  function openBox(opener, media) {
    boxOpener = opener;
    boxTitle.textContent = opener.dataset.title;
    boxContent.replaceChildren(media);
    box.showModal();
    document.body.classList.add("dialog-open");
  }

  box.querySelector(".close-button").addEventListener("click", () => box.close());
  box.addEventListener("click", event => {
    if (event.target !== box) return;
    const bounds = box.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) box.close();
  });
  box.addEventListener("close", () => {
    boxContent.replaceChildren();
    document.body.classList.remove("dialog-open");
    boxOpener?.focus({ preventScroll: true });
  });

  for (const button of document.querySelectorAll("button[data-image]")) {
    button.addEventListener("click", () => {
      const image = document.createElement("img");
      image.alt = button.dataset.title;
      image.src = `assets/img/${button.dataset.image}.webp`;
      openBox(button, image);
    });
  }

  const tracks = document.querySelectorAll(".gallery-track");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  for (const track of tracks) {
    const gallery = track.closest(".gallery");
    const slides = [...track.querySelectorAll(".gallery-slide")];
    const controls = gallery.querySelector(".gallery-controls");
    const previous = controls.querySelector('[data-gallery-step="-1"]');
    const next = controls.querySelector('[data-gallery-step="1"]');
    const counter = controls.querySelector(".gallery-count");
    const rotation = controls.querySelector("[data-gallery-rotation]");
    const announcement = gallery.querySelector(".gallery-announcement");
    let active = -1;
    let scrollFrame = 0;
    let drag;
    let suppressClick = false;
    let rotating = !reducedMotion.matches;
    let galleryInView = false;
    let mouseOverGallery = false;
    let rotationTimer;
    let rotationDirection = 1;

    function nearestSlide() {
      const left = track.scrollLeft;
      return slides.reduce((nearest, slide, index) => {
        const distance = Math.abs(slide.offsetLeft - left);
        return distance < Math.abs(slides[nearest].offsetLeft - left) ? index : nearest;
      }, 0);
    }

    function updateActive() {
      const index = nearestSlide();
      if (active === index) return;
      slides[active]?.removeAttribute("data-active");
      active = index;
      slides[active].setAttribute("data-active", "");
      previous.disabled = active === 0;
      next.disabled = active === slides.length - 1;
      const position = String(active + 1).padStart(2, "0");
      counter.textContent = `${position} / ${slides.length}`;
      const caption = slides[active].querySelector("figcaption strong").textContent;
      announcement.textContent = `第 ${active + 1} 张，共 ${slides.length} 张，${caption}`;
    }

    function scrollToSlide(index) {
      const target = Math.max(0, Math.min(slides.length - 1, index));
      track.scrollTo({ left: slides[target].offsetLeft, behavior: reducedMotion.matches ? "instant" : "smooth" });
    }

    function planRotation() {
      clearTimeout(rotationTimer);
      if (!rotating || !galleryInView || mouseOverGallery || document.hidden || box.open) return;
      rotationTimer = setTimeout(() => {
        if (active === 0) rotationDirection = 1;
        if (active === slides.length - 1) rotationDirection = -1;
        scrollToSlide(active + rotationDirection);
        planRotation();
      }, 4400);
    }

    function setRotation(enabled) {
      rotating = enabled;
      rotation.textContent = enabled ? "暂停轮播" : "开始轮播";
      announcement.setAttribute("aria-live", enabled ? "off" : "polite");
      planRotation();
    }

    function selectManually(index) {
      setRotation(false);
      scrollToSlide(index);
    }

    previous.addEventListener("click", () => selectManually(active - 1));
    next.addEventListener("click", () => selectManually(active + 1));
    rotation.addEventListener("click", () => setRotation(!rotating));
    track.addEventListener("pointerenter", event => {
      if (event.pointerType !== "mouse") return;
      mouseOverGallery = true;
      planRotation();
    });
    track.addEventListener("pointerleave", event => {
      if (event.pointerType !== "mouse") return;
      mouseOverGallery = false;
      planRotation();
    });
    track.addEventListener("focusin", () => setRotation(false));
    track.addEventListener("wheel", event => {
      if (event.deltaX || event.shiftKey) setRotation(false);
    }, { passive: true });
    document.addEventListener("visibilitychange", planRotation);
    reducedMotion.addEventListener("change", event => {
      rotation.hidden = event.matches;
      if (event.matches) setRotation(false);
    });
    track.addEventListener("scroll", () => {
      if (scrollFrame) return;
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        updateActive();
      });
    }, { passive: true });
    track.addEventListener("keydown", event => {
      if (event.target !== track) return;
      const destinations = {
        ArrowLeft: active - 1,
        ArrowRight: active + 1,
        Home: 0,
        End: slides.length - 1
      };
      if (typeof destinations[event.key] !== "number") return;
      event.preventDefault();
      selectManually(destinations[event.key]);
    });

    track.addEventListener("pointerdown", event => {
      setRotation(false);
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      suppressClick = false;
      drag = { id: event.pointerId, start: event.clientX, left: track.scrollLeft, moved: false };
    });
    track.addEventListener("pointermove", event => {
      if (drag?.id !== event.pointerId) return;
      const distance = event.clientX - drag.start;
      if (!drag.moved && Math.abs(distance) < 7) return;
      if (!drag.moved) {
        drag.moved = true;
        track.setPointerCapture(event.pointerId);
        track.classList.add("is-dragging");
      }
      track.scrollLeft = drag.left - distance;
    });

    function finishDrag(event) {
      if (drag?.id !== event.pointerId) return;
      const moved = drag.moved;
      drag = undefined;
      if (!moved) return;
      const destination = nearestSlide();
      track.classList.remove("is-dragging");
      scrollToSlide(destination);
      suppressClick = true;
    }
    track.addEventListener("pointerup", finishDrag);
    track.addEventListener("pointercancel", finishDrag);
    track.addEventListener("lostpointercapture", finishDrag);
    track.addEventListener("pointerleave", () => {
      if (!drag?.moved) drag = undefined;
    });
    track.addEventListener("click", event => {
      if (!suppressClick || event.detail === 0) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    }, true);

    controls.hidden = false;
    rotation.hidden = reducedMotion.matches;
    setRotation(rotating);
    updateActive();
    const galleryObserver = new IntersectionObserver(([entry]) => {
      galleryInView = entry.intersectionRatio >= .35;
      planRotation();
    }, { threshold: .35 });
    galleryObserver.observe(track);
  }

  const motion = window.gsap;
  const scrollTrigger = window.ScrollTrigger;
  if (!motion || !scrollTrigger) return;
  motion.registerPlugin(scrollTrigger);
  motion.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
    const entrance = motion.timeline({ defaults: { ease: "power3.out" } });
    entrance
      .from(".hero h1 span", { yPercent: 108, duration: .86, clearProps: "transform" })
      .from(".hero-role, .hero-summary, .hero-actions", {
        y: 25, opacity: .28, stagger: .09, duration: .68, clearProps: "opacity,transform"
      }, "-=.62")
      .from(".hero-note", {
        y: 19, opacity: .40, stagger: .12, duration: .7, clearProps: "opacity,transform"
      }, "-=.58");

    for (const heading of document.querySelectorAll(".section-head h2, .works-heading h2, .ip-heading")) {
      motion.from(heading, {
        y: 28, opacity: .26, duration: .72, ease: "power2.out",
        clearProps: "opacity,transform",
        scrollTrigger: { trigger: heading, start: "top 96%", once: true }
      });
    }

    motion.from(".gallery-track", {
      clipPath: "inset(0 14% 0 0)",
      opacity: .60,
      y: 29,
      duration: .88,
      ease: "power3.out",
      clearProps: "clipPath,opacity,transform",
      scrollTrigger: { trigger: ".gallery-track", start: "top 88%", once: true }
    });

    for (const group of document.querySelectorAll(".feature-grid, .reel-grid, .project-list, .auto-works")) {
      const projects = [...group.querySelectorAll("[data-project-reveal]")];
      projects.forEach((project, index) => {
        const reveal = motion.timeline({
          delay: group.matches(".project-list") ? 0 : (index % 2) * .13,
          scrollTrigger: { trigger: project, start: "top 90%", once: true }
        });
        reveal.from(project, {
          y: 33, opacity: .43, duration: .76, ease: "power3.out", clearProps: "opacity,transform"
        }, 0);
        const media = project.querySelector(".inline-player");
        if (media) {
          reveal.from(media, {
            clipPath: "inset(0 17% 16% 0 round 7px)", duration: .82, ease: "power2.out", clearProps: "clipPath"
          }, 0);
        }
      });
    }
  });
})();
