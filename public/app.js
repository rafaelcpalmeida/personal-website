(function () {
  "use strict";

  // 1. Live Porto clock (Europe/Lisbon, respects WET/WEST DST automatically)
  var clockEl = document.getElementById("porto-clock");
  function updatePortoClock() {
    if (!clockEl) return;
    try {
      var now = new Date();
      var timeStr = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/Lisbon",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
      }).format(now);
      var tzParts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/Lisbon",
        timeZoneName: "short"
      }).formatToParts(now);
      var tz = "WET";
      for (var i = 0; i < tzParts.length; i++) {
        if (tzParts[i].type === "timeZoneName") {
          tz = tzParts[i].value;
          break;
        }
      }
      clockEl.textContent = "PT \u00b7 " + timeStr + " " + tz;
    } catch (_) {
      clockEl.textContent = "PT \u00b7 WET";
    }
  }
  updatePortoClock();
  window.setInterval(updatePortoClock, 30000);

  // 2. Interactive 6-port 10-inch Patchbay
  var stage = document.getElementById("rack-stage");
  if (!stage) return;

  var tabs = Array.prototype.slice.call(stage.querySelectorAll('[role="tab"]'));
  var panels = Array.prototype.slice.call(stage.querySelectorAll('[role="tabpanel"]'));
  var statusEl = document.getElementById("patch-status");
  var codeEl = document.getElementById("readout-code");
  var stampEl = document.getElementById("readout-stamp");
  var readoutJack = document.getElementById("readout-jack");
  var soundBtn = document.getElementById("sound-toggle");
  var soundLabel = document.getElementById("sound-label");

  var cableShadow = document.getElementById("cable-shadow");
  var cableOuter = document.getElementById("cable-outer");
  var cableInner = document.getElementById("cable-inner");
  var plugTop = document.getElementById("plug-top");
  var plugBottom = document.getElementById("plug-bottom");

  var soundEnabled = false;
  var audioCtx = null;

  function playJackClick() {
    if (!soundEnabled) return;
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();
      var t = audioCtx.currentTime;
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(520, t);
      osc.frequency.exponentialRampToValueAtTime(140, t + 0.032);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.036);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + 0.04);
    } catch (_) {
      // Ignore audio restrictions silently
    }
  }

  if (soundBtn && soundLabel) {
    soundBtn.addEventListener("click", function () {
      soundEnabled = !soundEnabled;
      soundBtn.setAttribute("aria-pressed", String(soundEnabled));
      soundLabel.textContent = soundEnabled ? "Click sound: On" : "Click sound: Off";
      if (soundEnabled) playJackClick();
    });
  }

  function drawCopperCable(activeTab) {
    if (!cableOuter || !readoutJack || !activeTab) return;
    var stageRect = stage.getBoundingClientRect();
    var jackSvg = activeTab.querySelector(".rj45-jack");
    var startRect = (jackSvg || activeTab).getBoundingClientRect();
    var endRect = readoutJack.getBoundingClientRect();

    if (!stageRect.width || !startRect.width || !endRect.width) return;

    var x1 = startRect.left + startRect.width / 2 - stageRect.left;
    var y1 = startRect.top + startRect.height * 0.62 - stageRect.top;
    var x2 = endRect.left + endRect.width * 0.66 - stageRect.left;
    var y2 = endRect.top + endRect.height * 0.5 - stageRect.top;

    // Realistic gravity sag curving naturally around the port label instead of bisecting it
    var dx = x2 - x1;
    var sag = Math.max(54, Math.min(96, Math.abs(dx) * 0.16 + 50));
    var bow = Math.abs(dx) < 90 ? -64 : 0;
    var c1x = x1 + dx * 0.16 + bow;
    var c1y = y1 + sag;
    var c2x = x2 - dx * 0.24 + bow * 0.85;
    var c2y = y2 + sag * 0.32;

    var d = "M " + x1.toFixed(1) + " " + y1.toFixed(1) +
            " C " + c1x.toFixed(1) + " " + c1y.toFixed(1) +
            ", " + c2x.toFixed(1) + " " + c2y.toFixed(1) +
            ", " + x2.toFixed(1) + " " + y2.toFixed(1);

    var dShadow = "M " + x1.toFixed(1) + " " + (y1 + 5).toFixed(1) +
                  " C " + c1x.toFixed(1) + " " + (c1y + 8).toFixed(1) +
                  ", " + c2x.toFixed(1) + " " + (c2y + 8).toFixed(1) +
                  ", " + x2.toFixed(1) + " " + (y2 + 4).toFixed(1);

    cableShadow.setAttribute("d", dShadow);
    cableOuter.setAttribute("d", d);
    cableInner.setAttribute("d", d);

    plugTop.setAttribute("x", (x1 - 8).toFixed(1));
    plugTop.setAttribute("y", (y1 - 6).toFixed(1));
    plugBottom.setAttribute("x", (x2 - 8).toFixed(1));
    plugBottom.setAttribute("y", (y2 - 6).toFixed(1));
  }

  function selectPort(port, opts) {
    opts = opts || {};
    var matchedTab = null;
    for (var i = 0; i < tabs.length; i++) {
      var tab = tabs[i];
      var active = tab.getAttribute("data-port") === port;
      tab.setAttribute("aria-selected", String(active));
      tab.setAttribute("tabindex", active ? "0" : "-1");
      if (active) matchedTab = tab;
    }
    if (!matchedTab) return;

    for (var j = 0; j < panels.length; j++) {
      var panel = panels[j];
      var isPanel = panel.id === "panel-" + port;
      panel.hidden = !isPanel;
      if (isPanel) {
        if (statusEl) statusEl.textContent = "LINK UP \u00b7 PORT " + port;
        if (codeEl) codeEl.textContent = panel.getAttribute("data-code") || "";
        if (stampEl) {
          stampEl.textContent = panel.getAttribute("data-stamp") || "";
          var warm = panel.getAttribute("data-stamp-tone") === "warm";
          stampEl.className = warm ? "status-stamp status-stamp--warm" : "status-stamp";
        }
      }
    }

    if (opts.play) playJackClick();
    if (opts.focus) matchedTab.focus();
    if (opts.hash && window.history && window.history.replaceState) {
      window.history.replaceState(null, "", "#rack-" + port);
    }

    window.requestAnimationFrame(function () {
      drawCopperCable(matchedTab);
    });
  }

  tabs.forEach(function (tab, index) {
    tab.addEventListener("click", function () {
      selectPort(tab.getAttribute("data-port"), { play: true, hash: true });
    });

    tab.addEventListener("keydown", function (e) {
      var nextIdx = null;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        nextIdx = (index + 1) % tabs.length;
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        nextIdx = (index - 1 + tabs.length) % tabs.length;
      } else if (e.key === "Home") {
        nextIdx = 0;
      } else if (e.key === "End") {
        nextIdx = tabs.length - 1;
      }
      if (nextIdx !== null) {
        e.preventDefault();
        selectPort(tabs[nextIdx].getAttribute("data-port"), { play: true, focus: true, hash: true });
      }
    });
  });

  // Number shortcuts 1-6 when not typing in an input
  document.addEventListener("keydown", function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (e.key >= "1" && e.key <= "6") {
      selectPort("0" + e.key, { play: true, hash: true });
    }
  });

  // Initial port from URL hash (#rack-01 .. #rack-06) or default 01
  var initPort = "01";
  var match = /^#rack-(0[1-6])$/.exec(window.location.hash || "");
  if (match) initPort = match[1];
  selectPort(initPort, { play: false, hash: false });

  window.addEventListener("resize", function () {
    var current = stage.querySelector('[role="tab"][aria-selected="true"]');
    if (current) drawCopperCable(current);
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      var current = stage.querySelector('[role="tab"][aria-selected="true"]');
      if (current) drawCopperCable(current);
    });
  }
})();
