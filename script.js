/* Portfolio UI script — no dependencies.
   Handles: typewriter, mobile nav, active link, scroll UI, reveal on scroll,
   3D card tilt, image fallbacks, certificate modal and AJAX contact form. */
(() => {
  "use strict";

  const doc = document;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- Typewriter ---------- */
  const roles = [
    "Aspiring AI & ML Developer",
    "Front-End Developer",
    "Data Annotator",
    "Product Developer"
  ];
  const roleEl = doc.getElementById("role-text");

  if (roleEl) {
    if (reduceMotion) {
      roleEl.textContent = roles[0];
    } else {
      let roleIndex = 0;
      let charIndex = 0;
      let deleting = false;

      const type = () => {
        const word = roles[roleIndex];
        charIndex += deleting ? -1 : 1;
        roleEl.textContent = word.slice(0, charIndex);

        let delay = deleting ? 45 : 90;

        if (!deleting && charIndex === word.length) {
          deleting = true;
          delay = 1600;
        } else if (deleting && charIndex === 0) {
          deleting = false;
          roleIndex = (roleIndex + 1) % roles.length;
          delay = 450;
        }

        window.setTimeout(type, delay);
      };

      type();
    }
  }

  /* ---------- Mobile nav ---------- */
  const header = doc.getElementById("site-header");
  const navToggle = doc.getElementById("nav-toggle");
  const navMenu = doc.getElementById("nav-menu");

  if (navToggle && navMenu) {
    const setMenu = (open) => {
      navMenu.classList.toggle("open", open);
      navToggle.setAttribute("aria-expanded", String(open));
      navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    };

    navToggle.addEventListener("click", () => {
      setMenu(!navMenu.classList.contains("open"));
    });

    navMenu.addEventListener("click", (event) => {
      if (event.target.closest("a")) setMenu(false);
    });

    doc.addEventListener("keydown", (event) => {
      if (event.key === "Escape") setMenu(false);
    });

    window.matchMedia("(min-width: 881px)").addEventListener("change", (event) => {
      if (event.matches) setMenu(false);
    });
  }

  /* ---------- Scroll progress, header state, back-to-top ---------- */
  const progressBar = doc.getElementById("scroll-progress");
  const topBtn = doc.getElementById("top-btn");
  let ticking = false;

  const updateScrollUi = () => {
    const y = window.scrollY;
    const max = doc.documentElement.scrollHeight - window.innerHeight;

    if (progressBar) {
      progressBar.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;
    }
    if (header) {
      header.classList.toggle("scrolled", y > 24);
    }
    if (topBtn) {
      topBtn.classList.toggle("show", y > 480);
    }
    ticking = false;
  };

  window.addEventListener("scroll", () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateScrollUi);
    }
  }, { passive: true });

  updateScrollUi();

  if (topBtn) {
    topBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
  }

  /* ---------- Active nav link (IntersectionObserver, no scroll math) ---------- */
  const navLinks = Array.from(doc.querySelectorAll(".nav-link"));
  const linkById = new Map(navLinks.map((link) => [link.getAttribute("href").slice(1), link]));

  if ("IntersectionObserver" in window && linkById.size) {
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) => link.classList.remove("active"));
        const link = linkById.get(entry.target.id);
        if (link) link.classList.add("active");
      });
    }, { rootMargin: "-42% 0px -52% 0px", threshold: 0 });

    linkById.forEach((link, id) => {
      const section = doc.getElementById(id);
      if (section) sectionObserver.observe(section);
    });
  }

  /* ---------- Reveal on scroll (with stagger inside groups) ---------- */
  const revealEls = doc.querySelectorAll("[data-reveal]");

  doc.querySelectorAll("[data-reveal-group]").forEach((group) => {
    Array.from(group.children).forEach((child, index) => {
      if (child.hasAttribute("data-reveal")) {
        child.style.setProperty("--d", `${Math.min(index * 70, 420)}ms`);
      }
    });
  });

  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("visible"));
  } else {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });

    revealEls.forEach((el) => revealObserver.observe(el));
  }

  /* ---------- 3D tilt + cursor spotlight on cards ---------- */
  if (finePointer && !reduceMotion) {
    doc.querySelectorAll(".tilt").forEach((card) => {
      let frame = 0;
      let pointer = { x: 0, y: 0 };

      const applyTilt = () => {
        const rect = card.getBoundingClientRect();
        const px = pointer.x / rect.width;
        const py = pointer.y / rect.height;

        card.style.setProperty("--mx", `${pointer.x}px`);
        card.style.setProperty("--my", `${pointer.y}px`);
        card.style.transform =
          `perspective(900px) rotateX(${((0.5 - py) * 8).toFixed(2)}deg) ` +
          `rotateY(${((px - 0.5) * 10).toFixed(2)}deg) translateY(-4px)`;
        frame = 0;
      };

      card.addEventListener("pointerenter", () => card.classList.add("tilting"));

      card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();
        pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
        if (!frame) frame = window.requestAnimationFrame(applyTilt);
      });

      card.addEventListener("pointerleave", () => {
        if (frame) window.cancelAnimationFrame(frame);
        frame = 0;
        card.classList.remove("tilting");
        card.style.transform = "";
        card.style.setProperty("--mx", "50%");
        card.style.setProperty("--my", "0%");
      });
    });
  }

  /* ---------- Image fallback for missing project screenshots ---------- */
  doc.querySelectorAll("img[data-fallback]").forEach((img) => {
    const replaceWithPlaceholder = () => {
      const placeholder = doc.createElement("div");
      placeholder.className = "img-fallback";
      placeholder.textContent = img.dataset.initials || "RN";
      placeholder.setAttribute("role", "img");
      placeholder.setAttribute("aria-label", img.alt);
      img.replaceWith(placeholder);
    };

    if (img.complete && img.naturalWidth === 0) {
      replaceWithPlaceholder();
    } else {
      img.addEventListener("error", replaceWithPlaceholder, { once: true });
    }
  });

  /* ---------- Certificate preview modal ---------- */
  const modal = doc.getElementById("cert-modal");
  const modalBody = doc.getElementById("modal-body");
  const modalTitle = doc.getElementById("modal-title");
  const modalOpenLink = doc.getElementById("modal-open");
  const modalCloseBtn = modal ? modal.querySelector(".modal-close") : null;
  let lastFocused = null;

  const closeModal = () => {
    if (!modal || !modal.classList.contains("open")) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    doc.body.classList.remove("modal-open");
    modalBody.replaceChildren();
    if (lastFocused) lastFocused.focus();
  };

  const openModal = (src, title) => {
    if (!modal) return;
    lastFocused = doc.activeElement;

    modalTitle.textContent = title;
    modalOpenLink.href = src;
    modalBody.replaceChildren();

    if (/\.pdf($|[?#])/i.test(src)) {
      const frame = doc.createElement("iframe");
      frame.src = src;
      frame.title = `${title} certificate`;
      frame.loading = "lazy";
      modalBody.appendChild(frame);
    } else {
      const image = doc.createElement("img");
      image.src = src;
      image.alt = `${title} certificate`;
      modalBody.appendChild(image);
    }

    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    doc.body.classList.add("modal-open");
    if (modalCloseBtn) modalCloseBtn.focus();
  };

  doc.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-cert]");
    if (trigger) {
      openModal(trigger.dataset.cert, trigger.dataset.title);
      return;
    }
    if (event.target.closest("[data-close]")) closeModal();
  });

  doc.addEventListener("keydown", (event) => {
    if (!modal || !modal.classList.contains("open")) return;

    if (event.key === "Escape") {
      closeModal();
      return;
    }

    // Keep keyboard focus inside the dialog while it is open.
    if (event.key === "Tab") {
      const focusables = modal.querySelectorAll("button, a[href], iframe");
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (event.shiftKey && doc.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && doc.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  /* ---------- Contact form (AJAX submit, inline status) ---------- */
  const form = doc.getElementById("contact-form");
  const formStatus = doc.getElementById("form-status");

  if (form && formStatus) {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;

      const button = form.querySelector('button[type="submit"]');
      const originalLabel = button.innerHTML;

      button.disabled = true;
      button.textContent = "Sending...";
      formStatus.textContent = "";
      formStatus.className = "form-status";

      try {
        const response = await fetch(form.action, {
          method: "POST",
          body: new FormData(form),
          headers: { Accept: "application/json" }
        });

        if (!response.ok) throw new Error(`Request failed: ${response.status}`);

        form.reset();
        formStatus.textContent = "Message sent. I will reply as soon as possible.";
        formStatus.classList.add("ok");
      } catch (error) {
        formStatus.textContent = "Message could not be sent. Please check your connection and try again.";
        formStatus.classList.add("err");
      } finally {
        button.disabled = false;
        button.innerHTML = originalLabel;
      }
    });
  }

  /* ---------- Footer year ---------- */
  const yearEl = doc.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
