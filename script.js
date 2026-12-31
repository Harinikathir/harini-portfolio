(() => {
    "use strict";

    const prefersReducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const html = document.documentElement;
    html.classList.add("js-ready");

    // ---------- Toast Notification ----------
    const toastEl = document.getElementById("toast");
    let toastTimer;

    function showToast(message) {
        if (!toastEl) return;
        toastEl.textContent = message;
        toastEl.classList.add("show");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2500);
    }

    // ---------- Safe Storage Helper ----------
    function readStorage(key) {
        try {
            return window.localStorage.getItem(key);
        } catch (err) {
            return null;
        }
    }

    function writeStorage(key, value) {
        try {
            window.localStorage.setItem(key, value);
        } catch (err) {
            // Ignore storage errors in private/restricted browsers
        }
    }

    // ---------- Theme Toggle ----------
    const themeToggle = document.getElementById("themeToggle");
    const savedTheme = readStorage("harini-theme");
    if (savedTheme === "light" || savedTheme === "dark") {
        html.setAttribute("data-theme", savedTheme);
    }

    function toggleTheme() {
        const current = html.getAttribute("data-theme") || "dark";
        const next = current === "dark" ? "light" : "dark";
        html.setAttribute("data-theme", next);
        writeStorage("harini-theme", next);
        if (themeToggle) {
            themeToggle.setAttribute("aria-pressed", String(next === "light"));
        }
        showToast(`Switched to ${next} mode`);
    }

    if (themeToggle) themeToggle.addEventListener("click", toggleTheme);

    // ---------- Mobile Menu ----------
    const menuBtn = document.getElementById("menuBtn");
    const navLinks = document.getElementById("navLinks");

    function closeMenu() {
        if (navLinks) navLinks.classList.remove("open");
        if (menuBtn) menuBtn.setAttribute("aria-expanded", "false");
    }

    if (menuBtn && navLinks) {
        menuBtn.addEventListener("click", () => {
            const isOpen = navLinks.classList.toggle("open");
            menuBtn.setAttribute("aria-expanded", String(isOpen));
        });
    }

    document.querySelectorAll(".nav-links a").forEach((link) => {
        link.addEventListener("click", closeMenu);
    });

    // ---------- Scroll Progress & Active Section Spy ----------
    const scrollProgress = document.getElementById("scrollProgress");
    const navItems = document.querySelectorAll(".nav-link");
    const sections = document.querySelectorAll("main section[id]");

    function updateScrollProgress() {
        if (!scrollProgress) return;
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        const pct = maxScroll > 0 ? (window.scrollY / maxScroll) * 100 : 0;
        scrollProgress.style.width = `${Math.min(100, Math.max(0, pct))}%`;
    }

    window.addEventListener("scroll", updateScrollProgress, { passive: true });
    updateScrollProgress();

    if ("IntersectionObserver" in window) {
        const sectionSpy = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    const id = entry.target.getAttribute("id");
                    navItems.forEach((item) => {
                        item.classList.toggle("active", item.dataset.section === id);
                    });
                });
            },
            { rootMargin: "-40% 0px -50% 0px" }
        );
        sections.forEach((sec) => sectionSpy.observe(sec));
    }

    // ---------- Reveal & Counter Animations ----------
    function animateCounter(el) {
        const target = parseFloat(el.dataset.target || "0");
        const decimals = parseInt(el.dataset.decimals || "0", 10);
        if (prefersReducedMotion) {
            el.textContent = target.toFixed(decimals);
            return;
        }
        const duration = 800;
        const start = performance.now();
        function step(now) {
            const progress = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            el.textContent = (target * eased).toFixed(decimals);
            if (progress < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
    }

    if ("IntersectionObserver" in window) {
        const revealObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    entry.target.classList.add("visible");
                    entry.target.querySelectorAll(".counter").forEach((c) => {
                        if (!c.dataset.counted) {
                            c.dataset.counted = "true";
                            animateCounter(c);
                        }
                    });
                    revealObserver.unobserve(entry.target);
                });
            },
            { threshold: 0.05 }
        );

        document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));
    } else {
        document.querySelectorAll(".reveal").forEach((el) => el.classList.add("visible"));
    }

    // Safety fallback so scrolled/mobile elements never remain invisible
    setTimeout(() => {
        document.querySelectorAll(".reveal:not(.visible)").forEach((el) => {
            const rect = el.getBoundingClientRect();
            if (rect.top < window.innerHeight * 1.25) {
                el.classList.add("visible");
            }
        });
    }, 800);

    // ---------- Subtle Card Spotlight ----------
    if (!prefersReducedMotion && window.matchMedia("(pointer: fine)").matches) {
        document.querySelectorAll(".spotlight-card").forEach((card) => {
            card.addEventListener("mousemove", (e) => {
                const rect = card.getBoundingClientRect();
                card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
                card.style.setProperty("--my", `${e.clientY - rect.top}px`);
            });
        });
    }

    // ---------- Methodology Tabs ----------
    const tabBtns = document.querySelectorAll(".tab-btn");
    const tabPanels = document.querySelectorAll(".inspector-body");

    tabBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            const target = btn.dataset.tab;
            tabBtns.forEach((b) => {
                const active = b === btn;
                b.classList.toggle("active", active);
                b.setAttribute("aria-selected", String(active));
            });
            tabPanels.forEach((panel) => {
                panel.classList.toggle("active", panel.id === `tab-${target}`);
            });
        });
    });

    // ---------- Shared Filter Helper (Skills & Projects) ----------
    function setupFilterGroup(buttonSelector, itemSelector, btnAttr, itemAttr) {
        const buttons = document.querySelectorAll(buttonSelector);
        const items = document.querySelectorAll(itemSelector);

        buttons.forEach((btn) => {
            btn.addEventListener("click", () => {
                const filter = btn.dataset[btnAttr];
                buttons.forEach((b) => b.classList.toggle("active", b === btn));

                items.forEach((item) => {
                    const cats = (item.dataset[itemAttr] || "").split(/\s+/);
                    const matches = filter === "all" || cats.includes(filter);
                    item.classList.toggle("is-hidden", !matches);
                    if (matches) item.classList.add("visible");
                });
            });
        });
    }

    setupFilterGroup("[data-skill-filter]", "#skillsGrid .skill-card", "skillFilter", "skillCat");
    setupFilterGroup("[data-project-filter]", "#projectGrid .project-card", "projectFilter", "projectCat");

    // ---------- Project Case Study Modal ----------
    const projectModal = document.getElementById("projectModal");
    const modalTitle = document.getElementById("modalTitle");
    const modalCategory = document.getElementById("modalCategory");
    const modalStatus = document.getElementById("modalStatus");
    const modalSummary = document.getElementById("modalSummary");
    const modalHighlights = document.getElementById("modalHighlights");
    const modalVisit = document.getElementById("modalVisit");

    function closeProjectModal() {
        if (projectModal) projectModal.hidden = true;
        document.body.style.overflow = "";
    }

    document.querySelectorAll(".card-detail-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            const card = btn.closest(".project-card");
            if (!card || !projectModal) return;

            modalTitle.textContent = card.dataset.title || "";
            modalCategory.textContent = card.dataset.category || "";
            modalStatus.textContent = card.dataset.status || "";
            modalSummary.textContent = card.dataset.summary || "";
            modalVisit.href = card.dataset.url || "#";

            modalHighlights.innerHTML = "";
            (card.dataset.highlights || "")
                .split("|")
                .filter(Boolean)
                .forEach((item) => {
                    const li = document.createElement("li");
                    li.textContent = item;
                    modalHighlights.appendChild(li);
                });

            projectModal.hidden = false;
            document.body.style.overflow = "hidden";
        });
    });

    const modalCloseBtn = document.getElementById("modalClose");
    const modalDoneBtn = document.getElementById("modalDone");
    if (modalCloseBtn) modalCloseBtn.addEventListener("click", closeProjectModal);
    if (modalDoneBtn) modalDoneBtn.addEventListener("click", closeProjectModal);
    if (projectModal) {
        projectModal.addEventListener("click", (e) => {
            if (e.target === projectModal) closeProjectModal();
        });
    }

    // ---------- Resume Viewer Modal ----------
    const resumeModal = document.getElementById("resumeModal");
    const resumeModalPanel = resumeModal ? resumeModal.querySelector(".resume-modal-panel") : null;
    const resumeFrame = document.getElementById("resumeFrame");
    const resumeMobileFallback = document.getElementById("resumeMobileFallback");
    const viewResumeBtn = document.getElementById("viewResumeBtn");

    function shouldUseMobilePdfFallback() {
        var smallScreen = window.matchMedia ? window.matchMedia("(max-width: 768px)").matches : window.innerWidth <= 768;
        var coarsePointer = window.matchMedia ? window.matchMedia("(pointer: coarse)").matches : false;
        return (
            smallScreen ||
            coarsePointer ||
            /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
        );
    }

    function openResumeModal() {
        if (!resumeModal) return;
        const useFallback = shouldUseMobilePdfFallback();
        if (resumeFrame && resumeMobileFallback) {
            if (useFallback) {
                resumeFrame.hidden = true;
                resumeMobileFallback.hidden = false;
                if (resumeModalPanel) resumeModalPanel.classList.add("is-mobile-fallback");
            } else {
                resumeFrame.hidden = false;
                resumeMobileFallback.hidden = true;
                if (resumeModalPanel) resumeModalPanel.classList.remove("is-mobile-fallback");
                if (!resumeFrame.getAttribute("src")) {
                    resumeFrame.setAttribute("src", resumeFrame.dataset.src || "./harini-resume.pdf");
                }
            }
        }
        resumeModal.hidden = false;
        document.body.style.overflow = "hidden";
    }

    function closeResumeModal() {
        if (resumeModal) resumeModal.hidden = true;
        document.body.style.overflow = "";
    }

    if (viewResumeBtn) {
        viewResumeBtn.addEventListener("click", (e) => {
            e.preventDefault();
            openResumeModal();
        });
    }

    const resumeCloseBtn = document.getElementById("resumeClose");
    if (resumeCloseBtn) resumeCloseBtn.addEventListener("click", closeResumeModal);
    if (resumeModal) {
        resumeModal.addEventListener("click", (e) => {
            if (e.target === resumeModal) closeResumeModal();
        });
    }

    // ---------- GSC Proof Tabs & Lightbox ----------
    const gscTabs = document.querySelectorAll(".gsc-tab");
    const gscActiveImg = document.getElementById("gscActiveImg");
    const gscCaption = document.getElementById("gscCaption");
    const gscStage = document.querySelector(".gsc-stage");
    const proofModal = document.getElementById("proofModal");
    const proofModalImg = document.getElementById("proofModalImg");
    const proofModalCaption = document.getElementById("proofModalCaption");

    gscTabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            gscTabs.forEach((t) => {
                const active = t === tab;
                t.classList.toggle("active", active);
                t.setAttribute("aria-selected", String(active));
            });
            if (gscActiveImg && tab.dataset.gscSrc) {
                gscActiveImg.src = tab.dataset.gscSrc;
            }
            if (gscCaption && tab.dataset.gscCaption) {
                gscCaption.textContent = tab.dataset.gscCaption;
            }
        });
    });

    function openImageLightbox(src, alt, caption) {
        if (!proofModal || !proofModalImg || !src) return;
        const proofError = document.getElementById("proofModalError");
        if (proofError) proofError.hidden = true;
        proofModalImg.hidden = false;
        proofModalImg.src = src;
        if (alt) proofModalImg.alt = alt;
        if (proofModalCaption) proofModalCaption.textContent = caption || "";
        proofModal.hidden = false;
        document.body.style.overflow = "hidden";
    }

    function openProofModal() {
        if (!gscActiveImg) return;
        openImageLightbox(
            gscActiveImg.src,
            gscActiveImg.alt,
            gscCaption ? gscCaption.textContent : "Google Search Console Report"
        );
    }

    const profileMedia = document.getElementById("profileMedia");
    const profileImg = document.getElementById("profileImg");

    function openProfileLightbox() {
        if (!profileImg || profileImg.style.display === "none") return;
        openImageLightbox(
            profileImg.src,
            profileImg.alt,
            "Harini — Software Developer & SEO Specialist"
        );
    }

    if (profileMedia) {
        profileMedia.addEventListener("click", openProfileLightbox);
        profileMedia.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                openProfileLightbox();
            }
        });
    }

    function closeProofModal() {
        if (proofModal) proofModal.hidden = true;
        document.body.style.overflow = "";
    }

    const gscZoomBtn = document.getElementById("gscZoomBtn");
    const proofCloseBtn = document.getElementById("proofClose");

    if (gscStage) gscStage.addEventListener("click", openProofModal);
    if (gscZoomBtn) {
        gscZoomBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            openProofModal();
        });
    }
    if (proofCloseBtn) proofCloseBtn.addEventListener("click", closeProofModal);
    if (proofModal) {
        proofModal.addEventListener("click", (e) => {
            if (e.target === proofModal) closeProofModal();
        });
    }

    // ---------- Copy to Clipboard ----------
    document.querySelectorAll(".copy-btn").forEach((btn) => {
        btn.addEventListener("click", async () => {
            const text = btn.dataset.copy || "";
            try {
                await navigator.clipboard.writeText(text);
                const prev = btn.textContent;
                btn.textContent = "Copied";
                showToast(`Copied: ${text}`);
                setTimeout(() => {
                    btn.textContent = prev;
                }, 1800);
            } catch (err) {
                showToast("Copy failed — please copy manually");
            }
        });
    });

    // ---------- Contact Form Composer ----------
    const contactForm = document.getElementById("contactForm");
    if (contactForm) {
        contactForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const name = document.getElementById("senderName").value.trim();
            const subject = document.getElementById("senderSubject").value;
            const message = document.getElementById("senderMessage").value.trim();

            if (!name || !message) {
                showToast("Please enter your name and message.");
                return;
            }

            const mailSubject = encodeURIComponent(`[Portfolio] ${subject} — from ${name}`);
            const mailBody = encodeURIComponent(`Hi Harini,\n\n${message}\n\nBest regards,\n${name}`);
            window.location.href = `mailto:harinikathir.k@gmail.com?subject=${mailSubject}&body=${mailBody}`;
            showToast("Opening your email client...");
        });
    }

    // ---------- Command Palette (Ctrl+K / Cmd+K) ----------
    const cmdModal = document.getElementById("cmdModal");
    const cmdInput = document.getElementById("cmdInput");
    const cmdList = document.getElementById("cmdList");
    const cmdTrigger = document.getElementById("cmdTrigger");

    const commands = [
        { label: "Go to Home", hint: "Section", action: () => navigateTo("#home") },
        { label: "Go to About & Methodology", hint: "Section", action: () => navigateTo("#about") },
        { label: "Go to Skills & Stack", hint: "Section", action: () => navigateTo("#skills") },
        { label: "Go to Experience", hint: "Section", action: () => navigateTo("#experience") },
        { label: "Go to Projects (8)", hint: "Section", action: () => navigateTo("#projects") },
        { label: "Go to SEO Achievements", hint: "Section", action: () => navigateTo("#achievements") },
        { label: "Go to Education & Training", hint: "Section", action: () => navigateTo("#education") },
        { label: "Go to Contact", hint: "Section", action: () => navigateTo("#contact") },
        { label: "View & Download Resume", hint: "Document", action: openResumeModal },
        { label: "Switch Dark / Light Theme", hint: "Action", action: toggleTheme },
        {
            label: "Copy Email (harinikathir.k@gmail.com)",
            hint: "Clipboard",
            action: () => {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText("harinikathir.k@gmail.com");
                }
                showToast("Email copied to clipboard");
            }
        },
        {
            label: "Open GitHub Profile",
            hint: "External",
            action: () => window.open("https://github.com/Harinikathir", "_blank", "noopener")
        },
        {
            label: "Open LinkedIn Profile",
            hint: "External",
            action: () => window.open("https://linkedin.com/in/harinikathirvel72/", "_blank", "noopener")
        }
    ];

    let selectedIdx = 0;
    let filteredCmds = [...commands];

    function navigateTo(hash) {
        const target = document.querySelector(hash);
        if (target) target.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
    }

    function renderCommands(query = "") {
        if (!cmdList) return;
        const q = query.trim().toLowerCase();
        filteredCmds = commands.filter((c) => c.label.toLowerCase().includes(q));
        selectedIdx = 0;
        cmdList.innerHTML = "";

        if (filteredCmds.length === 0) {
            const empty = document.createElement("li");
            empty.className = "cmd-item";
            empty.textContent = "No matching commands";
            cmdList.appendChild(empty);
            return;
        }

        filteredCmds.forEach((cmd, idx) => {
            const li = document.createElement("li");
            li.className = `cmd-item${idx === 0 ? " selected" : ""}`;
            li.setAttribute("role", "option");
            li.innerHTML = `<span>${cmd.label}</span><span>${cmd.hint}</span>`;
            li.addEventListener("click", () => runCommand(cmd));
            cmdList.appendChild(li);
        });
    }

    function runCommand(cmd) {
        closeCmdModal();
        cmd.action();
    }

    function openCmdModal() {
        if (!cmdModal || !cmdInput) return;
        cmdModal.hidden = false;
        cmdInput.value = "";
        renderCommands("");
        setTimeout(() => cmdInput.focus(), 20);
    }

    function closeCmdModal() {
        if (cmdModal) cmdModal.hidden = true;
    }

    if (cmdTrigger) cmdTrigger.addEventListener("click", openCmdModal);
    if (cmdModal) {
        cmdModal.addEventListener("click", (e) => {
            if (e.target === cmdModal) closeCmdModal();
        });
    }

    if (cmdInput) {
        cmdInput.addEventListener("input", (e) => renderCommands(e.target.value));
        cmdInput.addEventListener("keydown", (e) => {
            if (!filteredCmds.length) return;
            const items = cmdList.querySelectorAll(".cmd-item");
            if (e.key === "ArrowDown") {
                e.preventDefault();
                selectedIdx = (selectedIdx + 1) % filteredCmds.length;
            } else if (e.key === "ArrowUp") {
                e.preventDefault();
                selectedIdx = (selectedIdx - 1 + filteredCmds.length) % filteredCmds.length;
            } else if (e.key === "Enter") {
                e.preventDefault();
                runCommand(filteredCmds[selectedIdx]);
                return;
            }
            items.forEach((item, idx) => item.classList.toggle("selected", idx === selectedIdx));
        });
    }

    // Global Keyboard Shortcuts
    window.addEventListener("keydown", (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
            e.preventDefault();
            if (cmdModal && cmdModal.hidden) openCmdModal();
            else closeCmdModal();
        } else if (e.key === "Escape") {
            closeProjectModal();
            closeResumeModal();
            closeProofModal();
            closeCmdModal();
            closeMenu();
        }
    });

    // ---------- Footer Year ----------
    const yearEl = document.getElementById("year");
    if (yearEl) yearEl.textContent = new Date().getFullYear();
})();
