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

    // The embedded player's own controls need more room than a two-up phone frame.
    const playerSizes = new ResizeObserver(entries => {
      for (const {target, contentRect} of entries) {
        if (!contentRect.width) continue;
        const ratio = Math.min(1, contentRect.width / 292);
        target.style.setProperty("--player-size", (100 / ratio) + "%");
        target.style.setProperty("--player-scale", ratio);
      }
    });
    for (const player of document.querySelectorAll(".inline-player")) {
      if (player.matches(".vertical-player")) playerSizes.observe(player);
      const embed = player.querySelector("iframe");
      const showPlayer = () => player.classList.remove("loading-player");
      player.classList.add("loading-player");
      // Keep the local cover visible during the player’s own loading screen.
      embed.addEventListener("load", () => setTimeout(showPlayer, 1750), { once:true });
      player.addEventListener("pointerenter", showPlayer, { once:true });
      // A cached frame may already be loaded when deferred scripts run.
      embed.addEventListener("focus", showPlayer, { once:true });
      const fallback = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        fallback.disconnect();
        setTimeout(showPlayer, 4600);
      });
      fallback.observe(player);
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

  function setupShowcase(stage) {
    const screen = stage.querySelector(".screen");
    const video = screen.querySelector("video");
    const shot = screen.querySelector("img");
    const lists = [...stage.querySelectorAll(".thumbs")];
    const play = stage.querySelector(".toggle-play");
    const switcher = stage.querySelector(".switch-mode");
    const heading = stage.querySelector(".scene-heading h2");
    const caption = stage.querySelector(".caption");
    const announce = stage.querySelector("[aria-live]");
    const slideTime = 4800;
    let list = lists[0], scenes = [...list.children], selected = -1;
    let paused = reducedMotion.matches, visible = false;
    let lastFrame = 0, elapsed = 0, frame = 0;
    let expanded, drag, suppressClick = false;
    const movie = () => video && list === lists[0];
    const running = () => visible && !paused && !document.hidden && !box.open;

    function progress(fraction) {
      scenes[selected].style.setProperty("--progress", Math.min(1, Math.max(0, fraction)));
    }

    function select(index, seek = false) {
      const before = selected;
      selected = (index + scenes.length) % scenes.length;
      const target = scenes[selected];
      elapsed = 0;
      scenes.forEach(button => button.setAttribute("aria-pressed", String(button === target)));
      heading.textContent = target.dataset.title;
      caption.textContent = target.dataset.caption;
      if (seek) announce.textContent = target.dataset.title;
      progress(0);
      if (movie()) {
        if (seek) {
          video.poster = target.querySelector("img").src;
          seekTo(Number(target.dataset.time));
        }
      } else {
        const src = target.querySelector("img").src;
        if (shot.src !== src) {
          if (!reducedMotion.matches && before !== -1) {
            const previous = shot.cloneNode();
            previous.alt = "";
            screen.append(previous);
            const fade = previous.animate([{opacity: 1}, {opacity: 0}], {duration: 510, easing: "ease-in-out"});
            fade.onfinish = () => previous.remove();
          }
          shot.src = src;
          shot.alt = target.dataset.title;
        }
      }
      if (!reducedMotion.matches && before !== selected) {
        [heading,caption].forEach((item,i) => {
          item.animate([{opacity: .1, translate: "0 6px"}, {opacity: 1, translate: "0 0"}],
            {duration: 370, delay: i * 45, easing: "ease-out", fill:"backwards"});
        });
      }
    }

    // Some static preview servers send the complete MP4 without HTTP Range support.
    // Keep native streaming on hosts that support it. Only use a Blob if seeking fails.
    let pendingTime = null, localCopy;
    function seekTo(time) {
      pendingTime = time;
      if (!video.src) video.src = video.dataset.src;
      if (video.readyState < 1) {
        video.preload = "auto";
        return;
      }
      applySeek();
    }
    function applySeek() {
      if (pendingTime === null) return;
      if (pendingTime > 0 && (!video.seekable.length || video.seekable.end(0) <= 0)) {
        if (video.readyState < 2 || localCopy) return;
        localCopy = fetch(video.dataset.src).then(response => {
          if (!response.ok) throw new Error("Video unavailable");
          return response.blob();
        }).then(blob => {
          video.src = URL.createObjectURL(blob);
          video.preload = "auto";
          sync();
        }).catch(() => {
          localCopy = undefined;
          pendingTime = null;
          updateVideo();
        });
        return;
      }
      const next = pendingTime;
      pendingTime = null;
      video.currentTime = next;
    }
    video?.addEventListener("loadedmetadata", applySeek);
    video?.addEventListener("canplay", applySeek);

    function updateVideo() {
      if (!movie() || !video.duration || pendingTime !== null) return;
      let current = 0;
      for (let i = 1; i < scenes.length; i++) {
        if (video.currentTime >= +scenes[i].dataset.time) current = i;
      }
      if (current !== selected) select(current);
      const start = +scenes[current].dataset.time;
      const end = current + 1 < scenes.length ? +scenes[current+1].dataset.time : video.duration;
      progress((video.currentTime - start) / (end - start));
    }

    function tick(now) {
      if (!running()) return;
      if (movie()) updateVideo();
      else {
        elapsed += lastFrame ? Math.min(now - lastFrame, 120) : 0;
        if (elapsed >= slideTime) select(selected + 1);
        progress(elapsed / slideTime);
      }
      lastFrame = now;
      frame = requestAnimationFrame(tick);
    }

    function sync() {
      cancelAnimationFrame(frame);
      lastFrame = 0;
      play.toggleAttribute("data-paused", paused);
      play.setAttribute("aria-label", paused ? "开始播放" : "暂停播放");
      if (!running() || !movie()) video?.pause();
      if (!running()) return;
      if (movie()) {
        if (!video.src) video.src = video.dataset.src;
        video.play().catch(error => {
          if (movie() && running() && error.name !== "AbortError") {
            paused = true;
            sync();
          }
        });
      }
      frame = requestAnimationFrame(tick);
    }

    function choose(index) {
      select(index,true);
      sync();
    }
    lists.forEach(group => group.addEventListener("click", event => {
      const item = event.target.closest("[data-scene]");
      if (item && group === list) choose(scenes.indexOf(item));
    }));
    for (const step of stage.querySelectorAll("[data-step]")) {
      step.addEventListener("click", () => choose(selected + +step.dataset.step));
    }
    play.addEventListener("click", () => { paused = !paused; sync(); });
    video?.addEventListener("seeked", updateVideo);
    switcher?.addEventListener("click", () => {
      list = movie() ? lists[1] : lists[0];
      lists.forEach(group => group.hidden = group !== list);
      scenes = [...list.children];
      selected = -1;
      video.hidden = !movie();
      shot.hidden = !!movie();
      switcher.textContent = movie() ? "玩法图集" : "单机实录";
      switcher.setAttribute("aria-label", "切换为" + switcher.textContent);
      screen.setAttribute("aria-label", movie() ? "放大播放" : "放大截图");
      select(0);
      updateVideo();
      sync();
    });
    stage.addEventListener("keydown", event => {
      if (!["ArrowLeft","ArrowRight","Home","End"].includes(event.key)) return;
      event.preventDefault();
      choose(({ArrowLeft:selected-1,ArrowRight:selected+1,Home:0,End:scenes.length-1})[event.key]);
      if (event.target.closest(".thumbs")) scenes[selected].focus({preventScroll:true});
    });
    screen.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0) return;
      drag = { id:event.pointerId, x:event.clientX, y:event.clientY };
      screen.setPointerCapture(event.pointerId);
      suppressClick = false;
    });
    screen.addEventListener("pointercancel", () => { drag = undefined; });
    screen.addEventListener("pointerup", event => {
      if (drag?.id !== event.pointerId) return;
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      drag = undefined;
      if (Math.abs(dx) < 30 || Math.abs(dy) > Math.abs(dx)) return;
      suppressClick = true;
      choose(selected + (dx < 0 ? 1 : -1));
    });
    screen.addEventListener("click", event => {
      if (suppressClick && event.detail) { suppressClick = false; return; }
      screen.dataset.title = movie() ? "米迪拉陪伴养成 · 单机实录" : heading.textContent;
      if (movie()) {
        expanded = document.createElement("video");
        expanded.playsInline = expanded.controls = true;
        expanded.preload = "none";
        expanded.poster = video.poster;
        expanded.src = video.src || video.dataset.src;
        const resume = pendingTime ?? video.currentTime;
        expanded.addEventListener("loadedmetadata", () => {
          if (expanded && resume) expanded.currentTime = resume;
        }, { once: true });
        openBox(screen, expanded);
        expanded.play().catch(() => {});
      } else openBox(screen,shot.cloneNode());
      sync();
    });
    box.addEventListener("close", () => {
      if (expanded) {
        expanded.pause();
        if (expanded.readyState) seekTo(expanded.currentTime);
        expanded = undefined;
      }
      sync();
    });
    reducedMotion.addEventListener("change", () => { paused = reducedMotion.matches; sync(); });
    document.addEventListener("visibilitychange", sync);
    select(0);
    sync();
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(screen);
  }

  const stage = document.querySelector("[data-showcase]");
  if (stage) setupShowcase(stage);

  const motion = window.gsap;
  const scrollTrigger = window.ScrollTrigger;
  if (!motion || !scrollTrigger) return;
  motion.registerPlugin(scrollTrigger);
  const responsiveMotion = motion.matchMedia();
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
      ".product, .reel-card, .feature-card, .auto-still"
    );

    for (const element of targets) {
      const setScrollState = trigger => {
        const position = trigger.scroll();
        const state = position < trigger.start ? "below" : position > trigger.end ? "above" : "visible";
        if (element.dataset.scrollState !== state) element.dataset.scrollState = state;
      };
      scrollTrigger.create({
        trigger: element.querySelector(".device-viewport") || element,
        start: element.matches(".product") ? "top 87%" : "top 94%",
        end: element.matches(".product") ? "bottom 13%" : "bottom 6%",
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
