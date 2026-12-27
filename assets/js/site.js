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

  const tracks = document.querySelectorAll(".gallery-track, [data-mobile-gallery-track]");
  const mobileGallery = matchMedia("(max-width: 739px), (max-width: 959px) and (max-height: 600px) and (hover: none) and (pointer: coarse)");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  function setupHome() {
    const masthead = document.querySelector(".masthead");
    const menu = [...document.querySelectorAll(".mast-inner a")];
    const chapters = menu.map(link => document.querySelector(link.hash));
    const atPageEnd = () => scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    let selected = menu[0];
    let pendingMenuFrame = false;

    function followSection() {
      pendingMenuFrame = false;
      masthead.classList.toggle("on-paper", chapters[1].getBoundingClientRect().top <= masthead.offsetHeight);
      const index = atPageEnd() ? menu.length - 1 :
        chapters.reduce((found, section, i) => section.getBoundingClientRect().top <= innerHeight * .36 ? i : found, 0);
      const current = menu[Math.max(0, index)];
      if (current === selected) return;
      selected.removeAttribute("aria-current");
      current.setAttribute("aria-current", "location");
      selected = current;
    }

    function scheduleMenu() {
      if (pendingMenuFrame) return;
      pendingMenuFrame = true;
      requestAnimationFrame(followSection);
    }

    window.addEventListener("scroll", scheduleMenu, { passive: true });
    window.addEventListener("resize", scheduleMenu);
    window.addEventListener("pageshow", scheduleMenu);
    scheduleMenu();

    for (const opener of document.querySelectorAll("[data-notes]")) {
      const notes = document.getElementById(opener.dataset.notes);
      opener.addEventListener("click", () => {
        notes.showModal();
        document.body.classList.add("dialog-open");
      });
      notes.addEventListener("close", () => {
        document.body.classList.remove("dialog-open");
        opener.focus({ preventScroll: true });
      });
      notes.addEventListener("click", event => {
        if (event.target !== notes) return;
        const r = notes.getBoundingClientRect();
        if (event.clientX < r.left || event.clientX > r.right ||
            event.clientY < r.top || event.clientY > r.bottom) notes.close();
      });
    }

    const demo = document.querySelector(".display video");
    let demoInView = false;
    function syncDemo() {
      if (!demoInView || reducedMotion.matches || document.hidden) {
        demo.pause();
        return;
      }
      if (!demo.hasAttribute("src")) demo.src = demo.dataset.src;
      demo.play().catch(() => {});
    }
    const demoObserver = new IntersectionObserver(([entry]) => {
      demoInView = entry.isIntersecting && entry.intersectionRatio >= .2;
      syncDemo();
    }, { threshold: .2 });
    demoObserver.observe(demo);
    document.addEventListener("visibilitychange", syncDemo);
    reducedMotion.addEventListener("change", syncDemo);

    const hero = document.querySelector(".hero");
    const heroBackdrop = hero.querySelector(".hero-backdrop");
    const heroVideo = heroBackdrop.querySelector("video");
    let heroInView = false;

    function syncHeroVideo() {
      const keepStill = reducedMotion.matches;
      if (keepStill) heroBackdrop.classList.remove("has-played");

      if (keepStill || !heroInView || document.hidden || heroVideo.error) {
        heroVideo.pause();
        return;
      }

      if (!heroVideo.hasAttribute("src")) heroVideo.src = heroVideo.dataset.src;
      heroVideo.play().catch(() => {});
    }

    heroVideo.addEventListener("playing", () => {
      if (reducedMotion.matches || !heroInView || document.hidden) {
        heroVideo.pause();
        return;
      }
      heroBackdrop.classList.add("has-played");
    });
    heroVideo.addEventListener("error", () => heroBackdrop.classList.remove("has-played"));
    const heroObserver = new IntersectionObserver(([entry]) => {
      heroInView = entry.isIntersecting && entry.intersectionRatio >= .15;
      syncHeroVideo();
    }, { threshold: .15 });
    heroObserver.observe(hero);
    document.addEventListener("visibilitychange", syncHeroVideo);
    reducedMotion.addEventListener("change", syncHeroVideo);

  }
  if (document.querySelector(".hero")) setupHome();

  for (const track of tracks) {
    const mobileOnly = track.hasAttribute("data-mobile-gallery-track");
    const gallery = track.closest(mobileOnly ? ".folotoy-project" : ".gallery");
    const slides = [...track.querySelectorAll(mobileOnly ? ".midila-card" : ".gallery-slide")];
    const currentMarkers = slides.map(slide => slide.querySelector("button") ?? slide);
    const controls = gallery.querySelector(".gallery-controls");
    const previous = controls.querySelector('[data-gallery-step="-1"]');
    const next = controls.querySelector('[data-gallery-step="1"]');
    const announcement = gallery.querySelector(".gallery-announcement");
    let active = -1;
    let scrollFrame = 0;
    let drag;
    let suppressClick = false;

    const last = slides.length - 1;
    function scrollRange() {
      return Math.max(0, track.scrollWidth - track.clientWidth);
    }

    function slidePosition(index, range) {
      return mobileOnly ? Math.min(range, slides[index].offsetLeft) : range * index / last;
    }

    function nearestSlide() {
      const range = scrollRange();
      if (!range) return 0;
      if (!mobileOnly) return Math.min(last, Math.max(0, Math.round(track.scrollLeft / range * last)));

      const left = track.scrollLeft;
      const distance = index => Math.abs(left - slidePosition(index, range));
      return slides.reduce((nearest, _, index) => distance(index) < distance(nearest) ? index : nearest, 0);
    }

    function updateActive() {
      if (mobileOnly && !mobileGallery.matches) return;

      const range = scrollRange();
      const atEnd = range > 1 && track.scrollLeft >= range - 1;
      const index = atEnd ? last : Math.min(Math.max(0, last - 1), nearestSlide());
      previous.disabled = track.scrollLeft <= 1;
      next.disabled = range <= 1 || atEnd;
      if (active === index) return;
      if (active !== -1) {
        slides[active].removeAttribute("data-active");
        currentMarkers[active].removeAttribute("aria-current");
        gallery.dataset.galleryDirection = index > active ? "next" : "previous";
      }
      active = index;
      slides[active].setAttribute("data-active", "");
      currentMarkers[active].setAttribute("aria-current", "true");
      const caption = slides[active].querySelector("figcaption :is(strong, h4)").textContent;
      announcement.textContent = `第 ${active + 1} 张，共 ${slides.length} 张，${caption}`;
    }

    function scrollToSlide(index) {
      const target = Math.max(0, Math.min(last, index));
      track.scrollTo({
        left: last ? slidePosition(target, scrollRange()) : 0,
        behavior: reducedMotion.matches ? "instant" : "smooth"
      });
    }

    previous.addEventListener("click", () => scrollToSlide(active - 1));
    next.addEventListener("click", () => scrollToSlide(active + 1));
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
        End: last
      };
      if (typeof destinations[event.key] !== "number") return;
      event.preventDefault();
      scrollToSlide(destinations[event.key]);
    });

    track.addEventListener("pointerdown", event => {
      if (mobileOnly && !mobileGallery.matches) return;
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

    function syncGalleryLayout() {
      const show = !mobileOnly || mobileGallery.matches;
      controls.hidden = !show;
      if (mobileOnly) {
        if (show) {
          track.tabIndex = 0;
        } else {
          track.removeAttribute("tabindex");
          if (active !== -1) {
            slides[active].removeAttribute("data-active");
            currentMarkers[active].removeAttribute("aria-current");
            announcement.textContent = "";
            active = -1;
          }
        }
      }
      updateActive();
    }

    if (mobileOnly) mobileGallery.addEventListener("change", syncGalleryLayout);
    syncGalleryLayout();
    const gallerySize = new ResizeObserver(updateActive);
    gallerySize.observe(track);
  }

  const motion = window.gsap;
  const scrollTrigger = window.ScrollTrigger;
  if (!motion || !scrollTrigger) return;
  motion.registerPlugin(scrollTrigger);
  const responsiveMotion = motion.matchMedia();
  responsiveMotion.add("(min-width: 880px) and (min-height: 660px) and (prefers-reduced-motion: no-preference)", () => {
    const tour = document.querySelector(".midila-tour");
    if (!tour) return;
    const sequence = tour.querySelector(".midila-scroll-sequence");
    const sticky = sequence.querySelector(".midila-sticky");
    const navigation = sticky.querySelector(".midila-navigation");
    const cards = [...sequence.querySelectorAll(".midila-card")].map(card => ({
      card,
      frame: card.querySelector(".midila-story-frame"),
      caption: card.querySelector(".midila-story-caption")
    }));
    const buttons = [...navigation.querySelectorAll("button")];
    const stops = cards.length - 1;
    const clamp = motion.utils.clamp(0, 1);
    let active = -1;

    tour.dataset.stacked = "";
    tour.style.setProperty("--midila-stops", stops);
    navigation.hidden = false;
    cards.forEach(({ frame }, index) => { frame.style.zIndex = cards.length - index; });

    function showDeck(progress) {
      if (!tour.hasAttribute("data-stacked")) return;

      const current = progress * stops;
      const stop = Math.floor(current);
      const phase = clamp((current - stop - .12) / .76);
      const position = stop + phase * phase * (3 - 2 * phase);
      const nearest = Math.min(stops, Math.round(position));
      const fanSpacing = window.innerWidth < 1024 ? 17 : 22;

      cards.forEach(({ frame, caption }, index) => {
        const distance = index - position;
        const behind = Math.min(2.6, Math.max(0, distance));
        const leaving = Math.min(1, Math.max(0, -distance));
        const captionAlpha = clamp((.5 - Math.abs(distance)) / .32);
        const x = fanSpacing * behind - 62 * leaving;
        const y = 14 * behind - 82 * leaving;
        const tilt = 7 * behind - 18 * leaving;
        const scale = 1 - .12 * behind - .10 * leaving;
        const fade = clamp((leaving - .32) / .61);

        frame.style.transform = `translate(${x}%, ${y}px) rotate(${tilt}deg) scale(${scale})`;
        frame.style.opacity = 1 - fade * fade * (3 - 2 * fade);
        frame.style.setProperty("--midila-shade", .12 * behind);
        caption.style.transform = `translateY(${24 * clamp(distance) - 24 * leaving}px)`;
        caption.style.opacity = captionAlpha;
      });

      if (nearest === active) return;
      active = nearest;
      cards.forEach(({ card }, index) => card.setAttribute("aria-hidden", String(index !== active)));
      buttons.forEach((button, index) => button.setAttribute("aria-pressed", String(index === active)));
    }

    const trigger = scrollTrigger.create({
      trigger: sequence,
      start: () => {
        const top = sequence.getBoundingClientRect().top + window.scrollY;
        const overlap = -parseFloat(getComputedStyle(sequence).marginBlockStart);
        return top + overlap - parseFloat(getComputedStyle(sticky).top);
      },
      end: "bottom bottom",
      onRefresh: self => showDeck(self.progress),
      onUpdate: self => showDeck(self.progress)
    });
    showDeck(trigger.progress);

    function goToScene(event) {
      const index = buttons.indexOf(event.currentTarget);
      const position = trigger.start + (trigger.end - trigger.start) * index / stops;
      window.scrollTo({ top: position, behavior: "smooth" });
    }
    buttons.forEach(button => button.addEventListener("click", goToScene));

    return () => {
      delete tour.dataset.stacked;
      trigger.kill();
      buttons.forEach(button => button.removeEventListener("click", goToScene));
      cards.forEach(({ card, frame, caption }) => {
        card.removeAttribute("aria-hidden");
        frame.removeAttribute("style");
        caption.removeAttribute("style");
      });
      tour.style.removeProperty("--midila-stops");
      navigation.hidden = true;
    };
  });

  responsiveMotion.add("(prefers-reduced-motion: no-preference)", () => {
    if (document.querySelector(".hero") && !location.hash && window.scrollY < 40) {
      motion.timeline({ defaults: { ease: "power4.out" } })
        .from(".hero-line > span", {
          yPercent: 110, duration: .58, stagger: .09, clearProps: "transform"
        })
        .from(".hero-roles, .hero-actions", {
          y: 10, opacity: .55, duration: .44, stagger: .07, clearProps: "opacity,transform"
        }, .19);
    }

    if (document.querySelector(".hero")) motion.fromTo(".hero-backdrop", { "--hero-parallax": "0%" }, {
      "--hero-parallax": "6%",
      ease: "none",
      scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true }
    });

    const decorations = document.querySelectorAll(".background-section, .wallpaper-section");
    const observeMotion = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        target.toggleAttribute("data-motion-in-view", isIntersecting);
      }
    });
    decorations.forEach(decoration => observeMotion.observe(decoration));

    const targets = document.querySelectorAll(
      ".product, .midila-card, .reel-card, .feature-card, .auto-still"
    );

    for (const element of targets) {
      const setScrollState = trigger => {
        if (element.matches(".midila-card") && element.closest("[data-stacked]")) {
          delete element.dataset.scrollState;
          return;
        }
        const position = trigger.scroll();
        const state = position < trigger.start ? "below" : position > trigger.end ? "above" : "visible";
        if (element.dataset.scrollState !== state) element.dataset.scrollState = state;
      };
      scrollTrigger.create({
        trigger: element.querySelector(".device-viewport") || element,
        start: element.matches(".product") ? "top 81%" : "top 94%",
        end: element.matches(".product") ? "bottom 23%" : "bottom 6%",
        onRefresh: setScrollState,
        onUpdate: setScrollState
      });
    }

    return () => {
      observeMotion.disconnect();
      decorations.forEach(decoration => decoration.removeAttribute("data-motion-in-view"));
      for (const element of targets) delete element.dataset.scrollState;
    };
  });
})();
