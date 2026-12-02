(() => {
  "use strict";

  const box = document.querySelector("#lightbox");
  const boxTitle = box.querySelector("#lightbox-title");
  const boxContent = box.querySelector("#lightbox-content");
  const galleryRotation = new Set();
  let boxOpener;

  function openBox(opener, media) {
    boxOpener = opener;
    boxTitle.textContent = opener.dataset.title;
    boxContent.replaceChildren(media);
    box.showModal();
    document.body.classList.add("dialog-open");
    galleryRotation.forEach(plan => plan());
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
    galleryRotation.forEach(plan => plan());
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

  const hero = document.querySelector(".hero");
  const heroBackdrop = hero.querySelector(".hero-backdrop");
  const heroVideo = heroBackdrop.querySelector("video");
  const heroToggle = hero.querySelector(".hero-video-toggle");
  let heroInView = false;
  let heroUserPaused = false;

  function syncHeroVideo() {
    const keepStill = reducedMotion.matches;
    heroToggle.hidden = keepStill || Boolean(heroVideo.error);
    if (keepStill) heroBackdrop.classList.remove("has-played");

    if (keepStill || !heroInView || document.hidden || heroUserPaused || heroVideo.error) {
      heroVideo.pause();
      return;
    }

    if (!heroVideo.hasAttribute("src")) heroVideo.src = heroVideo.dataset.src;
    heroVideo.play().catch(() => {});
  }

  heroVideo.addEventListener("playing", () => {
    if (reducedMotion.matches || !heroInView || document.hidden || heroUserPaused) {
      heroVideo.pause();
      return;
    }
    heroBackdrop.classList.add("has-played");
    heroToggle.dataset.playing = "";
    heroToggle.setAttribute("aria-label", "暂停首屏视频");
  });
  heroVideo.addEventListener("pause", () => {
    delete heroToggle.dataset.playing;
    heroToggle.setAttribute("aria-label", "播放首屏视频");
  });
  heroVideo.addEventListener("error", () => {
    heroBackdrop.classList.remove("has-played");
    heroToggle.hidden = true;
  });
  heroToggle.addEventListener("click", () => {
    heroUserPaused = !heroVideo.paused;
    syncHeroVideo();
  });
  const heroObserver = new IntersectionObserver(([entry]) => {
    heroInView = entry.isIntersecting && entry.intersectionRatio >= .15;
    syncHeroVideo();
  }, { threshold: .15 });
  heroObserver.observe(hero);
  document.addEventListener("visibilitychange", syncHeroVideo);
  reducedMotion.addEventListener("change", syncHeroVideo);

  const tour = document.querySelector(".midila-tour");
  if (tour) {
    const chapters = [...tour.querySelectorAll("button[data-midila-image]")];
    const media = tour.querySelector(".midila-stage-media");
    const caption = tour.querySelector(".midila-stage figcaption");
    const scrollChapters = matchMedia("(min-width: 880px) and (min-height: 660px) and (prefers-reduced-motion: no-preference)");
    let active = 0;
    let requested = 0;
    let scrollIndex = -1;
    let frame = 0;

    function markChapter(index) {
      chapters[active].setAttribute("aria-pressed", "false");
      chapters[index].setAttribute("aria-pressed", "true");
      active = index;
    }

    function showChapter(index) {
      if (index === requested) return;
      requested = index;
      if (index === active) return;

      const chapter = chapters[index];
      const image = new Image(600, 800);
      image.alt = chapter.dataset.midilaAlt;
      image.decoding = "async";
      image.addEventListener("load", () => {
        if (requested !== index || active === index) return;
        const previous = media.lastElementChild;
        const direction = index > active ? "forward" : "backward";
        caption.textContent = chapter.dataset.midilaTitle;
        markChapter(index);

        if (reducedMotion.matches) {
          media.replaceChildren(image);
          return;
        }

        media.dataset.direction = direction;
        previous.setAttribute("aria-hidden", "true");
        previous.className = "midila-stage-outgoing";
        image.className = "midila-stage-incoming";
        image.addEventListener("animationend", () => {
          previous.remove();
          image.classList.remove("midila-stage-incoming");
        }, { once: true });
        media.replaceChildren(previous, image);
      }, { once: true });
      image.addEventListener("error", () => {
        if (requested === index) requested = active;
      }, { once: true });
      image.src = `assets/img/${chapter.dataset.midilaImage}.webp`;
    }

    function updateFromScroll() {
      frame = 0;
      if (!scrollChapters.matches) return;
      const referenceLine = Math.min(230, window.innerHeight * .27);
      const bounds = tour.getBoundingClientRect();
      if (bounds.top > referenceLine || bounds.bottom < referenceLine) return;

      let nearest = 0;
      let distance = Infinity;
      chapters.forEach((chapter, index) => {
        const rect = chapter.getBoundingClientRect();
        const offset = Math.abs(rect.top + rect.height / 2 - referenceLine);
        if (offset < distance) {
          nearest = index;
          distance = offset;
        }
      });

      if (nearest === scrollIndex) return;
      scrollIndex = nearest;
      showChapter(nearest);
    }

    function scheduleChapters() {
      if (!frame && scrollChapters.matches) frame = requestAnimationFrame(updateFromScroll);
    }

    chapters.forEach((chapter, index) => {
      chapter.removeAttribute("aria-current");
      chapter.setAttribute("aria-pressed", String(index === active));
      chapter.addEventListener("click", () => showChapter(index));
    });
    tour.dataset.midilaReady = "";
    window.addEventListener("scroll", scheduleChapters, { passive: true });
    window.addEventListener("resize", scheduleChapters, { passive: true });
    scrollChapters.addEventListener("change", scheduleChapters);
    reducedMotion.addEventListener("change", event => {
      if (!event.matches) return;
      media.querySelector(".midila-stage-outgoing")?.remove();
      media.lastElementChild.classList.remove("midila-stage-incoming");
    });
    scheduleChapters();
  }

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
      if (active !== -1) {
        slides[active].removeAttribute("data-active");
        slides[active].querySelector("button").removeAttribute("aria-current");
        gallery.dataset.galleryDirection = index > active ? "next" : "previous";
      }
      active = index;
      slides[active].setAttribute("data-active", "");
      slides[active].querySelector("button").setAttribute("aria-current", "true");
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
    galleryRotation.add(planRotation);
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
      motion.timeline({ defaults: { ease: "power4.out" } })
        .from(".hero-line > span", {
          yPercent: 110, duration: .58, stagger: .09, clearProps: "transform"
        })
        .from(".hero-roles, .hero-actions", {
          y: 10, opacity: .55, duration: .44, stagger: .07, clearProps: "opacity,transform"
        }, .19);
    }

    motion.fromTo(".hero-backdrop", { "--hero-parallax": "0%" }, {
      "--hero-parallax": "12%",
      ease: "none",
      scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true }
    });

    motion.fromTo(".wallpaper-section", {
      "--tide-x": "3%",
      "--tide-y": "1%",
      "--tide-angle": "-22deg"
    }, {
      "--tide-x": "-8%",
      "--tide-y": "-9%",
      "--tide-angle": "-9deg",
      ease: "none",
      scrollTrigger: { trigger: ".wallpaper-section", start: "top bottom", end: "bottom top", scrub: true }
    });

    const targets = document.querySelectorAll(
      ".section-head, .reel-heading, .works-heading, .ip-feature, .gallery, .reel-card, .feature-card, .project-row, .auto-group-head, .auto-still"
    );

    for (const element of targets) {
      const setScrollState = trigger => {
        const position = trigger.scroll();
        const state = position < trigger.start ? "below" : position > trigger.end ? "above" : "visible";
        if (element.dataset.scrollState !== state) element.dataset.scrollState = state;
      };
      scrollTrigger.create({
        trigger: element,
        start: "top 90%",
        end: "bottom 9%",
        onRefresh: setScrollState,
        onUpdate: setScrollState
      });
    }

    const masthead = document.querySelector(".masthead");
    const updateProgress = trigger => {
      const progress = trigger.progress.toFixed(4);
      masthead.style.setProperty("--reading-progress", progress);
    };
    scrollTrigger.create({
      start: 0,
      end: "max",
      onRefresh: updateProgress,
      onUpdate: updateProgress
    });

    return () => {
      for (const element of targets) delete element.dataset.scrollState;
      masthead.style.removeProperty("--reading-progress");
    };
  });
})();
