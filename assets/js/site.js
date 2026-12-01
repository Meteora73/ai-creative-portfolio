(() => {
  "use strict";

  const box = document.querySelector("#lightbox");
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

  for (const button of document.querySelectorAll("button[data-bvid]")) {
    button.addEventListener("click", () => {
      const { bvid, title } = button.dataset;
      openBox(button, makeBilibiliPlayer(bvid, title), bvid);
    });
  }

  for (const button of document.querySelectorAll("button[data-image]")) {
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

  window.gsap?.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
    gsap.from(".hero-line > span", { yPercent: 105, duration: .64, ease: "power3.out", clearProps: "transform" });
  });
})();
