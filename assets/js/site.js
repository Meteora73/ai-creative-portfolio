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
    if (!location.hash && window.scrollY < 40) {
      motion.timeline({ defaults: { ease: "power3.out" } })
        .from(".hero-line > span", { yPercent: 104, duration: .69, stagger: .11, clearProps: "transform" })
        .from(".hero-name, .hero-location, .hero-summary, .hero-actions", {
          y: 13, opacity: .55, duration: .45, stagger: .055, clearProps: "opacity,transform"
        }, .12)
        .from(".hero-index", {
          y: 17, opacity: .62, clipPath: "inset(0 0 10%)", duration: .63, clearProps: "opacity,transform,clipPath"
        }, .21);
    }

    const targets = document.querySelectorAll(
      ".section-head, .works-heading, .skill-row, .experience-list, [data-project-reveal], .auto-group-head, .auto-still"
    );

    for (const element of targets) {
      const setScrollState = trigger => {
        const position = trigger.scroll();
        const state = position < trigger.start ? "below" : position > trigger.end ? "above" : "visible";
        if (element.dataset.scrollState !== state) element.dataset.scrollState = state;
      };
      scrollTrigger.create({
        trigger: element,
        start: element.matches(".reel-card, .gallery") ? "top 90%" : "top 88%",
        end: "bottom 12%",
        onRefresh: setScrollState,
        onUpdate: setScrollState
      });
    }

    return () => {
      for (const element of targets) delete element.dataset.scrollState;
    };
  });
})();
