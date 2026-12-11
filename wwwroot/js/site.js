// 정적 사이트용 바닐라 JS — Blazor 런타임 없이 동작합니다.
(() => {
    const root = document.documentElement;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* ---------- Scroll reveal ---------- */
    const revealTargets = document.querySelectorAll("[data-reveal]");
    if ("IntersectionObserver" in window) {
        const io = new IntersectionObserver((entries) => {
            for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                entry.target.classList.add("is-visible");
                io.unobserve(entry.target);
            }
        }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
        revealTargets.forEach((el) => io.observe(el));
    } else {
        revealTargets.forEach((el) => el.classList.add("is-visible"));
    }

    /* ---------- Sky: 밝을 때는 벚꽃비, 어두울 때는 별과 하얀 비 ---------- */
    const canvas = document.querySelector(".sky");
    const ctx = canvas?.getContext("2d");
    if (ctx) {
        let w = 0, h = 0, stars = [], rain = [], petals = [];

        // 꽃잎 한 장을 미리 그려 두고 프레임마다 복사해서 씀
        // bend: 좌우 비대칭, width: 폭, notch: 끝이 파인 깊이
        const makePetal = ({ width, bend, notch }, [base, tip], blur) => {
            const sprite = document.createElement("canvas");
            sprite.width = sprite.height = 96;
            const c = sprite.getContext("2d");
            if (blur) c.filter = `blur(${blur}px)`;
            c.translate(48, 48);
            const fill = c.createLinearGradient(0, 36, 0, -36);
            fill.addColorStop(0, base);
            fill.addColorStop(1, tip);
            c.fillStyle = fill;
            c.beginPath();
            c.moveTo(0, 36);
            c.bezierCurveTo(-width, 18, -width + bend, -30, -10 + bend, -36);
            c.quadraticCurveTo(-3 + bend, -34, bend, -36 + notch);
            c.quadraticCurveTo(3 + bend, -34, 10 + bend, -36);
            c.bezierCurveTo(width + bend, -30, width, 18, 0, 36);
            c.fill();
            // 가운데 결
            c.strokeStyle = "rgba(255, 255, 255, .55)";
            c.lineWidth = 2;
            c.beginPath();
            c.moveTo(0, 30);
            c.quadraticCurveTo(bend * 0.3, 6, bend * 0.8, -16);
            c.stroke();
            return sprite;
        };
        const shapes = [
            { width: 34, bend: 0, notch: 10 },
            { width: 28, bend: 6, notch: 8 },
            { width: 38, bend: -5, notch: 7 },
            { width: 24, bend: -3, notch: 3 },
        ];
        // 흰빛이 도는 sakura 색 [꽃잎 밑동, 끝]
        const tones = [["#ffcbd6", "#fff1f4"], ["#ffd8e0", "#fff8f9"], ["#ffe2e8", "#fffcfd"]];
        const makeSprites = (blur) => shapes.flatMap((shape) => tones.map((tone) => makePetal(shape, tone, blur)));
        const crisp = makeSprites(0), soft = makeSprites(3);

        const makeFlake = () => {
            const near = Math.random() < 0.05; // 눈앞을 스치는 크고 흐린 꽃잎
            const depth = near ? 1 : Math.random() ** 1.7; // 대부분은 멀리 있는 작은 꽃잎
            const sprites = near ? soft : crisp;
            return {
                sprite: sprites[Math.floor(Math.random() * sprites.length)],
                depth,
                x: Math.random() * w,
                y: Math.random() * h,
                size: near ? 26 + Math.random() * 12 : 8 + depth * 12,
                speed: 0.028 + depth * 0.05 + Math.random() * 0.012,
                alpha: near ? 0.8 : 0.75 + depth * 0.25,
                angle: Math.random() * Math.PI * 2,
                spin: (Math.random() - 0.5) * 0.0022,
                flip: Math.random() * Math.PI * 2,
                flipSpeed: 0.0012 + Math.random() * 0.0026,
                phase: Math.random() * Math.PI * 2,
            };
        };

        const makeDrop = (anywhere) => ({
            x: Math.random() * (w + h * 0.3),
            y: anywhere ? Math.random() * h : -40 - Math.random() * h * 0.5,
            length: 26 + Math.random() * 54,
            speed: 0.1 + Math.random() * 0.16,
            alpha: 0.18 + Math.random() * 0.4,
        });

        const resize = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            w = canvas.clientWidth;
            h = canvas.clientHeight;
            canvas.width = w * dpr;
            canvas.height = h * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            stars = Array.from({ length: Math.round(w * h / 22000) }, () => ({
                x: Math.random() * w,
                y: Math.random() * h * 0.8,
                r: 0.6 + Math.random() * 1.3,
                speed: 0.4 + Math.random() * 1.2,
                phase: Math.random() * Math.PI * 2,
            }));
            rain = Array.from({ length: Math.round(w / 34) }, () => makeDrop(true));
            // 먼 것부터 그려 가까운 꽃잎이 위에 오게 함
            petals = Array.from({ length: Math.min(Math.round(w * h / 4500), 360) }, makeFlake)
                .sort((a, b) => a.depth - b.depth);
        };

        const drawPetals = (t, dt) => {
            // 모든 꽃잎이 함께 타는 바람: 잔잔하다가 이따금 세게 붐
            const wind = -0.022 - 0.03 * Math.max(0, Math.sin(t * 0.00037) + Math.sin(t * 0.00091) * 0.5);
            for (const p of petals) {
                const swing = Math.sin(t * 0.0013 + p.phase);
                p.x += (wind * (0.5 + p.depth) + swing * 0.028) * dt;
                p.y += p.speed * (1 - Math.abs(swing) * 0.35) * dt;
                p.angle += p.spin * dt;
                p.flip += p.flipSpeed * dt;
                // 바닥을 지나면 같은 꽃잎을 위에서 다시 떨어뜨림
                if (p.y - p.size > h) { p.y = -p.size - Math.random() * h * 0.15; p.x = Math.random() * w; }
                if (p.x < -p.size) p.x += w + p.size * 2;
                else if (p.x > w + p.size) p.x -= w + p.size * 2;
                ctx.save();
                ctx.globalAlpha = p.alpha;
                ctx.translate(p.x, p.y);
                ctx.rotate(p.angle + swing * 0.5);
                // 폭이 줄었다 늘며 뒤집히는 모습
                ctx.scale(0.3 + 0.7 * Math.abs(Math.cos(p.flip)), 1);
                ctx.drawImage(p.sprite, -p.size / 2, -p.size / 2, p.size, p.size);
                ctx.restore();
            }
        };

        const drawStars = (t, dt) => {
            ctx.fillStyle = "#fff";
            for (const s of stars) {
                ctx.globalAlpha = reduceMotion ? 0.8 : 0.5 + 0.5 * Math.sin(t * 0.001 * s.speed + s.phase);
                ctx.beginPath();
                ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.lineWidth = 1.2;
            ctx.lineCap = "round";
            for (const d of rain) {
                d.y += d.speed * dt;
                d.x -= d.speed * dt * 0.3;
                if (d.y - d.length > h) Object.assign(d, makeDrop(false));
                const trail = ctx.createLinearGradient(d.x, d.y, d.x + d.length * 0.3, d.y - d.length);
                trail.addColorStop(0, `rgba(255, 255, 255, ${d.alpha})`);
                trail.addColorStop(1, "rgba(255, 255, 255, 0)");
                ctx.globalAlpha = 1;
                ctx.strokeStyle = trail;
                ctx.beginPath();
                ctx.moveTo(d.x, d.y);
                ctx.lineTo(d.x + d.length * 0.3, d.y - d.length);
                ctx.stroke();
            }
            ctx.globalAlpha = 1;
        };

        const draw = (t, dt) => {
            ctx.clearRect(0, 0, w, h);
            if (root.dataset.theme === "dark") drawStars(t, dt);
            else drawPetals(t, dt);
        };

        resize();
        window.addEventListener("resize", () => { resize(); if (reduceMotion) draw(0, 0); });
        // 테마가 바뀌면 바로 다시 그려, 전환 원 안에 이전 배경이 비치지 않게 함
        new MutationObserver(() => draw(performance.now(), 0))
            .observe(root, { attributeFilter: ["data-theme"] });
        if (reduceMotion) {
            draw(0, 0);
        } else {
            let last = performance.now();
            const frame = (now) => {
                draw(now, Math.min(now - last, 50));
                last = now;
                requestAnimationFrame(frame);
            };
            requestAnimationFrame(frame);
        }
    }

    /* ---------- Header state & scroll progress ---------- */
    const header = document.querySelector(".site-header");
    const onScroll = () => {
        const max = root.scrollHeight - window.innerHeight;
        root.style.setProperty("--progress", max > 0 ? (window.scrollY / max).toFixed(4) : "0");
        header?.classList.toggle("is-scrolled", window.scrollY > 40);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    /* ---------- Theme: 시스템 / 밝게 / 어둡게 ---------- */
    const themeMenu = document.querySelector(".theme-menu");
    if (themeMenu) {
        const toggle = themeMenu.querySelector(".theme-menu__toggle");
        const items = [...themeMenu.querySelectorAll(".theme-menu__item")];
        const systemDark = window.matchMedia("(prefers-color-scheme: dark)");
        const resolve = (pref) => (pref === "system" ? (systemDark.matches ? "dark" : "light") : pref);

        const applyTheme = (pref) => {
            root.dataset.themePref = pref;
            root.dataset.theme = resolve(pref);
            items.forEach((item) => item.setAttribute("aria-checked", String(item.dataset.themeValue === pref)));
        };

        const setOpen = (open) => {
            themeMenu.classList.toggle("is-open", open);
            toggle.setAttribute("aria-expanded", String(open));
        };

        // (x, y) 에서 원이 퍼지며 새 테마가 드러남
        const changeTheme = (pref, x, y) => {
            const unchanged = resolve(pref) === root.dataset.theme;
            if (unchanged || reduceMotion || !document.startViewTransition) {
                applyTheme(pref);
                return;
            }
            const transition = document.startViewTransition(() => applyTheme(pref));
            transition.ready.then(() => {
                const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
                root.animate(
                    { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
                    { duration: 650, easing: "cubic-bezier(.4, 0, .2, 1)", pseudoElement: "::view-transition-new(root)" });
            }).catch(() => { });
        };

        applyTheme(root.dataset.themePref || "system");

        toggle.addEventListener("click", () => {
            const nav = document.getElementById("nav-toggle");
            if (nav) nav.checked = false; // 모바일 메뉴와 겹치지 않게
            setOpen(!themeMenu.classList.contains("is-open"));
        });
        items.forEach((item) => item.addEventListener("click", (e) => {
            const pref = item.dataset.themeValue;
            try { localStorage.setItem("theme", pref); } catch { }
            // 키보드로 고르면 좌표가 0 이므로 버튼 가운데에서 시작
            const r = toggle.getBoundingClientRect();
            const x = e.clientX || r.left + r.width / 2, y = e.clientY || r.top + r.height / 2;
            setOpen(false);
            toggle.focus();
            changeTheme(pref, x, y);
        }));
        document.addEventListener("click", (e) => { if (!themeMenu.contains(e.target)) setOpen(false); });
        document.addEventListener("keydown", (e) => {
            if (e.key !== "Escape" || !themeMenu.classList.contains("is-open")) return;
            setOpen(false);
            toggle.focus();
        });
        systemDark.addEventListener("change", () => {
            if (root.dataset.themePref === "system") changeTheme("system", innerWidth / 2, 0);
        });
    }

    /* ---------- Page top ---------- */
    document.querySelector(".page-top")?.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });

    /* ---------- Mobile nav: 링크 클릭 시 닫기 ---------- */
    const navToggle = document.getElementById("nav-toggle");
    document.querySelectorAll(".site-nav a").forEach((a) =>
        a.addEventListener("click", () => { if (navToggle) navToggle.checked = false; }));

    /* ---------- Page transition (커튼 닫힘 → 이동) ---------- */
    document.addEventListener("click", (e) => {
        const a = e.target.closest("a[href]");
        if (!a || reduceMotion || e.defaultPrevented) return;
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        if (a.target && a.target !== "_self") return;
        if (a.hasAttribute("download")) return;

        const url = new URL(a.href, location.href);
        if (url.origin !== location.origin) return;
        // 같은 페이지 내 앵커 이동은 부드러운 스크롤만
        if (url.pathname === location.pathname && url.hash) return;

        e.preventDefault();
        root.classList.add("is-leaving");
        setTimeout(() => { location.href = url.href; }, 560);
    });
    // 뒤로가기(bfcache) 복귀 시 커튼 해제
    window.addEventListener("pageshow", (e) => { if (e.persisted) root.classList.remove("is-leaving"); });

    /* ---------- Project card: 포인터를 따라 기우는 홀로그램 카드 ---------- */
    if (!reduceMotion && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        document.querySelectorAll(".project-card").forEach((card) => {
            card.addEventListener("pointermove", (e) => {
                const r = card.getBoundingClientRect();
                const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
                card.style.setProperty("--mx", `${x * 100}%`);
                card.style.setProperty("--my", `${y * 100}%`);
                card.style.setProperty("--ry", `${(x - 0.5) * 9}deg`);
                card.style.setProperty("--rx", `${(0.5 - y) * 9}deg`);
            });
        });
    }

    /* ---------- Project tag filter ---------- */
    const filterButtons = document.querySelectorAll(".filter__btn");
    const cards = document.querySelectorAll(".project-card[data-tags]");
    filterButtons.forEach((btn) => btn.addEventListener("click", () => {
        const filter = btn.dataset.filter;
        filterButtons.forEach((b) => b.classList.toggle("is-active", b === btn));
        cards.forEach((card) => {
            const tags = card.dataset.tags ? card.dataset.tags.split("|") : [];
            const show = filter === "*" || tags.includes(filter);
            card.classList.toggle("is-hidden", !show);
            card.classList.remove("is-filtered-in");
            if (show) {
                card.classList.add("is-visible");
                void card.offsetWidth; // 애니메이션 재시작
                card.classList.add("is-filtered-in");
            }
        });
    }));
})();
