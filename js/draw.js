(function () {
  const SKIN = "#e4b894";
  const SHIRT = "#2a3140";
  const SHORTS = "#1c1916";
  const SHOE = "#2a241f";
  const METAL = "#8e959c";
  const PLATE = "#3c434a";
  const INK = "#1c1916";
  const MARK = "#b8431f";

  const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });
  const mul = (a, s) => ({ x: a.x * s, y: a.y * s });
  const mix = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  const norm = (a) => {
    const l = Math.hypot(a.x, a.y) || 1;
    return { x: a.x / l, y: a.y / l };
  };
  const line = (a, b, w, color) =>
    `<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;

  function lerp(a, b, t) {
    const keys = ["head", "neck", "sL", "eL", "hL", "sR", "eR", "hR", "hipL", "kL", "aL", "hipR", "kR", "aR"];
    const o = {};
    keys.forEach((k) => { o[k] = mix(a[k], b[k], t); });
    return o;
  }

  function both(ex) {
    return ex.view === "front" || ex.view === "back" || ex.view === "fly" || ex.limbs === "both";
  }

  function torsoSide(p, front) {
    const f = norm(front);
    const n = p.neck, h = p.hipL, s = p.sL;
    const chest = add(mix(s, h, 0.3), mul(f, 20));
    const belly = add(mix(s, h, 0.58), mul(f, 16));
    const hipF = add(h, mul(f, 12));
    const hipB = add(h, mul(f, -13));
    const backL = add(mix(s, h, 0.55), mul(f, -14));
    const backU = add(mix(n, s, 0.45), mul(f, -11));
    const neckF = add(n, mul(f, 8));
    const neckB = add(n, mul(f, -8));
    return `M ${neckF.x.toFixed(1)} ${neckF.y.toFixed(1)} Q ${chest.x.toFixed(1)} ${chest.y.toFixed(1)} ${belly.x.toFixed(1)} ${belly.y.toFixed(1)} L ${hipF.x.toFixed(1)} ${hipF.y.toFixed(1)} L ${hipB.x.toFixed(1)} ${hipB.y.toFixed(1)} L ${backL.x.toFixed(1)} ${backL.y.toFixed(1)} L ${backU.x.toFixed(1)} ${backU.y.toFixed(1)} L ${neckB.x.toFixed(1)} ${neckB.y.toFixed(1)} Z`;
  }

  function torsoFront(p) {
    const mid = (p.hipL.x + p.hipR.x) / 2;
    return `M ${p.sL.x.toFixed(1)} ${p.sL.y.toFixed(1)} Q ${p.neck.x.toFixed(1)} ${(p.neck.y + 10).toFixed(1)} ${p.sR.x.toFixed(1)} ${p.sR.y.toFixed(1)} L ${(p.hipR.x + 8).toFixed(1)} ${p.hipR.y.toFixed(1)} Q ${mid.toFixed(1)} ${(p.hipL.y + 16).toFixed(1)} ${(p.hipL.x - 8).toFixed(1)} ${p.hipL.y.toFixed(1)} Z`;
  }

  function focusAt(p, ex) {
    const f = norm(ex.front || { x: 1, y: 0 });
    if (ex.view === "front" || ex.view === "back" || ex.view === "fly") {
      const chest = mix(mix(p.sL, p.sR, 0.5), mix(p.hipL, p.hipR, 0.5), 0.34);
      if (ex.focus === "shoulders") return mix(p.sL, p.sR, 0.5);
      if (ex.focus === "core") return mix(mix(p.sL, p.sR, 0.5), mix(p.hipL, p.hipR, 0.5), 0.62);
      return chest;
    }
    const mid = mix(p.sL, p.hipL, 0.36);
    const map = {
      chest: add(mid, mul(f, 14)),
      lats: add(mix(p.sL, p.hipL, 0.42), mul(f, -12)),
      back: add(mix(p.sL, p.hipL, 0.5), mul(f, -12)),
      shoulders: add(p.sL, mul(f, 4)),
      biceps: add(mix(p.sL, p.eL, 0.55), mul(f, 8)),
      triceps: add(mix(p.sL, p.eL, 0.5), mul(f, -8)),
      quads: add(mix(p.hipL, p.kL, 0.45), mul(f, 8)),
      hamstrings: add(mix(p.hipL, p.kL, 0.42), mul(f, -10)),
      glutes: add(p.hipL, mul(f, -8)),
      calves: mix(p.kL, p.aL, 0.62),
      core: add(mix(p.sL, p.hipL, 0.62), mul(f, 10)),
    };
    return map[ex.focus] || mid;
  }

  function person(p, ex) {
    const f = norm(ex.front || { x: 1, y: 0 });
    const two = both(ex);
    let body = "";
    if (ex.view === "front" || ex.view === "back" || ex.view === "fly") {
      body += line(p.hipL, p.kL, 15, SKIN);
      body += line(p.kL, p.aL, 11, SKIN);
      body += line(p.hipR, p.kR, 15, SKIN);
      body += line(p.kR, p.aR, 11, SKIN);
      body += line(p.hipL, mix(p.hipL, p.kL, 0.42), 18, SHORTS);
      body += line(p.hipR, mix(p.hipR, p.kR, 0.42), 18, SHORTS);
      body += `<path d="${torsoFront(p)}" fill="${SHIRT}"/>`;
      body += line(p.sL, p.eL, 12, SKIN);
      body += line(p.eL, p.hL, 9, SKIN);
      body += line(p.sR, p.eR, 12, SKIN);
      body += line(p.eR, p.hR, 9, SKIN);
    } else {
      if (two) {
        body += line(p.hipR, p.kR, 14, "#d2a884");
        body += line(p.kR, p.aR, 10, "#d2a884");
        body += line(p.sR, p.eR, 10, "#d2a884");
        body += line(p.eR, p.hR, 8, "#d2a884");
      }
      body += line(p.hipL, p.kL, 16, SKIN);
      body += line(mix(p.hipL, p.kL, 0.02), mix(p.hipL, p.kL, 0.4), 18, SHORTS);
      body += line(p.kL, p.aL, 11, SKIN);
      body += `<path d="${torsoSide(p, f)}" fill="${SHIRT}"/>`;
      body += line(p.sL, p.eL, 12, SKIN);
      body += line(p.eL, p.hL, 9, SKIN);
    }
    body += line(p.neck, p.head, 10, SKIN);
    body += `<circle cx="${p.head.x.toFixed(1)}" cy="${p.head.y.toFixed(1)}" r="${ex.view === "fly" ? 26 : 20}" fill="${SKIN}"/>`;
    if (ex.view === "front" || ex.view === "fly") {
      body += `<circle cx="${(p.head.x - 6).toFixed(1)}" cy="${(p.head.y - 2).toFixed(1)}" r="2" fill="#5c463c"/>`;
      body += `<circle cx="${(p.head.x + 6).toFixed(1)}" cy="${(p.head.y - 2).toFixed(1)}" r="2" fill="#5c463c"/>`;
    } else if (ex.view !== "back") {
      const nose = add(p.head, mul(f, 13));
      body += `<circle cx="${nose.x.toFixed(1)}" cy="${nose.y.toFixed(1)}" r="3" fill="#c48b6a"/>`;
    }
    const fp = focusAt(p, ex);
    body += `<circle cx="${fp.x.toFixed(1)}" cy="${fp.y.toFixed(1)}" r="8" fill="${MARK}"/>`;
    return body;
  }

  function shoes(p, ex) {
    const dir = norm(ex.footDir || { x: 1, y: 0 });
    const one = (ankle) => {
      if (ex.feet === "pivot") {
        const toe = { x: ankle.x + 18, y: 376 };
        const heel = { x: ankle.x - 12, y: Math.min(ankle.y + 6, 372) };
        return line(toe, ankle, 8, SHOE) + line(ankle, heel, 8, SHOE);
      }
      const toe = { x: ankle.x + dir.x * 16, y: ankle.y + 8 };
      return line(ankle, toe, 8, SHOE);
    };
    let out = one(p.aL);
    if (both(ex)) out += one(p.aR);
    return out;
  }

  function hands(p, ex) {
    const dot = (h) => `<circle cx="${h.x.toFixed(1)}" cy="${h.y.toFixed(1)}" r="6.5" fill="${SKIN}"/>`;
    let out = dot(p.hL);
    if (both(ex)) out += dot(p.hR);
    return out;
  }

  function barbell(at) {
    return `<circle cx="${at.x.toFixed(1)}" cy="${at.y.toFixed(1)}" r="22" fill="${PLATE}"/><circle cx="${at.x.toFixed(1)}" cy="${at.y.toFixed(1)}" r="12" fill="#2c3338"/><circle cx="${at.x.toFixed(1)}" cy="${at.y.toFixed(1)}" r="4" fill="#d5dbe0"/>`;
  }

  function dumbbell(hand, hammer) {
    const rot = hammer ? 90 : 0;
    return `<g transform="translate(${hand.x.toFixed(1)} ${hand.y.toFixed(1)}) rotate(${rot})"><rect x="-6" y="-15" width="4" height="30" rx="1" fill="${METAL}"/><rect x="2" y="-15" width="4" height="30" rx="1" fill="${METAL}"/><rect x="-6" y="-3" width="12" height="6" rx="2" fill="#d5dbe0"/></g>`;
  }

  function gear(p, ex) {
    const g = ex.gear || { type: "none" };
    if (g.type === "bar-end" || g.type === "bar-back") {
      const at = g.type === "bar-back"
        ? add(mix(p.neck, p.sL, 0.55), mul(norm(ex.front || { x: 1, y: 0 }), -16))
        : p.hL;
      return barbell(at);
    }
    if (g.type === "dumbbell" || g.type === "hammer") {
      let out = dumbbell(p.hL, g.type === "hammer");
      if (ex.view === "front" || ex.view === "back" || ex.view === "fly" || ex.limbs === "both") out += dumbbell(p.hR, g.type === "hammer");
      return out;
    }
    if (g.type === "goblet") {
      const c = mix(p.hL, p.hR, 0.5);
      return dumbbell(c, false);
    }
    if (g.type === "pullup") {
      return `<line x1="210" y1="36" x2="210" y2="52" stroke="${METAL}" stroke-width="6"/><line x1="430" y1="36" x2="430" y2="52" stroke="${METAL}" stroke-width="6"/><line x1="190" y1="52" x2="450" y2="52" stroke="#d5dbe0" stroke-width="8" stroke-linecap="round"/>`;
    }
    if (g.type === "cable") {
      const a = g.anchor;
      return `<line x1="${a.x}" y1="${a.y}" x2="${p.hL.x.toFixed(1)}" y2="${p.hL.y.toFixed(1)}" stroke="${INK}" stroke-width="2"/><circle cx="${a.x}" cy="${a.y}" r="6" fill="#d9e0e6" stroke="${INK}" stroke-width="2"/>`;
    }
    if (g.type === "dual-cable") {
      return `<line x1="${g.left.x}" y1="${g.left.y}" x2="${p.hL.x.toFixed(1)}" y2="${p.hL.y.toFixed(1)}" stroke="${INK}" stroke-width="2"/><line x1="${g.right.x}" y1="${g.right.y}" x2="${p.hR.x.toFixed(1)}" y2="${p.hR.y.toFixed(1)}" stroke="${INK}" stroke-width="2"/><rect x="40" y="70" width="14" height="300" rx="3" fill="#cfc6b8"/><rect x="586" y="70" width="14" height="300" rx="3" fill="#cfc6b8"/>`;
    }
    return "";
  }

  function scene(ex) {
    const bench = (x1, y1, x2, y2) => `<line x1="${x1 + 28}" y1="${(y1 + y2) / 2}" x2="${x1 + 22}" y2="378" stroke="#b7ad9e" stroke-width="6" stroke-linecap="round"/><line x1="${x2 - 36}" y1="${(y1 + y2) / 2}" x2="${x2 - 30}" y2="378" stroke="#b7ad9e" stroke-width="6" stroke-linecap="round"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#c9bfb0" stroke-width="16" stroke-linecap="round"/>`;
    if (ex.scene === "flat-bench") return bench(120, 228, 390, 234);
    if (ex.scene === "incline-bench") return bench(150, 196, 420, 276);
    if (ex.scene === "mat") return `<rect x="110" y="366" width="420" height="10" rx="5" fill="#ddd4c6"/>`;
    if (ex.scene === "lat") return `<rect x="330" y="36" width="14" height="250" rx="3" fill="#cfc6b8"/><rect x="230" y="286" width="120" height="14" rx="4" fill="#c9bfb0"/>`;
    if (ex.scene === "row") return `<rect x="180" y="278" width="90" height="14" rx="4" fill="#c9bfb0"/><line x1="500" y1="250" x2="500" y2="360" stroke="#b7ad9e" stroke-width="8" stroke-linecap="round"/>`;
    if (ex.scene === "step") return `<rect x="300" y="366" width="78" height="14" rx="3" fill="#cfc6b8"/>`;
    if (ex.scene === "fly-bench") return `<rect x="246" y="36" width="148" height="330" rx="74" fill="#ddd4c6"/>`;
    return "";
  }

  function svg(ex, t) {
    const pose = lerp(ex.poseA, ex.poseB, t);
    const floor = ex.view === "fly" ? "" : `<line x1="36" y1="386" x2="604" y2="386" stroke="#d3c9ba" stroke-width="2"/>`;
    return `<svg viewBox="0 0 640 420" role="img" aria-label="${ex.name}">
      ${floor}
      ${scene(ex)}
      ${person(pose, ex)}
      ${gear(pose, ex)}
      ${ex.view === "fly" ? "" : shoes(pose, ex)}
      ${hands(pose, ex)}
    </svg>`;
  }

  window.KaiDraw = { svg };
})();
