(() => {
  const state = {
    main: 0,
    low: 0,
    tilt_left: 0,
    tilt_right: 0,
    toggle_autopilot: false,
    reset: false,
    new_level: false,
  };

  const activeThrust = new Map();
  const coarsePointer = window.matchMedia("(hover: none) and (pointer: coarse)").matches;
  let selectionFrame = 0;

  function syncThrust() {
    state.main = 0;
    state.low = 0;
    state.tilt_left = 0;
    state.tilt_right = 0;
    for (const thrust of activeThrust.values()) {
      if (thrust === "main") state.main = 1;
      if (thrust === "low") state.low = 1;
      if (thrust === "left") state.tilt_left = 1;
      if (thrust === "right") state.tilt_right = 1;
    }

    document.documentElement.classList.toggle("lunar-thrust-active", activeThrust.size > 0);

    document.querySelectorAll("[data-thrust]").forEach((button) => {
      const thrust = button.dataset.thrust;
      const active = [...activeThrust.values()].includes(thrust);
      button.classList.toggle("is-active", active);
    });
  }

  function clearPendingActions() {
    state.toggle_autopilot = false;
    state.reset = false;
    state.new_level = false;
  }

  function clearSelection() {
    const selection = window.getSelection?.();
    if (selection && selection.rangeCount > 0) {
      selection.removeAllRanges();
    }
  }

  function preventTouchDefaults(event) {
    event.preventDefault();
    clearSelection();
  }

  function inTouchZone(target) {
    return (
      target &&
      target.closest &&
      (target.closest("#touch-controls") || target.closest(".game-shell"))
    );
  }

  // Page chrome that must keep normal browser tap behavior (e.g. open GitHub).
  // The mobile touch lock otherwise preventDefault()'s every touchstart and
  // suppresses synthesized clicks on links.
  function isBrowserNavTarget(target) {
    return Boolean(target?.closest?.("a.github-link, [data-allow-browser-nav]"));
  }

  function openBrowserNavLink(link) {
    const href = link?.href;
    if (!href) return;
    const target = link.getAttribute("target") || "_blank";
    window.open(href, target, "noopener,noreferrer");
  }

  // Explicit tap navigation: ancestor touch-action / capture locks can still
  // swallow the synthesized click even when we skip preventDefault.
  function bindBrowserNavLinks() {
    document.querySelectorAll("a[data-allow-browser-nav]").forEach((link) => {
      let armed = false;

      link.addEventListener(
        "touchstart",
        () => {
          armed = true;
        },
        { passive: true }
      );

      link.addEventListener(
        "touchcancel",
        () => {
          armed = false;
        },
        { passive: true }
      );

      link.addEventListener(
        "touchend",
        (event) => {
          if (!armed) return;
          armed = false;
          event.preventDefault();
          openBrowserNavLink(link);
        },
        { passive: false }
      );
    });
  }

  function startSelectionGuard() {
    if (selectionFrame) return;
    const tick = () => {
      clearSelection();
      if (activeThrust.size > 0) {
        selectionFrame = requestAnimationFrame(tick);
      } else {
        selectionFrame = 0;
      }
    };
    selectionFrame = requestAnimationFrame(tick);
  }

  function bindGlobalTouchLock() {
    const captureOptions = { capture: true, passive: false };

    if (coarsePointer) {
      document.documentElement.classList.add("lunar-mobile");

      const blockBrowserDefaults = (event) => {
        if (isBrowserNavTarget(event.target)) {
          return;
        }
        preventTouchDefaults(event);
      };

      document.addEventListener("touchstart", blockBrowserDefaults, captureOptions);
      document.addEventListener("touchmove", blockBrowserDefaults, captureOptions);
      document.addEventListener("contextmenu", blockBrowserDefaults, captureOptions);
      document.addEventListener("selectstart", blockBrowserDefaults, captureOptions);

      document.addEventListener(
        "selectionchange",
        () => {
          clearSelection();
        },
        { passive: true }
      );

      return;
    }

    document.addEventListener(
      "touchstart",
      (event) => {
        if (inTouchZone(event.target)) {
          preventTouchDefaults(event);
        }
      },
      captureOptions
    );

    document.addEventListener(
      "touchmove",
      (event) => {
        if (activeThrust.size > 0 || inTouchZone(event.target)) {
          preventTouchDefaults(event);
        }
      },
      captureOptions
    );

    document.addEventListener(
      "touchend",
      () => {
        clearSelection();
      },
      { capture: true, passive: true }
    );

    document.addEventListener(
      "selectstart",
      (event) => {
        if (inTouchZone(event.target) || activeThrust.size > 0) {
          preventTouchDefaults(event);
        }
      },
      captureOptions
    );

    document.addEventListener(
      "contextmenu",
      (event) => {
        if (inTouchZone(event.target) || activeThrust.size > 0) {
          preventTouchDefaults(event);
        }
      },
      captureOptions
    );

    document.addEventListener(
      "selectionchange",
      () => {
        if (activeThrust.size > 0) {
          clearSelection();
        }
      },
      { passive: true }
    );
  }

  function bindThrustButtonTouch(button) {
    const thrust = button.dataset.thrust;
    if (!thrust) return;

    const press = (event) => {
      preventTouchDefaults(event);
      for (const touch of event.changedTouches) {
        activeThrust.set(touch.identifier, thrust);
      }
      syncThrust();
      startSelectionGuard();
    };

    const release = (event) => {
      preventTouchDefaults(event);
      for (const touch of event.changedTouches) {
        activeThrust.delete(touch.identifier);
      }
      syncThrust();
      clearSelection();
    };

    button.addEventListener("touchstart", press, { passive: false });
    button.addEventListener("touchmove", preventTouchDefaults, { passive: false });
    button.addEventListener("touchend", release, { passive: false });
    button.addEventListener("touchcancel", release, { passive: false });
  }

  function bindThrustButtonPointer(button) {
    const thrust = button.dataset.thrust;
    if (!thrust) return;

    button.addEventListener("pointerdown", (event) => {
      preventTouchDefaults(event);
      button.setPointerCapture(event.pointerId);
      activeThrust.set(event.pointerId, thrust);
      syncThrust();
    });

    const release = (event) => {
      if (activeThrust.delete(event.pointerId)) {
        syncThrust();
      }
      if (button.hasPointerCapture(event.pointerId)) {
        button.releasePointerCapture(event.pointerId);
      }
      clearSelection();
    };

    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", release);
  }

  function bindThrustButtonKeyboard(button) {
    const thrust = button.dataset.thrust;
    if (!thrust) return;
    const keyId = `key:${thrust}`;

    button.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      if (activeThrust.has(keyId)) return;
      activeThrust.set(keyId, thrust);
      syncThrust();
      startSelectionGuard();
    });

    button.addEventListener("keyup", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      if (activeThrust.delete(keyId)) {
        syncThrust();
      }
      clearSelection();
    });

    button.addEventListener("blur", () => {
      if (activeThrust.delete(keyId)) {
        syncThrust();
      }
    });
  }

  function setAutopilotButtonOn(on) {
    const button = document.querySelector('[data-action="autopilot"]');
    if (!button) return;
    button.classList.toggle("is-active", on);
    button.setAttribute("aria-pressed", on ? "true" : "false");
  }

  function bindActionButton(button) {
    const action = button.dataset.action;
    if (!action) return;

    const fire = (event) => {
      preventTouchDefaults(event);
      clearPendingActions();
      if (action === "autopilot") {
        state.toggle_autopilot = true;
        setAutopilotButtonOn(!button.classList.contains("is-active"));
      }
      if (action === "reset") {
        state.reset = true;
        setAutopilotButtonOn(false);
      }
      if (action === "new") {
        state.new_level = true;
        setAutopilotButtonOn(false);
      }
    };

    if (coarsePointer) {
      let armed = false;

      button.addEventListener(
        "touchstart",
        (event) => {
          preventTouchDefaults(event);
          armed = true;
        },
        { passive: false }
      );

      button.addEventListener(
        "touchend",
        (event) => {
          if (!armed) return;
          armed = false;
          fire(event);
        },
        { passive: false }
      );

      button.addEventListener(
        "touchcancel",
        () => {
          armed = false;
        },
        { passive: true }
      );
    } else {
      button.addEventListener("click", fire);
    }

    button.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      fire(event);
    });
  }

  function init() {
    window.__lunarTouch = state;
    bindGlobalTouchLock();
    bindBrowserNavLinks();

    document.querySelectorAll("[data-thrust]").forEach((button) => {
      if (coarsePointer) {
        bindThrustButtonTouch(button);
      } else {
        bindThrustButtonPointer(button);
      }
      bindThrustButtonKeyboard(button);
    });
    document.querySelectorAll("[data-action]").forEach(bindActionButton);

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") {
        activeThrust.clear();
        syncThrust();
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
