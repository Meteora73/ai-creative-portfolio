(() => {
  "use strict";

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
  const motion = window.gsap;
  const scrollTrigger = window.ScrollTrigger;
  const box = document.querySelector("#lightbox");
  const hostedMedia = document.documentElement.dataset.media === "bilibili";
  const wall = document.querySelector(".wall-rack");
  const wallTabs = [...document.querySelectorAll(".wall-tabs [role=tab]")];
  const wallPanels = [...wall.querySelectorAll(".wall-panel")];
  const previews = [...document.querySelectorAll("video[data-src]")];
  let hoveredVideo = null;
  let activeWall = 0;
  let wallPaused = reduced.matches;
  let wallTransition;

  function inViewport(element) {
    const bounds = element.getBoundingClientRect();
    return bounds.height > 0 && bounds.width > 0 && bounds.bottom > 0 &&
      bounds.right > 0 && bounds.top < innerHeight && bounds.left < innerWidth;
  }

  function playPreview(video) {
    if (!video.hasAttribute("src")) video.src = video.dataset.src;
    if (video.paused) video.play().catch(() => {});
  }

  function releaseVideo(video) {
    video.pause();
    video.removeAttribute("src");
    video.load();
  }

  function syncPreviews() {
    if (hostedMedia) return;
    const wallVideo = wallPanels[activeWall].querySelector("video");
    for (const video of previews) {
      const active = video === wallVideo ? !wallPaused : video === hoveredVideo && !reduced.matches;
      if (active && !document.hidden && !box.open && inViewport(video)) playPreview(video);
      else if (video !== wallVideo && video.hasAttribute("src")) releaseVideo(video);
      else video.pause();
    }
  }

  if (!hostedMedia) {
    const observer = new IntersectionObserver(syncPreviews);
    previews.forEach(video => observer.observe(video));
    document.addEventListener("visibilitychange", syncPreviews);
  }

  const wallPlay = document.querySelector(".wall-play");

  function paintWallPlay() {
    if (hostedMedia) {
      wallPlay.hidden = !wallPanels[activeWall].dataset.bvid;
      wallPlay.textContent = "播放 B 站视频";
      wallPlay.removeAttribute("aria-pressed");
      return;
    }
    wallPlay.textContent = wallPaused ? "播放动态预览" : "暂停动态预览";
    wallPlay.setAttribute("aria-pressed", String(wallPaused));
  }

  wallPlay.addEventListener("click", () => {
    if (hostedMedia) {
      const panel = wallPanels[activeWall];
      if (!panel.dataset.bvid) return;
      wallPlay.dataset.title = panel.querySelector("h3").textContent;
      openBilibiliBox(wallPlay, panel.dataset.bvid);
      return;
    }
    wallPaused = !wallPaused;
    paintWallPlay();
    syncPreviews();
  });
  paintWallPlay();

  function finishWallSwitch() {
    wallPanels.forEach((panel, index) => {
      panel.hidden = index !== activeWall;
      panel.inert = index !== activeWall;
      panel.style.removeProperty("clip-path");
    });
  }

  function selectWall(index, focus = false) {
    if (focus) wallTabs[index].focus({ preventScroll: true });
    if (activeWall === index) return;
    wallTransition?.kill();
    finishWallSwitch();
    const oldPanel = wallPanels[activeWall];
    activeWall = index;
    const panel = wallPanels[index];
    const animate = motion && !reduced.matches && inViewport(oldPanel);
    wallTabs.forEach((tab, i) => {
      tab.setAttribute("aria-selected", String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
    });
    oldPanel.classList.remove("is-active");
    oldPanel.inert = true;
    oldPanel.setAttribute("aria-hidden", "true");
    panel.hidden = false;
    panel.inert = false;
    panel.removeAttribute("aria-hidden");
    panel.classList.add("is-active");
    if (animate) {
      wallTransition = motion.fromTo(panel,
        { clipPath: "inset(0 0 0 100%)" },
        { clipPath: "inset(0 0 0 0%)", duration: .52, ease: "power3.inOut", onComplete: finishWallSwitch }
      );
    } else {
      finishWallSwitch();
    }
    paintWallPlay();
    syncPreviews();
  }

  wallTabs.forEach((tab, index) => {
    tab.addEventListener("click", () => selectWall(index));
    tab.addEventListener("keydown", event => {
      const nextByKey = {
        ArrowRight: (index + 1) % wallTabs.length,
        ArrowLeft: (index - 1 + wallTabs.length) % wallTabs.length,
        Home: 0,
        End: wallTabs.length - 1
      };
      const next = nextByKey[event.key];
      if (typeof next !== "number") return;
      event.preventDefault();
      selectWall(next, true);
    });
  });

  let smooth;
  const boxTitle = box.querySelector("#lightbox-title");
  const boxContent = box.querySelector("#lightbox-content");
  const boxWatch = box.querySelector("#lightbox-watch");
  let boxOpener;

  function openBox(opener, media, bvid) {
    boxOpener = opener;
    boxTitle.textContent = opener.dataset.title;
    boxWatch.hidden = !bvid;
    if (bvid) boxWatch.href = `https://www.bilibili.com/video/${bvid}/`;
    boxContent.replaceChildren(media);
    box.showModal();
    document.body.classList.add("dialog-open");
    smooth?.stop();
    syncPreviews();
  }

  function makeBilibiliPlayer(bvid, title) {
    const iframe = document.createElement("iframe");
    const url = new URL("https://player.bilibili.com/player.html");
    url.searchParams.set("bvid", bvid);
    url.searchParams.set("autoplay", "0");
    iframe.title = `B 站播放器 · ${title}`;
    iframe.allow = "autoplay; fullscreen; picture-in-picture";
    iframe.allowFullscreen = true;
    iframe.src = url.href;
    return iframe;
  }

  function openBilibiliBox(opener, bvid) {
    openBox(opener, makeBilibiliPlayer(bvid, opener.dataset.title), bvid);
  }

  box.querySelector(".close-button").addEventListener("click", () => box.close());
  box.addEventListener("click", event => {
    if (event.target !== box) return;
    const bounds = box.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) box.close();
  });
  box.addEventListener("close", () => {
    const video = boxContent.querySelector("video");
    if (video) releaseVideo(video);
    boxContent.replaceChildren();
    document.body.classList.remove("dialog-open");
    smooth?.start();
    boxOpener?.focus({ preventScroll: true });
    syncPreviews();
  });

  for (const button of document.querySelectorAll(".short-media")) {
    const preview = button.querySelector("video, img");
    if (hostedMedia) {
      if (button.dataset.bvid) {
        button.addEventListener("click", () => openBilibiliBox(button, button.dataset.bvid));
      } else {
        const cover = document.createElement("div");
        cover.className = button.className;
        cover.append(preview);
        button.replaceWith(cover);
      }
      continue;
    }
    button.addEventListener("pointerenter", event => {
      if (finePointer.matches && event.pointerType === "mouse" && !reduced.matches) {
        hoveredVideo = preview;
        syncPreviews();
      }
    });
    button.addEventListener("pointerleave", () => {
      if (hoveredVideo === preview) hoveredVideo = null;
      syncPreviews();
    });
    button.addEventListener("click", () => {
      hoveredVideo = null;
      const video = document.createElement("video");
      video.setAttribute("aria-label", button.dataset.title);
      video.controls = true;
      video.playsInline = true;
      video.preload = "none";
      video.poster = preview.poster;
      video.src = preview.dataset.src;
      openBox(button, video);
      video.play().catch(() => {});
    });
  }
  if (hostedMedia && document.querySelector(".short-media[data-bvid]")) {
    document.querySelector(".hosted-media-note").textContent = "点开有播放按钮的作品，使用 B 站播放器观看。";
  }

  for (const button of document.querySelectorAll(".gallery button")) {
    button.addEventListener("click", () => {
      const image = document.createElement("img");
      image.alt = button.dataset.title;
      image.src = `assets/img/${button.dataset.image}.webp`;
      openBox(button, image);
    });
  }

  const compare = document.querySelector("#compare-range");
  function paintCompare() {
    compare.parentElement.style.setProperty("--split", `${compare.value}%`);
    compare.setAttribute("aria-valuetext", `${compare.value}% 彩色`);
  }
  compare.addEventListener("input", paintCompare);
  paintCompare();

  const film = document.querySelector("#film-player");
  const filmPlay = film.querySelector("button");
  const filmStatus = document.querySelector("#film-status");
  const filmReset = document.querySelector("#film-reset");
  let player;
  filmPlay.addEventListener("click", () => {
    player = makeBilibiliPlayer("BV12QTb61EP5", "达成成就：天空即为极限");
    film.append(player);
    filmPlay.hidden = true;
    filmReset.hidden = false;
    filmStatus.textContent = "如播放器无法打开，可在 B 站观看。";
    filmStatus.hidden = false;
    player.focus({ preventScroll: true });
  });
  filmReset.addEventListener("click", () => {
    player?.remove();
    filmReset.hidden = true;
    filmStatus.hidden = true;
    filmPlay.hidden = false;
    filmPlay.focus({ preventScroll: true });
  });

  const routines = [
    { until: 6, activity: "已经睡着了", lines: ["「嘘，灯留一盏就好。」", "「被子给我留一半。」", "「有话明早再说也行。」"] },
    { until: 9, activity: "在客厅吃早餐", lines: ["「先吃点东西，再开始忙。」", "「窗边的位子给你留着呢。」", "「你想喝热的还是凉的？」"] },
    { until: 12, activity: "在窗边读书", lines: ["「这一页看完就陪你。」", "「阳光刚好照到书角。」", "「这本我给你也留了个书签。」"] },
    { until: 14, activity: "在客厅休息", lines: ["「坐一会儿吧，我给你留了位置。」", "「午饭吃过了？那就歇两分钟。」", "「靠垫在沙发右边，要的话自己拿。」"] },
    { until: 17, activity: "在咖啡店打工", lines: ["「这杯算我请，下次你来帮忙。」", "「我今天记住了好几个客人的口味。」", "「等我把这一单做完。」"] },
    { until: 19, activity: "在外滩散步", lines: ["「再走几步，江面就看得见了。」", "「风有点大，要回去拿外套吗？」", "「别赶路，我想等灯亮一下。」"] },
    { until: 22, activity: "在迪士尼看夜景", lines: ["「城堡的灯亮了，往这边看。」", "「夜里人少一点，正好慢慢走。」", "「我想在这里再站一会儿。」"] },
    { until: 24, activity: "在客厅读睡前故事", lines: ["「再念一页，今天就读到这儿。」", "「早点睡，明天醒了再一起出门。」", "「晚安。窗帘我来拉。」"] }
  ];
  const clock = document.querySelector("#local-clock");
  const activity = document.querySelector("#midila-activity");
  const quote = document.querySelector("#midila-quote");
  const clockFormat = new Intl.DateTimeFormat("zh-CN", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

  function updateClock() {
    const now = new Date();
    const routine = routines.find(item => now.getHours() < item.until);
    clock.textContent = clockFormat.format(now);
    clock.dateTime = clock.textContent;
    activity.textContent = routine.activity;
    quote.textContent = routine.lines[(now.getDate() + now.getHours()) % routine.lines.length];
  }
  updateClock();
  setInterval(updateClock, 15000);

  const projects = [...document.querySelectorAll(".project[data-tools]")];
  const toolButtons = [...document.querySelectorAll("[data-tool]")];
  const results = document.querySelector("#tool-results");
  const resultLabel = document.querySelector("#tool-result-label");
  const resultLinks = document.querySelector("#tool-result-links");
  let chosenTool;
  let hoverTool;
  let focusTool;

  function paintTools() {
    const tool = hoverTool || chosenTool || focusTool;
    const matches = [];
    projects.forEach((project, index) => {
      if (!project.id) project.id = `work-${index + 1}`;
      const match = !!tool && project.dataset.tools.split(",").includes(tool.dataset.tool);
      project.classList.toggle("tool-highlight", match);
      if (match) matches.push(project);
    });
    toolButtons.forEach(button => button.setAttribute("aria-pressed", String(button === chosenTool)));
    results.hidden = !tool;
    if (!tool) return;
    resultLabel.textContent = `${tool.textContent} · 相关作品`;
    const links = matches.map(project => {
      const link = document.createElement("a");
      link.href = `#${project.id}`;
      link.textContent = project.querySelector("h3").textContent;
      const index = wallPanels.indexOf(project);
      if (index !== -1) link.addEventListener("click", () => selectWall(index));
      return link;
    });
    resultLinks.replaceChildren(...links);
  }

  for (const tool of toolButtons) {
    tool.addEventListener("focus", () => { focusTool = tool.matches(":focus-visible") ? tool : null; paintTools(); });
    tool.addEventListener("blur", () => { focusTool = null; paintTools(); });
    tool.addEventListener("pointerenter", event => {
      if (event.pointerType === "mouse") { hoverTool = tool; paintTools(); }
    });
    tool.addEventListener("pointerleave", () => {
      if (hoverTool === tool) { hoverTool = null; paintTools(); }
    });
    tool.addEventListener("click", () => { chosenTool = chosenTool === tool ? null : tool; paintTools(); });
  }
  paintTools();

  reduced.addEventListener("change", () => {
    wallPaused = reduced.matches;
    if (reduced.matches) {
      hoveredVideo = null;
      wallTransition?.kill();
      finishWallSwitch();
    }
    paintWallPlay();
    syncPreviews();
  });

  if (!motion || !scrollTrigger) return;
  motion.registerPlugin(scrollTrigger);
  const responsive = motion.matchMedia();
  responsive.add("(prefers-reduced-motion: no-preference)", () => {
    motion.from(".hero-line > span", { yPercent: 107, duration: .82, ease: "power4.out", stagger: .1, clearProps: "transform" });
  });
  responsive.add("(min-width: 900px) and (min-height: 590px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
    const workflow = document.querySelector(".workflow");
    const inner = workflow.querySelector(".workflow-inner");
    const track = workflow.querySelector(".workflow-track");
    const viewport = workflow.querySelector(".workflow-viewport");
    const steps = [...track.children];
    const bar = workflow.querySelector(".flow-progress i");
    workflow.classList.add("is-pinned");
    const distance = () => Math.max(0, track.scrollWidth - viewport.clientWidth);
    const paintFlow = progress => {
      const index = Math.min(steps.length - 1, Math.round(progress * (steps.length - 1)));
      steps.forEach((step, i) => step.classList.toggle("is-current", index === i));
      bar.style.transform = `scaleX(${progress})`;
    };
    motion.to(track, {
      x: () => -distance(),
      ease: "none",
      scrollTrigger: {
        trigger: workflow,
        start: () => inner.offsetHeight < innerHeight ? "top top" : "center center",
        end: () => `+=${distance()}`,
        pin: true,
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: trigger => paintFlow(trigger.progress)
      }
    });
    return () => {
      workflow.classList.remove("is-pinned");
      paintFlow(0);
    };
  });

  responsive.add("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
    const cleanups = [];
    const listen = (node, type, handler) => {
      node.addEventListener(type, handler);
      cleanups.push(() => node.removeEventListener(type, handler));
    };

    if (window.Lenis) {
      const lenis = new Lenis({ smoothWheel: true, syncTouch: false, autoResize: true });
      smooth = lenis;
      const raf = time => lenis.raf(time * 1000);
      lenis.on("scroll", scrollTrigger.update);
      motion.ticker.add(raf);
      cleanups.push(() => {
        motion.ticker.remove(raf);
        lenis.destroy();
        smooth = undefined;
      });
    }

    const ring = document.querySelector(".pointer-ring");
    const position = motion.quickSetter(ring, "css");
    let pointerX = 0;
    let pointerY = 0;
    let ringFrame = 0;
    let interactive = false;
    listen(document, "pointermove", event => {
      if (event.pointerType !== "mouse") return;
      pointerX = event.clientX;
      pointerY = event.clientY;
      interactive = Boolean(event.target.closest?.("a,button,input"));
      if (!ringFrame) {
        ringFrame = requestAnimationFrame(() => {
          ringFrame = 0;
          position({ x: pointerX, y: pointerY, xPercent: -50, yPercent: -50 });
          ring.classList.toggle("is-interactive", interactive);
          ring.classList.add("is-visible");
          document.documentElement.classList.add("has-custom-pointer");
        });
      }
    });
    listen(document.documentElement, "pointerleave", () => ring.classList.remove("is-visible"));

    for (const button of document.querySelectorAll(".magnet")) {
      let bounds;
      const moveX = motion.quickTo(button, "x", { duration: .24 });
      const moveY = motion.quickTo(button, "y", { duration: .24 });
      listen(button, "pointerenter", () => { bounds = button.getBoundingClientRect(); });
      listen(button, "pointermove", event => {
        if (event.pointerType !== "mouse" || !bounds) return;
        moveX((event.clientX - bounds.left - bounds.width / 2) * .16);
        moveY((event.clientY - bounds.top - bounds.height / 2) * .22);
      });
      listen(button, "pointerleave", () => { moveX(0); moveY(0); });
    }

    return () => {
      cleanups.forEach(cleanup => cleanup());
      if (ringFrame) cancelAnimationFrame(ringFrame);
      ring.classList.remove("is-visible");
      document.documentElement.classList.remove("has-custom-pointer");
    };
  });
})();
