/*
 * Town Wiring Helper - logic.js
 *
 * Pure calculation functions: no DOM, no storage, no network.
 * Every game value comes from data.js (window.TWH_DATA).
 *
 * Step text uses two tokens that the UI turns into styled elements:
 *   {{key:Shift+G}}  a keybind
 *   {{cmd:!wc}}      a chat command
 * plainText() turns them back into ordinary text.
 */
(function (root) {
  "use strict";

  const D = root.TWH_DATA;
  if (!D) throw new Error("data.js must be loaded before logic.js");

  const T = D.T;
  const K = D.keys;
  const W = D.wire;
  const GREY = D.reservedColour.name;
  const TR = W.transparency;

  /* ------------------------------------------------------------------ */
  /* Small helpers                                                       */
  /* ------------------------------------------------------------------ */

  /** Formats a number without float noise: 1 -> "1", 0.5 -> "0.5". */
  function fmt(n) {
    if (typeof n === "string") return n;
    if (typeof n !== "number" || !isFinite(n)) return "-";
    const r = Math.round(n * 1000) / 1000;
    return String(r === 0 ? 0 : r);
  }
  const key = (k) => "{{key:" + k + "}}";
  const cmd = (c) => "{{cmd:" + c + "}}";

  function plainText(t) {
    return String(t).replace(/\{\{(key|cmd):([^}]*)\}\}/g, "$2");
  }

  function hashText(s) {
    let h = 5381;
    const str = String(s);
    for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  }

  function listJoin(items) {
    if (items.length <= 1) return items.join("");
    if (items.length === 2) return items[0] + " and " + items[1];
    return items.slice(0, -1).join(", ") + " and " + items[items.length - 1];
  }

  function slug(s) {
    return String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "build";
  }

  const paletteNames = () => D.palette.map((p) => p.name);
  const colourInfo = (name) =>
    D.palette.find((p) => p.name === name) || (D.partColours || []).find((p) => p.name === name) ||
    (name === GREY ? D.reservedColour : null);

  /* ------------------------------------------------------------------ */
  /* Directions                                                          */
  /* x = left/right as seen from the front, y = up/down, z = forward/back */
  /* ------------------------------------------------------------------ */
  const DIRS = {
    left: { label: "left", x: -1, y: 0, z: 0 },
    right: { label: "right", x: 1, y: 0, z: 0 },
    up: { label: "up", x: 0, y: 1, z: 0 },
    down: { label: "down", x: 0, y: -1, z: 0 },
    forward: { label: "forward (away from you)", x: 0, y: 0, z: 1 },
    back: { label: "back (towards you)", x: 0, y: 0, z: -1 }
  };

  /** Vector from wire 1 to wire 2 for a move of `distance` studs in `dir`. */
  function offsetVector(dir, distance) {
    const d = DIRS[dir];
    if (!d) throw new Error("Unknown direction: " + dir);
    return { x: d.x * distance, y: d.y * distance, z: d.z * distance };
  }

  /* ------------------------------------------------------------------ */
  /* Core calculations                                                   */
  /* ------------------------------------------------------------------ */

  /** A sliding door moves its full width, so wire 2 sits `width` studs from wire 1. */
  function slidingOffset(width) {
    return Number(width);
  }

  /** Lift travel = levels apart x level height. */
  function liftTravel(fromLevel, toLevel, levelHeight) {
    return Math.abs(Number(toLevel) - Number(fromLevel)) * Number(levelHeight);
  }

  /** Does a rising door fit under the ceiling? */
  function risingFits(height, rise, headroom) {
    return Number(height) + Number(rise) <= Number(headroom);
  }

  /** Validates an Image ID (sound). Blank or 0 = no sound. 1..15 can glitch wiring. */
  function checkSound(raw) {
    const s = raw == null ? "" : String(raw).trim();
    if (s === "" || s === "0") return { id: "0", warning: null };
    if (!/^\d+$/.test(s)) {
      return {
        id: "0",
        warning: { level: "warn", text: "\"" + s + "\" isn't a whole number, so no sound was added. Use an audio asset ID from the Creator Store, or leave it blank." }
      };
    }
    const n = Number(s);
    if (n >= W.glitchIdMin && n <= W.glitchIdMax) {
      return {
        id: s,
        warning: {
          level: "danger",
          text: "Image ID " + n + " is between " + W.glitchIdMin + " and " + W.glitchIdMax + ". IDs in that range can glitch wiring. Set it to 0 or leave it blank.",
          confidence: "official", source: "wiki"
        }
      };
    }
    return { id: s, warning: null };
  }

  /* ------------------------------------------------------------------ */
  /* Colour planner                                                      */
  /* ------------------------------------------------------------------ */

  /**
   * Gives each system a unique colour from the palette.
   * Keeps a system's own pick if it is a palette colour nobody earlier has.
   * Never assigns the reserved colour (Medium stone grey).
   * @param {Array<{name:string, colour?:string}>} systems
   * @returns {{assignments:Array<{name:string, colour:string|null, kept:boolean}>, overflow:number}}
   */
  function planColours(systems) {
    const names = paletteNames();
    const used = new Set();
    const out = systems.map((s) => ({ name: s.name, colour: null, kept: false }));

    systems.forEach((s, i) => {
      const c = s.colour;
      if (c && c !== GREY && names.includes(c) && !used.has(c)) {
        out[i].colour = c;
        out[i].kept = true;
        used.add(c);
      }
    });
    let overflow = 0;
    out.forEach((o) => {
      if (o.colour) return;
      const free = names.find((n) => !used.has(n));
      if (free) {
        o.colour = free;
        used.add(free);
      } else {
        overflow++;
      }
    });
    return { assignments: out, overflow: overflow };
  }

  /** Finds colours used by more than one system, and any use of the reserved colour. */
  function colourClashes(systems) {
    const by = {};
    systems.forEach((s) => {
      if (!s.colour) return;
      (by[s.colour] = by[s.colour] || []).push(s.name || "(unnamed)");
    });
    const clashes = Object.keys(by)
      .filter((c) => by[c].length > 1)
      .map((c) => ({ colour: c, systems: by[c] }));
    const reserved = systems.filter((s) => s.colour === GREY).map((s) => s.name || "(unnamed)");
    return { clashes: clashes, reserved: reserved };
  }

  /* ------------------------------------------------------------------ */
  /* Recipe form fields                                                  */
  /* ------------------------------------------------------------------ */

  const LEVELS = [
    { v: "-1", label: "Basement" },
    { v: "0", label: "Ground" },
    { v: "1", label: "Floor 2" },
    { v: "2", label: "Floor 3" },
    { v: "3", label: "Floor 4" },
    { v: "4", label: "Floor 5" }
  ];
  const levelName = (v) => (LEVELS.find((l) => l.v === String(v)) || { label: "Level " + v }).label;

  const num = (id, label, def, extra) =>
    Object.assign({ id: id, type: "number", label: label, def: def, min: 0.1, max: 200, step: 0.1, unit: "studs" }, extra || {});
  const secs = (id, label, def, help) =>
    num(id, label, def, { unit: "s", min: 0.05, max: 120, step: 0.05, help: help });
  const sel = (id, label, options, def, help) => ({ id: id, type: "select", label: label, options: options, def: def, help: help });
  const colourField = (id, label, def, help) => ({ id: id, type: "colour", label: label, def: def, help: help });
  const check = (id, label, def, help) => ({ id: id, type: "checkbox", label: label, def: def, help: help });
  const choice = (id, label, options, def, help) => ({ id: id, type: "choice", label: label, options: options, def: def, help: help });
  /** Show a field only while every input in cond has that value. Nested fields sit indented under their switch. */
  const when = (f, cond, nested) => (Object.keys(cond).length ? Object.assign(f, { showIf: cond, nested: !!nested }) : f);
  const sound = (help) => ({ id: "sound", type: "sound", label: "Sound (Image ID)", def: "", help: help || "Optional. An audio asset ID from the Creator Store. Leave blank for no sound." });

  const slideDirs = [
    { v: "left", label: "Left (seen from the front)" },
    { v: "right", label: "Right (seen from the front)" }
  ];
  const fourDirs = [
    { v: "left", label: "Left" }, { v: "right", label: "Right" },
    { v: "up", label: "Up" }, { v: "down", label: "Down" }
  ];

  function normField(f, v) {
    switch (f.type) {
      case "number": {
        if ((v === "" || v == null) && f.optional) return "";
        let n = typeof v === "number" ? v : parseFloat(v);
        if (!isFinite(n)) n = f.def;
        if (f.min != null && n < f.min) n = f.min;
        if (f.max != null && n > f.max) n = f.max;
        if (f.integer) n = Math.round(n);
        return n;
      }
      case "select":
      case "choice": {
        const vals = f.options.map((o) => String(o.v));
        return vals.includes(String(v)) ? String(v) : String(f.def);
      }
      case "colour":
        return paletteNames().includes(v) ? v : f.def;
      case "checkbox":
        return typeof v === "boolean" ? v : !!f.def;
      case "sound":
        return v == null ? "" : String(v).trim().slice(0, 24);
      case "text": {
        const s = v == null ? "" : String(v).trim().slice(0, 40);
        return s || f.def;
      }
      case "list": {
        let arr = Array.isArray(v) ? v.slice(0, f.max) : f.def.slice();
        while (arr.length < f.min) arr.push(f.newItem(arr.length));
        return arr.map((it, i) => {
          const o = {};
          const base = f.newItem(i);
          f.itemFields.forEach((sf) => {
            const raw = it && it[sf.id] !== undefined ? it[sf.id] : base[sf.id];
            o[sf.id] = normField(sf, raw);
          });
          return o;
        });
      }
      default:
        return v;
    }
  }

  function normaliseInputs(recipeId, raw) {
    const r = getRecipe(recipeId);
    const out = {};
    r.fields.forEach((f) => {
      out[f.id] = normField(f, raw ? raw[f.id] : undefined);
    });
    return out;
  }

  /* ------------------------------------------------------------------ */
  /* Part and step builders                                              */
  /* ------------------------------------------------------------------ */

  function plainPart(group, name, colour, place, extra) {
    return Object.assign({ group: group, name: name, r1: null, r2: "", imageId: "", colour: colour || "Your choice", place: place }, extra || {});
  }

  function wirePart(group, name, r1, r2, imageId, colour, place, extra) {
    return Object.assign({
      group: group, name: name, r1: r1,
      r2: r2 == null ? "-" : fmt(r2),
      imageId: imageId == null ? "0" : String(imageId),
      colour: colour, place: place
    }, extra || {});
  }

  const step = (section, text, extra) => Object.assign({ section: section, text: text }, extra || {});

  function wireStep(section, p, label, how) {
    const r2 = p.r2 === "-" ? " (R2 not used)" : ", R2 " + p.r2;
    let t = "Make " + label + ": press " + key(K.newPart) + " for a new part and paint it " + p.colour +
      ". Press " + key(K.texture) + " and add a Texture (not a Decal) with Transparency " + TR +
      ", R1 " + p.r1 + r2 + " and Image ID " + p.imageId + ".";
    if (p.partTransparency != null) t += " Then set the part's own Transparency to " + p.partTransparency + " so E lands on " + (p.eOn || "the button") + ".";
    if (how) t += " " + how;
    return step(section, t);
  }

  function groupStep(section, names, extra) {
    return step(section, key(K.multiSelect) + " " + listJoin(names) + ", then press " + key(K.group) + " to group them." + (extra ? " " + extra : ""));
  }

  function prepSteps() {
    const sec = "Before you start";
    return [
      step(sec, "Stand on your own plot, or on a plot whose owner trusted you with " + cmd("!ptrust") + "."),
      step(sec, "Type " + cmd("!btools") + " (or " + cmd("!bt") + ") to get the building tools."),
      step(sec, "If anything on your plot is already wired, type " + cmd("!uwc") + " first so you can edit it.")
    ];
  }

  function finishSteps(testText, saveName) {
    const sec = "Wire it and test";
    return [
      step(sec, "Type " + cmd("!wc") + " to wire it."),
      step(sec, testText),
      step(sec, "Need a change later? Type " + cmd("!uwc") + ", edit, then " + cmd("!wc") + " again."),
      step(sec, "Save your plot: " + cmd("!nsave " + saveName) + ".")
    ];
  }

  /**
   * A moving group's three basics: the moving part, wire 1 and wire 2.
   * o: { group, section, panelName, panelStep, panelPlace, thing, dir, distance, openS, closeS, soundId,
   *      goWord, backWord, w1How, w2How, w2Place }
   */
  function mover(o) {
    const d = DIRS[o.dir];
    const parts = [];
    const steps = [];
    parts.push(plainPart(o.group, o.panelName, o.panelColour, o.panelPlace));
    steps.push(step(o.section, o.panelStep));
    const w1 = wirePart(o.group, "Wire 1 (start)", T.START, o.closeS, o.soundId, GREY,
      o.w1Place || "Your reference point. Anywhere in this group, e.g. just above the " + o.thing + ".");
    const w2 = wirePart(o.group, "Wire 2 (end)", T.END, o.openS, "0", GREY,
      o.w2Place || fmt(o.distance) + " studs " + d.label + " of wire 1. Same rotation.");
    parts.push(w1, w2);
    steps.push(wireStep(o.section, w1, "wire 1 (start)",
      o.w1How || "Press " + key(K.move) + " and put it near the " + o.thing + ", e.g. just above it. R2 " + w1.r2 + " is the seconds to " + o.backWord + "."));
    steps.push(wireStep(o.section, w2, "wire 2 (end)",
      o.w2How || "Press " + key(K.move) + " and place it exactly " + fmt(o.distance) + " studs " + d.label + " of wire 1, with the same rotation. R2 " + w2.r2 + " is the seconds to " + o.goWord + "."));
    return { parts: parts, steps: steps };
  }

  /** A button group: button part, wire 1 and wire 2 (made non-interactable) and a sender. */
  function buttonGroup(o) {
    const g = o.group;
    const sec = o.section;
    const parts = [
      plainPart(g, o.buttonName || "Button", "Your choice", o.place || "Where players press it, e.g. on the wall beside the door."),
      wirePart(g, "Button wire 1 (start)", T.START, o.seconds, "0", GREY, "Next to the button. Its part Transparency is 1.", { partTransparency: W.buttonWirePartTransparency }),
      wirePart(g, "Button wire 2 (end)", T.END, o.seconds, "0", GREY,
        o.travel > 0 ? fmt(o.travel) + " studs from wire 1, pointing into the wall (the push). Part Transparency 1." : "Same spot and rotation as wire 1 (no movement). Part Transparency 1.",
        { partTransparency: W.buttonWirePartTransparency }),
      wirePart(g, "Sender", T.SENDER, 1, "0", o.colour, "Anywhere in the button group. Senders have no distance limit inside your plot.")
    ];
    const steps = [
      step(sec, "Press " + key(K.newPart) + " to make the " + (o.buttonName || "button").toLowerCase() + " and put it " + (o.where || "where players will press it") + "."),
      wireStep(sec, parts[1], "button wire 1", "Put it next to the button."),
      wireStep(sec, parts[2], "button wire 2",
        o.travel > 0 ? "Place it " + fmt(o.travel) + " studs from wire 1 towards the wall, so the button pushes in a little."
          : "Put it on exactly the same spot as wire 1, so the button doesn't move."),
      wireStep(sec, parts[3], "the sender", "It sends " + o.colour + " to every receiver of that colour on your plot. It fires only when wire 1's time (R2 " + parts[1].r2 + ") completes, so keep that number small."),
      groupStep(sec, ["the " + (o.buttonName || "button").toLowerCase(), "both button wires", "the sender"])
    ];
    return { parts: parts, steps: steps };
  }

  /**
   * A lever group. Town has no lever part: this is a button group whose wire 2 is rotated
   * on the spot instead of moved, so the handle tips over on a pivot (the official rotation rule).
   */
  function leverGroup(o) {
    if (o.style === "console") return consoleLeverGroup(o);
    const g = o.group;
    const sec = o.section;
    const hide = { partTransparency: W.buttonWirePartTransparency, eOn: "the lever" };
    const parts = [
      plainPart(g, "Lever handle", "Your choice", (o.place || "Where players pull it, e.g. on the wall beside the door.") + " A thin upright bar, about 0.4 x 2 x 0.4 studs."),
      wirePart(g, "Lever wire 1 (start)", T.START, o.seconds, "0", GREY, "At the bottom end of the handle. This point is the pivot. Part Transparency 1.", hide),
      wirePart(g, "Lever wire 2 (end)", T.END, o.seconds, "0", GREY,
        "Same spot as wire 1, rotated " + o.angle + "° on the axis that runs along the wall, so the handle tips towards you. Part Transparency 1.",
        Object.assign({ confidence: "unverified" }, hide)),
      wirePart(g, "Sender", T.SENDER, 1, "0", o.colour, "Anywhere in the lever group. Senders have no distance limit inside your plot.")
    ];
    const steps = [
      step(sec, "Press " + key(K.newPart) + " to make the lever handle, a thin upright bar about 0.4 x 2 x 0.4 studs, and press " + key(K.move) + " to put it " + (o.where || "where players will pull it") + "."),
      wireStep(sec, parts[1], "lever wire 1", "Put it at the bottom end of the handle. That point is the pivot the lever turns on."),
      wireStep(sec, parts[2], "lever wire 2",
        "Put it on exactly the same spot as wire 1, then rotate it " + o.angle + "° on the axis that runs along the wall, so the top of the handle tips towards you. The lever turns by the angle between the two wires."),
      wireStep(sec, parts[3], "the sender", "It sends " + o.colour + " to every receiver of that colour on your plot. It fires only when wire 1's time (R2 " + parts[1].r2 + ") completes, so keep that number small."),
      groupStep(sec, ["the lever handle", "both lever wires", "the sender"])
    ];
    return { parts: parts, steps: steps };
  }

  /** Console lever sizes in studs (wide x tall x long). A suggested build, not a game rule. */
  const CONSOLE = {
    base: [3, 1, 5], slot: [0.3, 0.1, 4], slotGap: 0.8, track: [1, 0.1, 3.6],
    arm: [0.3, 1.5, 0.3], bar: [2.4, 0.6, 0.6], cap: 0.7
  };
  const dims = (a) => a.map(fmt).join(" x ");

  /**
   * A console lever: a slotted base that stays still, and a handle (two arms, a cylinder crossbar
   * and two red ball caps) that tips back along the slots. Same wiring as the simple lever.
   */
  function consoleLeverGroup(o) {
    const C = CONSOLE;
    const bg = "Lever base (stays still)";
    const g = o.group;
    const sec = o.section;
    const bsec = "Build the lever base";
    const hide = { partTransparency: W.buttonWirePartTransparency, eOn: "the lever" };
    const where = o.where || "where players can reach it";
    const parts = [
      plainPart(bg, "Base", "Dark stone grey", (o.place || "Where players can reach it, e.g. on a desk beside the door.") + " " + dims(C.base) + " studs (wide x tall x long). Not wired."),
      plainPart(bg, "Left slot", "Really black", dims(C.slot) + " studs, on top of the base, running front to back, " + fmt(C.slotGap) + " studs left of the middle."),
      plainPart(bg, "Right slot", "Really black", dims(C.slot) + " studs, the same but " + fmt(C.slotGap) + " studs right of the middle."),
      plainPart(bg, "Red track", "Really red", dims(C.track) + " studs, on top of the base between the two slots."),
      plainPart(g, "Left arm", "Dark stone grey", dims(C.arm) + " studs, standing upright in the middle of the left slot."),
      plainPart(g, "Right arm", "Dark stone grey", dims(C.arm) + " studs, standing upright in the middle of the right slot."),
      plainPart(g, "Crossbar (Cylinder)", "Light stone grey", dims(C.bar) + " studs, lying left to right across the tops of both arms."),
      plainPart(g, "Left cap (Ball)", "Really red", fmt(C.cap) + " studs across, on the left end of the crossbar."),
      plainPart(g, "Right cap (Ball)", "Really red", fmt(C.cap) + " studs across, on the right end of the crossbar."),
      wirePart(g, "Lever wire 1 (start)", T.START, o.seconds, "0", GREY, "On top of the base, halfway between the bottoms of the two arms. This point is the pivot. Part Transparency 1.", hide),
      wirePart(g, "Lever wire 2 (end)", T.END, o.seconds, "0", GREY,
        "Same spot as wire 1, rotated " + o.angle + "° on the left-to-right axis (the one the crossbar lies along), so the handle tips back along the slots. Part Transparency 1.",
        Object.assign({ confidence: "unverified" }, hide)),
      wirePart(g, "Sender", T.SENDER, 1, "0", o.colour, "Tucked under or behind the base, out of sight. Senders have no distance limit inside your plot.")
    ];
    const w1 = parts[9], w2 = parts[10], snd = parts[11];
    const steps = [
      step(bsec, "Press " + key(K.newPart) + ", pick a Normal part and press " + key(K.resize) + " to size it " + dims(C.base) + " studs (wide x tall x long). Paint it Dark stone grey and press " + key(K.move) + " to put it " + where + ". This is the base. It stays still, so it never goes in the lever group."),
      step(bsec, "Make the two slots: two Normal parts " + dims(C.slot) + " studs, painted Really black. Lay them on top of the base, running front to back, " + fmt(C.slotGap) + " studs each side of the middle."),
      step(bsec, "Make the red track: a Normal part " + dims(C.track) + " studs, painted Really red, laid on top of the base between the slots."),
      step(bsec, "Optional, for the sloped look: put a Wedge part along each edge of the base, painted Dark stone grey, and a thin Light stone grey strip on the front. Keep these out of the lever group too."),
      step(sec, "Make the two arms: two Normal parts " + dims(C.arm) + " studs, painted Dark stone grey. Stand one upright in the middle of each slot, with its bottom end on the base."),
      step(sec, "Make the crossbar: press " + key(K.newPart) + " and pick a Cylinder. Size it " + dims(C.bar) + " studs and paint it Light stone grey. Lay it left to right across the tops of both arms (press " + key(K.rotate) + " to turn it if it stands up)."),
      step(sec, "Make the two end caps: two Ball parts " + fmt(C.cap) + " studs across, painted Really red. Put one on each end of the crossbar."),
      wireStep(sec, w1, "lever wire 1", "Put it on top of the base, halfway between the bottoms of the two arms. That point is the pivot the handle tips on."),
      wireStep(sec, w2, "lever wire 2",
        "Put it on exactly the same spot as wire 1, then press " + key(K.rotate) + " and rotate it " + o.angle + "° on the left-to-right axis (the one the crossbar lies along), so the handle tips back along the slots. The handle turns by the angle between the two wires."),
      wireStep(sec, snd, "the sender", "Tuck it under or behind the base, out of sight. It sends " + o.colour + " to every receiver of that colour on your plot. It fires only when wire 1's time (R2 " + w1.r2 + ") completes, so keep that number small."),
      groupStep(sec, ["both arms", "the crossbar", "both end caps", "both lever wires", "the sender"], "Leave the base, slots and red track out of this group so they stay still.")
    ];
    return { parts: parts, steps: steps };
  }

  /** Keypad sizes in studs (wide x tall x thick). A suggested build, not a game rule. */
  const KEYPAD = {
    panel: [2.4, 3.8, 0.3], screen: [1.9, 0.4, 0.1], key: [0.5, 0.5, 0.2], gap: 0.2,
    rows: [["1", "2", "3"], ["4", "5", "6"], ["7", "8", "9"], ["*", "0", "#"]]
  };
  const keypadKeys = KEYPAD.rows.reduce((a, r) => a.concat(r), []);
  const ROW_WORDS = ["top row", "second row", "third row", "bottom row"];
  const COL_WORDS = ["left", "middle", "right"];

  /** Where a key sits in the 3 by 4 grid, counted like a phone keypad. */
  function keyPos(k) {
    let row = 0, col = 0;
    KEYPAD.rows.forEach((r, ri) => { const ci = r.indexOf(k); if (ci >= 0) { row = ri; col = ci; } });
    return { row: row, col: col, text: ROW_WORDS[row] + ", " + COL_WORDS[col] };
  }
  const keyName = (k) => (k === "*" ? "the * key" : k === "#" ? "the # key" : "key " + k);

  /**
   * A keypad. Town has no keypad or code lock in the guides, so this is a panel of plain keys
   * with one real key hidden among them: that key is a button group (the official button wiring).
   */
  function keypadGroup(o) {
    const P = KEYPAD;
    const pg = "Keypad panel (stays still)";
    const g = o.group;
    const sec = o.section;
    const psec = "Build the keypad panel";
    const hide = { partTransparency: W.buttonWirePartTransparency, eOn: "the key" };
    const k = o.secret;
    const pos = keyPos(k);
    const name = keyName(k);
    const Name = name.charAt(0).toUpperCase() + name.slice(1);
    const others = keypadKeys.filter((x) => x !== k);
    const where = o.where || "on the wall beside the door";
    const parts = [
      plainPart(pg, "Panel", "Dark stone grey", (o.place || "On the wall beside the door.") + " " + dims(P.panel) + " studs (wide x tall x thick). Not wired."),
      plainPart(pg, "Screen strip", "Really black", dims(P.screen) + " studs, across the top of the panel's face. Just for looks."),
      plainPart(pg, "Other " + others.length + " keys", "Light stone grey", dims(P.key) + " studs each, in the 3 by 4 grid on the panel's face, " + fmt(P.gap) + " studs apart. Every spot except " + name + " (" + pos.text + "). Plain parts, not wired."),
      plainPart(g, Name + " (the real key)", "Light stone grey", dims(P.key) + " studs, in its spot in the grid (" + pos.text + "). Same size and colour as the others, so it doesn't stand out."),
      wirePart(g, "Key wire 1 (start)", T.START, o.seconds, "0", GREY, "Behind the panel, level with " + name + ". Its part Transparency is 1.", hide),
      wirePart(g, "Key wire 2 (end)", T.END, o.seconds, "0", GREY,
        o.travel > 0 ? fmt(o.travel) + " studs from wire 1, pointing into the wall (the push). Part Transparency 1." : "Same spot and rotation as wire 1 (no movement). Part Transparency 1.",
        hide),
      wirePart(g, "Sender", T.SENDER, 1, "0", o.colour, "Behind the panel, out of sight. Senders have no distance limit inside your plot.")
    ];
    const w1 = parts[4], w2 = parts[5], snd = parts[6];
    const grid = P.rows.map((r) => r.join(" ")).join(" / ");
    const steps = [
      step(psec, "Press " + key(K.newPart) + ", pick a Normal part and press " + key(K.resize) + " to size it " + dims(P.panel) + " studs (wide x tall x thick). Paint it Dark stone grey and press " + key(K.move) + " to put it " + where + ". This is the panel. It stays still, so it never goes in the key group."),
      step(psec, "Make the screen strip: a Normal part " + dims(P.screen) + " studs, painted Really black, across the top of the panel's face. It's just for looks."),
      step(psec, "Make the other " + others.length + " keys: Normal parts " + dims(P.key) + " studs, painted Light stone grey, in a 3 by 4 grid below the screen strip, " + fmt(P.gap) + " studs apart, counted like a phone keypad (" + grid + "). Leave the spot for " + name + " empty (" + pos.text + "). The keys have no numbers in Town unless you add your own. These are plain parts, so pressing them does nothing."),
      step(sec, "Make " + name + ": a Normal part " + dims(P.key) + " studs, painted Light stone grey like the others, in the empty spot (" + pos.text + "). This is the real key."),
      wireStep(sec, w1, "key wire 1", "Put it just behind the panel, level with " + name + ", so players can't see it."),
      wireStep(sec, w2, "key wire 2",
        o.travel > 0 ? "Place it " + fmt(o.travel) + " studs from wire 1 towards the wall, so the key pushes in a little." : "Put it on exactly the same spot as wire 1, so the key doesn't move."),
      wireStep(sec, snd, "the sender", "Tuck it behind the panel, out of sight. It sends " + o.colour + " to every receiver of that colour on your plot. It fires only when wire 1's time (R2 " + w1.r2 + ") completes, so keep that number small."),
      groupStep(sec, [name, "both key wires", "the sender"], "Leave the panel, screen strip and other keys out of this group, so only the real key moves.")
    ];
    return { parts: parts, steps: steps };
  }

  /** Where the button or lever goes: buttons and simple levers on a wall, a console lever on a desk. */
  function controlSpot(i, thing) {
    if (i.controlType === "keypad") return { where: "on the wall beside the " + thing, place: "Where players can reach it, e.g. on the wall beside the " + thing + "." };
    if (i.controlType !== "lever") return { where: "on the wall beside the " + thing, place: "Where players press it, e.g. on the wall beside the " + thing + "." };
    if (i.leverStyle === "console") return { where: "on a desk or the floor beside the " + thing, place: "Where players can reach it, e.g. on a desk beside the " + thing + "." };
    return { where: "on the wall beside the " + thing, place: "Where players pull it, e.g. on the wall beside the " + thing + "." };
  }

  /** The button or lever group a door's receiver listens to, from the form's control inputs. */
  function controlGroup(i, o) {
    if (i.controlType === "keypad") {
      return keypadGroup({ group: "Keypad key group", section: "Build the real key", colour: i.colour, seconds: i.buttonS, travel: i.keyPush, secret: i.secretKey, where: o.where, place: o.place });
    }
    return i.controlType === "lever"
      ? leverGroup({ group: "Lever group", section: "Build the lever", colour: i.colour, seconds: i.buttonS, angle: i.leverAngle, style: i.leverStyle, where: o.where, place: o.place })
      : buttonGroup({ group: "Button group", section: "Build the button", colour: i.colour, seconds: i.buttonS, travel: i.buttonTravel, where: o.where, place: o.place });
  }

  function controlWarnings(i, thing) {
    const lever = i.controlType === "lever";
    const keypad = i.controlType === "keypad";
    const w = lever ? "lever" : keypad ? "key" : "button";
    const kn = keypad ? keyName(i.secretKey) : "";
    const out = [
      badge("official", "A " + thing + " with a receiver (type 4) opens and closes only from its button." + (lever ? " Here the lever is that button." : keypad ? " Here " + kn + " on the keypad is that button." : ""), "info", "wiki-signal-door"),
      badge("official", "The sender and receiver must be exactly the same colour (" + i.colour + "). " + D.colourReminder, "info", "wiki-type3"),
      badge("official", "Setting the part Transparency of the " + w + "'s wire 1 and wire 2 to 1 makes them non-interactable, so E lands on the " + w + ".", "info", "wiki-signal-door")
    ];
    if (keypad) {
      out.push(badge("unverified", "None of the guides mention a keypad or code lock in Town. This keypad is a button group hidden among plain keys: only " + kn + " opens the " + thing + ", and anyone who presses it gets in. There's no code of several digits.", "warn"));
      out.push(badge("unverified", "The guides don't say whether Town shows a hint when you look at a wired group. If it does, the hint would give away the real key, so check in game.", "warn"));
      out.push(badge("community", "Press " + K.resize + " to resize parts.", "info", "paryx-building"));
      out.push(badge(null, "Building tip: the panel, screen strip and other keys stay out of the key group, so only the real key moves. Only tell your secret key to players you trust.", "info"));
      if (i.keyPush === 0) out.push(badge("unverified", "With a key push of 0, wire 1 and wire 2 sit on the same spot. The guides don't say whether a zero move still fires the sender.", "warn"));
    } else if (lever) {
      out.push(badge("unverified", "Town has no lever part. This lever is a button group whose handle tips over instead of pushing in, using the official rotation rule. The guides don't say whether it stays tipped or springs back like a button, so test it in game.", "warn"));
      out.push(badge("official", "Rotating the wire pair rotates the object, pivoting on the centre of wires 1 and 2.", "info", "wiki"));
      if (i.leverStyle === "console") {
        out.push(badge("community", "The New part tool (" + K.newPart + ") has Cylinder, Ball and Wedge shapes as well as Normal, and " + K.resize + " resizes and " + K.rotate + " rotates.", "info", "paryx-building"));
        out.push(badge(null, "Building tip: the base, slots and red track stay out of the lever group, so only the handle tips.", "info"));
      } else {
        out.push(badge(null, "Building tip: if you add a base plate behind the lever, keep it out of the lever group so only the handle turns.", "info"));
      }
    } else if (i.buttonTravel === 0) {
      out.push(badge("unverified", "With a button push of 0, wire 1 and wire 2 sit on the same spot. The guides don't say whether a zero move still fires the sender.", "warn"));
    }
    return out;
  }

  /**
   * The optional "Open it with a button or lever" for doors that normally open with E.
   * Null when the box isn't ticked. Otherwise: the receiver for the door group, the control group,
   * its warnings, a key value, the signal path and the test step.
   */
  function doorControl(i, o) {
    if (!i.control) return null;
    const lever = i.controlType === "lever";
    const name = lever ? "Lever" : "Button";
    const lower = name.toLowerCase();
    const recv = wirePart(o.group, "Receiver", T.RECEIVER, null, "0", i.colour, "Anywhere in the " + o.thing + " group, e.g. on top of the " + o.thing + ".");
    const g = controlGroup(i, controlSpot(i, o.thing));
    return {
      name: name,
      recv: recv,
      recvStep: wireStep(o.section, recv, "the receiver", "Put it anywhere in the " + o.thing + " group, e.g. on top of the " + o.thing + "."),
      parts: g.parts,
      steps: g.steps,
      warnings: controlWarnings(i, o.thing),
      value: { label: name + " colour", value: i.colour, colour: i.colour },
      flow: {
        nodes: [{ id: "b", label: name, sub: "sender", col: 0, row: 0 }, { id: "d", label: o.Thing, sub: "receiver", col: 1, row: 0 }],
        edges: [{ from: "b", to: "d", colour: i.colour }]
      },
      test: (moves) => "Press " + key(K.interact) + " on the " + lower + ". The " + o.thing + " should " + moves + ". Pressing " + key(K.interact) + " on the " + o.thing + " itself does nothing now."
    };
  }

  const controlTypes = [{ v: "button", label: "Button" }, { v: "lever", label: "Lever" }];
  const leverStyles = [{ v: "console", label: "Console lever" }, { v: "bar", label: "Simple bar" }];
  const keypadControlTypes = controlTypes.concat([{ v: "keypad", label: "Keypad" }]);

  /** Button push, lever angle and timing, shown for whichever control is picked. */
  function controlTuning(cond, nested, withKeypad) {
    const and = (extra) => Object.assign({}, cond, extra);
    const keypadFields = withKeypad ? [
      when(sel("secretKey", "Secret key", keypadKeys.map((k) => ({ v: k, label: k + " (" + keyPos(k).text + ")" })), "7", "The one key that opens it. The other keys do nothing. Pick your own and keep it to yourself."), and({ controlType: "keypad" }), nested),
      when(num("keyPush", "Key push", 0.1, { min: 0, max: 0.5, step: 0.05, help: "How far the real key moves in. Keep it small so it looks like the others." }), and({ controlType: "keypad" }), nested)
    ] : [];
    return [
      when(num("buttonTravel", "Button push", 0.2, { min: 0, max: 2, step: 0.1, help: "How far the button moves in. 0 = it stays still (not confirmed)." }), and({ controlType: "button" }), nested),
      when(choice("leverStyle", "Lever style", leverStyles, "console", "Console: a handle on two arms over a slotted base. Simple bar: one upright bar on a wall."), and({ controlType: "lever" }), nested),
      when(num("leverAngle", "Lever tip angle", 45, { unit: "°", min: 1, max: 180, step: 1, integer: true, help: "How far the handle tips over: the rotation on lever wire 2." }), and({ controlType: "lever" }), nested)
    ].concat(keypadFields, [
      when(secs("buttonS", withKeypad ? "Button, lever or key time" : "Button or lever time", 0.2, "R2 on both of its wires. The sender fires when wire 1's time completes."), cond, nested)
    ]);
  }

  /** The tick box and its options, for doors that open with E unless you tick it. */
  function controlFields(colourDef) {
    const on = { control: true };
    return [
      check("control", "Open it with a button or lever", false, "Adds a receiver to the door and a separate button or lever. Pressing E on the door itself then does nothing."),
      when(choice("controlType", "Use a", controlTypes, "button"), on, true),
      when(colourField("colour", "Signal colour", colourDef, "The sender and receiver must be exactly this colour. Pick from your colour planner."), on, true)
    ].concat(controlTuning(on, true));
  }

  function badge(confidence, text, level, source) {
    return { confidence: confidence || null, text: text, level: level || "info", source: source || null };
  }

  /* ------------------------------------------------------------------ */
  /* Recipes                                                             */
  /* ------------------------------------------------------------------ */

  const doorSizeFields = (w, h, t) => [
    num("width", "Door width", w, { help: "Left to right." }),
    num("height", "Door height", h),
    num("thickness", "Thickness", t)
  ];

  const RECIPES = [];

  /* 1. Sliding door ---------------------------------------------------- */
  RECIPES.push({
    id: "sliding-door", title: "Sliding door", icon: "slide", group: "Doors", confidence: "official",
    blurb: "Press E and it slides open by its own width.",
    fields: doorSizeFields(6, 9, 1).concat([
      sel("direction", "Slide direction", slideDirs, "left"),
      secs("openS", "Open time", 1, "Wire 2's R2: seconds to slide open."),
      secs("closeS", "Close time", 1, "Wire 1's R2: seconds to slide shut."),
      sound("Optional. Plays when the door is activated (wire 1's Image ID).")
    ], controlFields("Really blue")),
    build(i) {
      const offset = slidingOffset(i.width);
      const snd = checkSound(i.sound);
      const size = fmt(i.width) + " x " + fmt(i.height) + " x " + fmt(i.thickness);
      const m = mover({
        group: "Door group", section: "Build the door", thing: "door",
        panelName: "Door panel", panelPlace: "In the doorway, where the closed door sits. " + size + " studs.",
        panelStep: "Press " + key(K.newPart) + " to make the door panel and size it " + size + " studs. Press " + key(K.move) + " to put it in the doorway.",
        dir: i.direction, distance: offset, openS: i.openS, closeS: i.closeS, soundId: snd.id,
        goWord: "slide open", backWord: "slide shut"
      });
      const ctl = doorControl(i, { group: "Door group", section: "Build the door", thing: "door", Thing: "Door" });
      if (ctl) { m.parts.push(ctl.recv); m.steps.push(ctl.recvStep); }
      const moves = "slide " + fmt(offset) + " studs " + i.direction + " in " + fmt(i.openS) + " s";
      const steps = prepSteps().concat(m.steps, [
        groupStep("Build the door", ["the door panel", "wire 1", "wire 2"].concat(ctl ? ["the receiver"] : []))
      ], ctl ? ctl.steps : [], finishSteps(ctl ? ctl.test(moves)
        : "Press " + key(K.interact) + " on the door. It should " + moves + ". Press " + key(K.interact) + " again to close it.", "sliding-door"));
      const warnings = (ctl ? [] : [badge("official", "A door with plain wire 1 and wire 2 opens and closes when you press E on it.", "info", "wiki-interactable-door")]).concat([
        badge("official", "The door moves by the offset between wire 1 and wire 2. Here that's " + fmt(offset) + " studs, its full width, so the doorway opens fully.", "info", "wiki"),
        badge(null, "Building tip: leave " + fmt(offset) + " studs of clear space on the " + i.direction + " of the doorway for the door to slide into.", "info")
      ], ctl ? ctl.warnings : []);
      if (snd.warning) warnings.unshift(snd.warning);
      return {
        values: [
          { label: "Wire 2 offset", value: fmt(offset) + " studs " + i.direction, key: "offset" },
          { label: "Open (wire 2 R2)", value: fmt(i.openS) + " s" },
          { label: "Close (wire 1 R2)", value: fmt(i.closeS) + " s" }
        ].concat(ctl ? [ctl.value] : []),
        offset: offset,
        parts: m.parts.concat(ctl ? ctl.parts : []), steps: steps, warnings: warnings,
        diagram: { kind: "slide", view: "front", w: i.width, h: i.height, move: offsetVector(i.direction, offset), openS: i.openS, closeS: i.closeS, flow: ctl ? ctl.flow : null }
      };
    }
  });

  /* 2. Rising door ----------------------------------------------------- */
  RECIPES.push({
    id: "rising-door", title: "Rising door", icon: "rise", group: "Doors", confidence: "official",
    blurb: "Lifts straight up into the wall above.",
    fields: [
      num("width", "Door width", 6),
      num("height", "Door height", 6),
      num("thickness", "Thickness", 1),
      num("rise", "Rise", "", { optional: true, placeholder: "Same as height", help: "How far it goes up. Blank = the door's height." }),
      num("headroom", "Headroom", 13, { help: "Floor to ceiling. In Security HQ it's 13." }),
      secs("openS", "Open time", 1, "Wire 2's R2: seconds to rise."),
      secs("closeS", "Close time", 1, "Wire 1's R2: seconds to come back down."),
      sound("Optional. Plays when the door is activated.")
    ].concat(controlFields("Really blue")),
    build(i) {
      const rise = i.rise === "" ? i.height : i.rise;
      const top = i.height + rise;
      const snd = checkSound(i.sound);
      const size = fmt(i.width) + " x " + fmt(i.height) + " x " + fmt(i.thickness);
      const m = mover({
        group: "Door group", section: "Build the door", thing: "door",
        panelName: "Door panel", panelPlace: "In the doorway, resting on the floor. " + size + " studs.",
        panelStep: "Press " + key(K.newPart) + " to make the door panel and size it " + size + " studs. Press " + key(K.move) + " to stand it in the doorway on the floor.",
        dir: "up", distance: rise, openS: i.openS, closeS: i.closeS, soundId: snd.id,
        goWord: "rise", backWord: "come back down",
        w1How: "Press " + key(K.move) + " and put it beside the door, e.g. at its foot. R2 " + fmt(i.closeS) + " is the seconds to come back down.",
        w2How: "Press " + key(K.move) + " and place it exactly " + fmt(rise) + " studs straight above wire 1. R2 " + fmt(i.openS) + " is the seconds to rise."
      });
      const ctl = doorControl(i, { group: "Door group", section: "Build the door", thing: "door", Thing: "Door" });
      if (ctl) { m.parts.push(ctl.recv); m.steps.push(ctl.recvStep); }
      const moves = "rise " + fmt(rise) + " studs in " + fmt(i.openS) + " s";
      const steps = prepSteps().concat(m.steps, [
        groupStep("Build the door", ["the door panel", "wire 1", "wire 2"].concat(ctl ? ["the receiver"] : []))
      ], ctl ? ctl.steps : [], finishSteps(ctl ? ctl.test(moves) : "Press " + key(K.interact) + " on the door. It should " + moves + ".", "rising-door"));
      const warnings = [];
      if (snd.warning) warnings.push(snd.warning);
      if (!risingFits(i.height, rise, i.headroom)) {
        warnings.push(badge(null, "Too tall: the door's top ends at " + fmt(i.height) + " + " + fmt(rise) + " = " + fmt(top) + " studs, but the headroom is " + fmt(i.headroom) + ". It will poke " + fmt(top - i.headroom) + " studs through the ceiling. Lower the rise, use a shorter door, or use a sliding door.", "danger"));
      }
      if (rise < i.height) {
        warnings.push(badge(null, "The door only rises " + fmt(rise) + " of its " + fmt(i.height) + " studs, so the bottom " + fmt(i.height - rise) + " studs of the doorway stay blocked.", "warn"));
      }
      if (ctl) ctl.warnings.forEach((w) => warnings.push(w));
      else warnings.push(badge("official", "A door with plain wire 1 and wire 2 opens and closes when you press E on it.", "info", "wiki-interactable-door"));
      return {
        values: [
          { label: "Wire 2 offset", value: fmt(rise) + " studs up", key: "offset" },
          { label: "Door top when open", value: fmt(top) + " / " + fmt(i.headroom) + " studs", bad: top > i.headroom },
          { label: "Open / close", value: fmt(i.openS) + " s / " + fmt(i.closeS) + " s" }
        ].concat(ctl ? [ctl.value] : []),
        offset: rise,
        parts: m.parts.concat(ctl ? ctl.parts : []), steps: steps, warnings: warnings,
        diagram: { kind: "slide", view: "front", w: i.width, h: i.height, move: offsetVector("up", rise), openS: i.openS, closeS: i.closeS, ceiling: i.headroom, flow: ctl ? ctl.flow : null }
      };
    }
  });

  /* 3. Swinging door --------------------------------------------------- */
  RECIPES.push({
    id: "swinging-door", title: "Swinging door", icon: "swing", group: "Doors", confidence: "unverified",
    blurb: "Turns on a hinge by rotating the wire pair.",
    fields: doorSizeFields(4, 9, 1).concat([
      num("angle", "Swing angle", 90, { unit: "°", min: 1, max: 180, step: 1, integer: true }),
      sel("hinge", "Hinge side", slideDirs, "left"),
      secs("openS", "Open time", 1, "Wire 2's R2."),
      secs("closeS", "Close time", 1, "Wire 1's R2."),
      sound()
    ], controlFields("Really blue")),
    build(i) {
      const snd = checkSound(i.sound);
      const size = fmt(i.width) + " x " + fmt(i.height) + " x " + fmt(i.thickness);
      const g = "Door group";
      const sec = "Build the door";
      const parts = [
        plainPart(g, "Door panel", "Your choice", "In the doorway. " + size + " studs."),
        wirePart(g, "Wire 1 (start)", T.START, i.closeS, snd.id, GREY, "On the hinge line: the " + i.hinge + " edge of the door, at its middle height."),
        wirePart(g, "Wire 2 (end)", T.END, i.openS, "0", GREY, "Same spot as wire 1, rotated " + i.angle + "° around the vertical axis.")
      ];
      const ctl = doorControl(i, { group: g, section: sec, thing: "door", Thing: "Door" });
      if (ctl) parts.push(ctl.recv);
      const wrongWay = "If it swings the wrong way or into the wall, " + cmd("!uwc") + ", rotate wire 2 the other way (-" + i.angle + "°), then " + cmd("!wc") + ".";
      const steps = prepSteps().concat([
        step(sec, "Press " + key(K.newPart) + " to make the door panel, size it " + size + " studs, and press " + key(K.move) + " to put it in the doorway."),
        wireStep(sec, parts[1], "wire 1 (start)", "Press " + key(K.move) + " and put it on the " + i.hinge + " edge of the door. That edge is the hinge."),
        wireStep(sec, parts[2], "wire 2 (end)", "Put it on exactly the same spot as wire 1, then rotate it " + i.angle + "° around the vertical axis. The door turns by the angle between the two wires."),
        step(sec, "Why the same spot? The door pivots on the centre point between wire 1 and wire 2, so stacking them on the hinge makes that centre the hinge.")
      ], ctl ? [ctl.recvStep] : [], [
        groupStep(sec, ["the door panel", "wire 1", "wire 2"].concat(ctl ? ["the receiver"] : []))
      ], ctl ? ctl.steps : [], finishSteps(ctl ? ctl.test("swing open " + i.angle + "°") + " " + wrongWay
        : "Press " + key(K.interact) + " on the door. " + wrongWay, "swinging-door"));
      const warnings = [
        badge("unverified", "The official page's swinging-door tab is unfinished. This recipe follows the official rotation rule but hasn't been confirmed.", "warn", "wiki"),
        badge("official", "Rotating the wire pair rotates the object, pivoting on the centre of wires 1 and 2.", "info", "wiki")
      ].concat(ctl ? ctl.warnings.filter((w) => !/^Rotating the wire pair/.test(w.text)) : []);
      if (snd.warning) warnings.unshift(snd.warning);
      return {
        values: [
          { label: "Wire 2 rotation", value: i.angle + "° (same spot)", key: "offset" },
          { label: "Hinge", value: i.hinge + " edge" },
          { label: "Open / close", value: fmt(i.openS) + " s / " + fmt(i.closeS) + " s" }
        ].concat(ctl ? [ctl.value] : []),
        offset: 0,
        parts: parts.concat(ctl ? ctl.parts : []), steps: steps, warnings: warnings,
        diagram: { kind: "swing", w: i.width, angle: i.angle, hinge: i.hinge, openS: i.openS, closeS: i.closeS, flow: ctl ? ctl.flow : null }
      };
    }
  });

  /* 4/11. Button door and vault door ----------------------------------- */
  function buttonDoorFields(d, withKeypad) {
    return [
      sel("direction", "Door moves", [
        { v: "left", label: "Slides left" }, { v: "right", label: "Slides right" }, { v: "up", label: "Rises up" }
      ], d.direction),
      num("width", "Door width", d.width),
      num("height", "Door height", d.height),
      num("thickness", "Thickness", d.thickness),
      num("distance", "Move distance", "", { optional: true, placeholder: "Width (or height if rising)", help: "Blank = the full width (or height when rising)." }),
      secs("openS", "Open time", d.openS, "Door wire 2's R2."),
      secs("closeS", "Close time", d.closeS, "Door wire 1's R2."),
      choice("controlType", "Open it with a", withKeypad ? keypadControlTypes : controlTypes, "button"),
      colourField("colour", "Signal colour", d.colour, "The sender and receiver must be exactly this colour. Pick from your colour planner.")
    ].concat(controlTuning({}, false, withKeypad), [
      sound("Optional. Plays when the door is activated.")
    ]);
  }

  function buildButtonDoor(i, o) {
    const rising = i.direction === "up";
    const dist = i.distance === "" ? (rising ? i.height : i.width) : i.distance;
    const snd = checkSound(i.sound);
    const size = fmt(i.width) + " x " + fmt(i.height) + " x " + fmt(i.thickness);
    const door = mover({
      group: o.doorGroup, section: "Build the " + o.thingLower, thing: o.thingLower,
      panelName: o.thing + " panel", panelPlace: "In the doorway, where the closed " + o.thingLower + " sits. " + size + " studs.",
      panelStep: "Press " + key(K.newPart) + " to make the " + o.thingLower + " panel and size it " + size + " studs. Press " + key(K.move) + " to put it in the doorway.",
      dir: i.direction, distance: dist, openS: i.openS, closeS: i.closeS, soundId: snd.id,
      goWord: "open", backWord: "close"
    });
    const recv = wirePart(o.doorGroup, "Receiver", T.RECEIVER, null, "0", i.colour, "Anywhere in the " + o.thingLower + " group, e.g. on top of the " + o.thingLower + ".");
    door.parts.push(recv);
    door.steps.push(wireStep("Build the " + o.thingLower, recv, "the receiver", "Put it anywhere in the " + o.thingLower + " group, e.g. on top of the " + o.thingLower + "."));
    door.steps.push(groupStep("Build the " + o.thingLower, ["the " + o.thingLower + " panel", "wire 1", "wire 2", "the receiver"]));

    const lever = i.controlType === "lever";
    const keypad = i.controlType === "keypad";
    const ctlName = lever ? "Lever" : keypad ? "Keypad" : "Button";
    const spot = controlSpot(i, o.thingLower);
    const btn = controlGroup(i, { where: o.buttonWhere || (lever || keypad ? spot.where : null), place: o.buttonPlace || spot.place });
    const moves = (rising ? "rise " : "slide ") + fmt(dist) + " studs " + i.direction + " in " + fmt(i.openS) + " s.";
    const testText = keypad
      ? "Press " + key(K.interact) + " on " + keyName(i.secretKey) + " on the keypad. The " + o.thingLower + " should " + moves + " Pressing E on the other keys, or on the " + o.thingLower + " itself, does nothing."
      : "Press " + key(K.interact) + " on the " + ctlName.toLowerCase() + ". The " + o.thingLower + " should " + moves + " Pressing E on the " + o.thingLower + " itself does nothing now.";
    const steps = prepSteps().concat(door.steps, btn.steps, finishSteps(testText, o.save));
    const warnings = controlWarnings(i, "door");
    if (snd.warning) warnings.unshift(snd.warning);
    if (o.extraWarnings) o.extraWarnings.forEach((w) => warnings.push(w));
    return {
      values: [
        { label: o.thing + " wire 2 offset", value: fmt(dist) + " studs " + i.direction, key: "offset" },
        { label: "Signal colour", value: i.colour, colour: i.colour },
        { label: "Open / close", value: fmt(i.openS) + " s / " + fmt(i.closeS) + " s" }
      ].concat(keypad ? [{ label: "Secret key", value: i.secretKey + " (" + keyPos(i.secretKey).text + ")", key: "secret" }] : []),
      offset: dist,
      parts: door.parts.concat(btn.parts), steps: steps, warnings: warnings,
      diagram: {
        kind: "slide", view: "front", w: i.width, h: i.height, move: offsetVector(i.direction, dist), openS: i.openS, closeS: i.closeS,
        flow: { nodes: [{ id: "b", label: ctlName, sub: "sender", col: 0, row: 0 }, { id: "d", label: o.thing, sub: "receiver", col: 1, row: 0 }], edges: [{ from: "b", to: "d", colour: i.colour }] }
      }
    };
  }

  RECIPES.push({
    id: "button-door", title: "Button door", icon: "button", group: "Doors", confidence: "official",
    blurb: "A door that only opens from its own button or lever.",
    fields: buttonDoorFields({ direction: "left", width: 6, height: 9, thickness: 1, openS: 1, closeS: 1, colour: "Really blue" }),
    build(i) {
      return buildButtonDoor(i, { thing: "Door", thingLower: "door", doorGroup: "Door group", save: "button-door" });
    }
  });

  /* 5. Pressure-plate door --------------------------------------------- */
  RECIPES.push({
    id: "pressure-plate-door", title: "Pressure-plate door", icon: "plate", group: "Doors", confidence: "official",
    blurb: "Step on a plate (a touch gate) to open the door.",
    fields: doorSizeFields(6, 9, 1).concat([
      sel("direction", "Slide direction", slideDirs, "left"),
      sel("mode", "Touch gate mode (R2)", D.touchModes.map((m) => ({ v: String(m.v), label: m.v + " - " + m.label })), "1", "Official: 1 on enter, 2 on leave, 3 on both."),
      secs("openS", "Open time", 1, "Door wire 2's R2."),
      secs("closeS", "Close time", 1, "Door wire 1's R2."),
      colourField("colour", "Signal colour", "Teal"),
      sound("Optional. Plays when the door is activated.")
    ]),
    build(i) {
      const offset = slidingOffset(i.width);
      const snd = checkSound(i.sound);
      const mode = D.touchModes.find((m) => String(m.v) === i.mode);
      const size = fmt(i.width) + " x " + fmt(i.height) + " x " + fmt(i.thickness);
      const door = mover({
        group: "Door group", section: "Build the door", thing: "door",
        panelName: "Door panel", panelPlace: "In the doorway. " + size + " studs.",
        panelStep: "Press " + key(K.newPart) + " to make the door panel and size it " + size + " studs. Press " + key(K.move) + " to put it in the doorway.",
        dir: i.direction, distance: offset, openS: i.openS, closeS: i.closeS, soundId: snd.id,
        goWord: "slide open", backWord: "slide shut"
      });
      const recv = wirePart("Door group", "Receiver", T.RECEIVER, null, "0", i.colour, "Anywhere in the door group, e.g. on top of the door.");
      door.parts.push(recv);
      door.steps.push(wireStep("Build the door", recv, "the receiver", "Put it on top of the door."));
      door.steps.push(groupStep("Build the door", ["the door panel", "wire 1", "wire 2", "the receiver"]));

      const pg = "Plate group";
      const ps = "Build the pressure plate";
      const plate = [
        wirePart(pg, "Touch gate (the plate)", T.TOUCH, Number(i.mode), "0", "Any (not a channel)", "A thin plate on the floor in front of the door. Collision can be off."),
        wirePart(pg, "Plate wire 1 (start)", T.START, 0.2, "0", GREY, "Under or beside the plate."),
        wirePart(pg, "Plate wire 2 (end)", T.END, 0.2, "0", GREY, "0.2 studs below wire 1, so the plate sinks a little."),
        wirePart(pg, "Sender", T.SENDER, 1, "0", i.colour, "Anywhere in the plate group.")
      ];
      const plateSteps = [
        wireStep(ps, plate[0], "the plate (touch gate)", "Size it as a thin plate and press " + key(K.move) + " to lay it on the floor in front of the door. R2 " + i.mode + " means it fires " + mode.help + ". It works with collision off."),
        wireStep(ps, plate[1], "plate wire 1", "Put it beside the plate."),
        wireStep(ps, plate[2], "plate wire 2", "Place it 0.2 studs straight below wire 1."),
        wireStep(ps, plate[3], "the sender", "It sends " + i.colour + " to the door's receiver."),
        groupStep(ps, ["the plate", "both plate wires", "the sender"], "Touch gate groups still need a wire 1 and a wire 2.")
      ];
      const steps = prepSteps().concat(door.steps, plateSteps,
        finishSteps("Walk onto the plate. The door should slide " + fmt(offset) + " studs " + i.direction + ".", "pressure-door"));
      const warnings = [
        badge("official", "Touch gate groups still need a type 1 and a type 2, and the touch gate works with collision off.", "info", "wiki-type7"),
        badge("unverified", "Image ID values 0 to 5 on a touch gate act as a filter for what can trigger it, but what each one does is not explained. This recipe leaves it at 0.", "warn", "wiki-type7"),
        badge("official", "A door with a receiver opens and closes only from its trigger, so pressing E on the door does nothing.", "info", "wiki-signal-door")
      ];
      if (snd.warning) warnings.unshift(snd.warning);
      return {
        values: [
          { label: "Door wire 2 offset", value: fmt(offset) + " studs " + i.direction, key: "offset" },
          { label: "Touch gate R2", value: i.mode + " (" + mode.label.toLowerCase() + ")" },
          { label: "Signal colour", value: i.colour, colour: i.colour }
        ],
        offset: offset,
        parts: door.parts.concat(plate), steps: steps, warnings: warnings,
        diagram: {
          kind: "slide", view: "front", w: i.width, h: i.height, move: offsetVector(i.direction, offset), openS: i.openS, closeS: i.closeS,
          flow: { nodes: [{ id: "p", label: "Plate", sub: "touch gate + sender", col: 0, row: 0 }, { id: "d", label: "Door", sub: "receiver", col: 1, row: 0 }], edges: [{ from: "p", to: "d", colour: i.colour }] }
        }
      };
    }
  });

  /* 6. Shoot-to-open door or target ------------------------------------ */
  RECIPES.push({
    id: "shoot-door", title: "Shoot-to-open door or target", icon: "target", group: "Doors", confidence: "community",
    blurb: "A shoot gate moves its group when it's shot.",
    fields: [
      sel("kind", "What is it?", [{ v: "door", label: "A door that opens when shot" }, { v: "target", label: "A target that drops when shot" }], "door"),
      num("width", "Width", 6),
      num("height", "Height", 9),
      num("thickness", "Thickness", 1),
      sel("direction", "Moves", fourDirs, "left"),
      num("distance", "Move distance", "", { optional: true, placeholder: "Width (or height)", help: "Blank = the width (left/right) or height (up/down)." }),
      secs("openS", "Move time", 1, "Wire 2's R2."),
      secs("closeS", "Return time", 1, "Wire 1's R2."),
      { id: "sound", type: "sound", label: "Hit sound (Image ID)", def: "", help: "Optional. On the shoot gate this plays when it's shot." }
    ],
    build(i) {
      const isDoor = i.kind === "door";
      const thing = isDoor ? "door" : "target";
      const vertical = i.direction === "up" || i.direction === "down";
      const dist = i.distance === "" ? (vertical ? i.height : i.width) : i.distance;
      const snd = checkSound(i.sound);
      const size = fmt(i.width) + " x " + fmt(i.height) + " x " + fmt(i.thickness);
      const g = isDoor ? "Door group" : "Target group";
      const sec = "Build the " + thing;
      const m = mover({
        group: g, section: sec, thing: thing,
        panelName: isDoor ? "Door panel" : "Target", panelPlace: (isDoor ? "In the doorway. " : "Where players can shoot it. ") + size + " studs.",
        panelStep: "Press " + key(K.newPart) + " to make the " + thing + " and size it " + size + " studs. Press " + key(K.move) + " to put it " + (isDoor ? "in the doorway." : "where players can shoot it."),
        dir: i.direction, distance: dist, openS: i.openS, closeS: i.closeS, soundId: "0",
        goWord: isDoor ? "open" : "drop", backWord: isDoor ? "close" : "reset"
      });
      const gate = wirePart(g, "Shoot gate", T.SHOOT, null, snd.id, "Any (not a channel)", "Where players will aim, e.g. a target plate on the " + thing + ".", { confidence: "community" });
      m.parts.push(gate);
      m.steps.push(wireStep(sec, gate, "the shoot gate", "Put it where players will aim, e.g. on the front of the " + thing + "." + (snd.id !== "0" ? " Its Image ID plays when it's shot." : "")));
      m.steps.push(groupStep(sec, ["the " + thing, "wire 1", "wire 2", "the shoot gate"]));
      const steps = prepSteps().concat(m.steps,
        finishSteps("Shoot the shoot gate. The " + thing + " should move " + fmt(dist) + " studs " + i.direction + ".", "shoot-" + thing));
      const warnings = [
        badge("community", "The shoot gate (type 6) comes from community guides: it activates when shot, and its Image ID plays when shot.", "info", "community"),
        badge("unverified", "The guides don't say whether you must hit the shoot gate part itself or any part of the group. Aim at the shoot gate to be safe.", "warn")
      ];
      if (snd.warning) warnings.unshift(snd.warning);
      return {
        values: [
          { label: "Wire 2 offset", value: fmt(dist) + " studs " + i.direction, key: "offset" },
          { label: "Shoot gate", value: "R1 " + T.SHOOT },
          { label: "Move / return", value: fmt(i.openS) + " s / " + fmt(i.closeS) + " s" }
        ],
        offset: dist,
        parts: m.parts, steps: steps, warnings: warnings,
        diagram: { kind: "slide", view: "front", w: i.width, h: i.height, move: offsetVector(i.direction, dist), openS: i.openS, closeS: i.closeS, target: !isDoor }
      };
    }
  });

  /* 7. Two-stop lift --------------------------------------------------- */
  RECIPES.push({
    id: "two-stop-lift", title: "Two-stop lift", icon: "lift", group: "Lifts", confidence: "official",
    blurb: "A platform that rides between two floors.",
    fields: [
      num("levelHeight", "Level height", 14, { help: "Floor to floor. Security HQ uses 14 (1-stud slab + 13 headroom)." }),
      sel("from", "From level (wire 1)", LEVELS, "0"),
      sel("to", "To level (wire 2)", LEVELS, "2"),
      secs("seconds", "Travel time each way", 4, "R2 on both wires. Bigger = slower and smoother."),
      num("carSize", "Car floor size", 6, { help: "Square platform, this many studs each side." }),
      check("callButtons", "Add call buttons", false, "A receiver on the car and a sender on a button at each stop."),
      colourField("colour", "Call button colour", "New Yeller"),
      sound("Optional. Plays when the lift is activated.")
    ],
    build(i) {
      const travel = liftTravel(i.from, i.to, i.levelHeight);
      const up = Number(i.to) >= Number(i.from);
      const dirWord = up ? "up" : "down";
      const snd = checkSound(i.sound);
      const fromName = levelName(i.from);
      const toName = levelName(i.to);
      const g = "Lift car group";
      const sec = "Build the lift car";
      const car = mover({
        group: g, section: sec, thing: "car",
        panelName: "Car floor", panelPlace: "At the " + fromName + " stop. " + fmt(i.carSize) + " x 1 x " + fmt(i.carSize) + " studs.",
        panelStep: "Press " + key(K.newPart) + " to make the car floor, " + fmt(i.carSize) + " x 1 x " + fmt(i.carSize) + " studs, and press " + key(K.move) + " to put it at the " + fromName + " stop.",
        dir: up ? "up" : "down", distance: travel, openS: i.seconds, closeS: i.seconds, soundId: snd.id,
        goWord: "travel " + dirWord + " to " + toName, backWord: "come back to " + fromName,
        w1How: "Press " + key(K.move) + " and put it on the car floor, e.g. in a corner. R2 " + fmt(i.seconds) + " is the seconds to come back to " + fromName + ".",
        w2How: "Place it exactly " + fmt(travel) + " studs straight " + dirWord + " from wire 1. R2 " + fmt(i.seconds) + " is the seconds to reach " + toName + ".",
        w2Place: fmt(travel) + " studs straight " + dirWord + " from wire 1 (" + fromName + " to " + toName + ")."
      });
      let parts = car.parts;
      let steps = prepSteps().concat(car.steps);
      const names = ["the car floor", "wire 1", "wire 2"];
      let flow = null;
      if (i.callButtons) {
        const recv = wirePart(g, "Receiver", T.RECEIVER, null, "0", i.colour, "Anywhere on the car.");
        parts.push(recv);
        steps.push(wireStep(sec, recv, "the receiver", "Put it on the car."));
        names.push("the receiver");
      }
      steps.push(groupStep(sec, names));
      if (i.callButtons) {
        [fromName, toName].forEach((lvl) => {
          const b = buttonGroup({
            group: "Call button (" + lvl + ")", section: "Call button on " + lvl, colour: i.colour, seconds: 0.2, travel: 0.2,
            buttonName: "Call button", where: "on the wall beside the lift on " + lvl,
            place: "On the wall beside the lift, on " + lvl + "."
          });
          parts = parts.concat(b.parts);
          steps = steps.concat(b.steps);
        });
        flow = {
          nodes: [
            { id: "b1", label: "Call " + fromName, sub: "sender", col: 0, row: 0 },
            { id: "b2", label: "Call " + toName, sub: "sender", col: 0, row: 1 },
            { id: "car", label: "Lift car", sub: "receiver", col: 1, row: 0.5 }
          ],
          edges: [{ from: "b1", to: "car", colour: i.colour }, { from: "b2", to: "car", colour: i.colour }]
        };
      }
      steps = steps.concat(finishSteps(
        i.callButtons
          ? "Press " + key(K.interact) + " on a call button. The car should travel " + fmt(travel) + " studs in " + fmt(i.seconds) + " s."
          : "Stand on the car and press " + key(K.interact) + " on it. It should travel " + fmt(travel) + " studs " + dirWord + " in " + fmt(i.seconds) + " s.",
        "lift"));
      const warnings = [
        badge("official", "Movement uses exactly two positions, start and end, so this lift has two stops. More stops would need nested wiring (advanced, not confirmed).", "info", "wiki"),
        badge("official", "If the ride is shaky, a bigger R2 makes it slower. The wiki's elevator guide also suggests easing 11-3 and 12-3 (not confirmed).", "info", "wiki-type1")
      ];
      if (travel === 0) warnings.unshift(badge(null, "The two stops are the same level, so the lift wouldn't move. Pick two different levels.", "danger"));
      if (i.callButtons) {
        warnings.push(badge("official", "With a receiver, the car moves only from its buttons, not by pressing E on it.", "info", "wiki-signal-door"));
        warnings.push(badge("unverified", "The guides don't say what a call button does when the car is already at that stop. Test it.", "warn"));
      }
      if (snd.warning) warnings.unshift(snd.warning);
      return {
        values: [
          { label: "Travel (wire 2 offset)", value: fmt(travel) + " studs " + dirWord, key: "offset" },
          { label: "Levels apart", value: Math.abs(Number(i.to) - Number(i.from)) + " x " + fmt(i.levelHeight) + " studs" },
          { label: "Speed", value: i.seconds > 0 ? fmt(Math.round((travel / i.seconds) * 10) / 10) + " studs/s" : "-" }
        ],
        travel: travel,
        offset: travel,
        parts: parts, steps: steps, warnings: warnings,
        diagram: { kind: "lift", levels: LEVELS, from: Number(i.from), to: Number(i.to), levelHeight: i.levelHeight, seconds: i.seconds, flow: flow }
      };
    }
  });

  /* 8. Lift with doors (advanced summary of the official guide) --------- */
  RECIPES.push({
    id: "lift-with-doors", title: "Lift with doors", icon: "liftdoors", group: "Lifts", confidence: "official", advanced: true,
    blurb: "Advanced: the official 4/10 guide, with your values filled in.",
    link: { label: "Read the full guide on the Town Wiki", url: D.sources["wiki-elevator"].url },
    fields: [
      num("levelHeight", "Level height", 14),
      sel("from", "From level", LEVELS, "0"),
      sel("to", "To level", LEVELS, "1"),
      secs("seconds", "Lift travel time", 4),
      num("doorDistance", "Door slide distance", 6),
      sel("doorDir", "Door slide direction", slideDirs, "left"),
      secs("doorS", "Door open / close time", 1),
      colourField("colourDoor", "Door colour (car sender + door receivers)", "Gold"),
      colourField("colourCar", "Car colour (car receiver)", "Cyan"),
      colourField("colourNew", "New colour (processor)", "Magenta"),
      sel("forceR2", "Force gate R2", [{ v: "1", label: "1 - negative when activated" }, { v: "2", label: "2 - positive when activated" }], "1", "The guide says R2 1 or 2."),
      check("easing", "Add easing 11-3 and 12-3", false, "Optional in the guide. The meaning of these values is not confirmed.")
    ],
    build(i) {
      const travel = liftTravel(i.from, i.to, i.levelHeight);
      const up = Number(i.to) >= Number(i.from);
      const A = i.colourDoor, B = i.colourCar, C = i.colourNew;
      const E = D.easing;
      const parts = [];
      const easeRows = (grp) => (i.easing ? [
        wirePart(grp, "Easing style", E.styleR1, E.suggestedStyle, "0", "Any (not a channel)", "Anywhere in this group.", { confidence: "unverified" }),
        wirePart(grp, "Easing direction", E.dirR1, E.suggestedDir, "0", "Any (not a channel)", "Anywhere in this group.", { confidence: "unverified" })
      ] : []);
      const doorRows = (n) => {
        const grp = "Door " + n;
        const rows = [
          plainPart(grp, "Door " + n + " panel", "Your choice", "Where lift door " + n + " sits closed."),
          wirePart(grp, "Wire 1 (start)", T.START, i.doorS, "0", GREY, "Your reference point for door " + n + "."),
          wirePart(grp, "Wire 2 (end)", T.END, i.doorS, "0", GREY, fmt(i.doorDistance) + " studs " + i.doorDir + " of wire 1."),
          wirePart(grp, "Receiver", T.RECEIVER, null, "0", A, "Anywhere in door " + n + "'s group.")
        ];
        if (n === 1) {
          rows.push(wirePart(grp, "Force gate", T.FORCE, Number(i.forceR2), "0", "Any (not a channel)", "In door 1's group, paired with its sender. Only one force gate per group."));
          rows.push(wirePart(grp, "Sender", T.SENDER, 1, "0", C, "In door 1's group."));
        }
        return rows.concat(easeRows(grp));
      };
      parts.push.apply(parts, doorRows(1));
      parts.push.apply(parts, doorRows(2));
      parts.push(
        plainPart("Lift car", "Car floor", "Your choice", "At the " + levelName(i.from) + " stop."),
        wirePart("Lift car", "Wire 1 (start)", T.START, i.seconds, "0", GREY, "On the car floor."),
        wirePart("Lift car", "Wire 2 (end)", T.END, i.seconds, "0", GREY, fmt(travel) + " studs straight " + (up ? "up" : "down") + " from wire 1."),
        wirePart("Lift car", "Receiver", T.RECEIVER, null, "0", B, "On the car."),
        wirePart("Lift car", "Sender", T.SENDER, 1, "0", A, "On the car.")
      );
      parts.push.apply(parts, easeRows("Lift car"));
      parts.push(
        plainPart("Button", "Button", "Your choice", "Where players call the lift."),
        wirePart("Button", "Button wire 1 (start)", T.START, 0.2, "0", GREY, "Next to the button. Part Transparency 1.", { partTransparency: W.buttonWirePartTransparency }),
        wirePart("Button", "Button wire 2 (end)", T.END, 0.2, "0", GREY, "0.2 studs from wire 1, into the wall. Part Transparency 1.", { partTransparency: W.buttonWirePartTransparency }),
        wirePart("Button", "Sender", T.SENDER, 1, "0", A, "In the button group.")
      );
      parts.push(
        wirePart("Signal processor", "Receiver", T.RECEIVER, null, "0", C, "In the processor group."),
        wirePart("Signal processor", "Camera block", T.CAMERA, null, "0", "Not stated in the guide", "In the processor group. The guide calls it a camera block: check its exact setup on the wiki page.", { confidence: "unverified" }),
        wirePart("Signal processor", "Sender", T.SENDER, 1, "0", B, "In the processor group.")
      );

      const g = D.elevatorGuide.steps;
      const sec = "Official guide steps";
      const steps = prepSteps().concat([
        step(sec, g[0] + " Each door slides " + fmt(i.doorDistance) + " studs " + i.doorDir + "."),
        step(sec, g[1] + " Here: door receivers and the car's sender are " + A + "; the car's receiver is " + B + ". The car's wire 2 goes " + fmt(travel) + " studs " + (up ? "up" : "down") + "."),
        step(sec, g[2] + " Here the button's sender is " + A + ", and its wire 1 and wire 2 have part Transparency 1."),
        step(sec, g[3] + " Here: a force gate with R1 " + T.FORCE + ", R2 " + i.forceR2 + ", and a sender in " + C + "."),
        step(sec, g[4] + " Here: receiver " + C + ", the camera block, and a sender in " + B + "."),
        step(sec, "Group the button, each door and the processor separately with " + key(K.group) + " (the car is grouped with its wires too), then select them all and group everything together with " + key(K.group) + ". See nested wiring."),
        step(sec, i.easing ? "Easing is on: add R1 " + E.styleR1 + " R2 " + E.suggestedStyle + " and R1 " + E.dirR1 + " R2 " + E.suggestedDir + " to every moving group (both doors and the car)." : g[6])
      ], finishSteps("Press " + key(K.interact) + " on the button and watch the doors and the car. Compare with the wiki guide if anything is off.", "lift-doors"));

      const warnings = [
        badge("official", "This is an advanced summary of the official guide (difficulty " + D.elevatorGuide.difficulty + "). Read the full guide before you start.", "info", "wiki-elevator"),
        badge("unverified", "The camera block's R1 (9) is this site's reading of \"camera block\". Check the guide for its exact settings.", "warn", "wiki-elevator")
      ];
      if (new Set([A, B, C]).size < 3) warnings.unshift(badge(null, "The door, car and new colours must all be different. Pick three different colours.", "danger"));
      if (travel === 0) warnings.unshift(badge(null, "The two stops are the same level, so the car wouldn't move.", "danger"));
      if (i.easing) warnings.push(badge("unverified", "Easing 11-3 and 12-3 is suggested by the guide, but what other values mean is not documented.", "warn", "wiki-elevator"));
      return {
        values: [
          { label: "Car travel", value: fmt(travel) + " studs " + (up ? "up" : "down"), key: "offset" },
          { label: "Door colour", value: A, colour: A },
          { label: "Car colour", value: B, colour: B },
          { label: "New colour", value: C, colour: C }
        ],
        travel: travel, offset: travel,
        parts: parts, steps: steps, warnings: warnings,
        diagram: {
          kind: "flowOnly",
          flow: {
            nodes: [
              { id: "btn", label: "Button", sub: "sender", col: 0, row: 0 },
              { id: "doors", label: "Doors", sub: "receivers", col: 1, row: 0 },
              { id: "proc", label: "Processor", sub: "receiver + sender", col: 2, row: 0 },
              { id: "car", label: "Lift car", sub: "receiver + sender", col: 1.5, row: 1 }
            ],
            edges: [
              { from: "btn", to: "doors", colour: A },
              { from: "doors", to: "proc", colour: C, label: "door 1 (force gate)" },
              { from: "proc", to: "car", colour: B },
              { from: "car", to: "doors", colour: A }
            ]
          }
        }
      };
    }
  });

  /* 9. Lockdown shutters ----------------------------------------------- */
  const shutterField = {
    id: "shutters", type: "list", label: "Shutters", min: 1, max: 8, addLabel: "Add a shutter",
    itemFields: [
      { id: "name", type: "text", label: "Name", def: "Shutter" },
      num("distance", "Distance", 4),
      sel("direction", "Direction", fourDirs, "down")
    ],
    newItem: (n) => ({ name: "S" + (n + 1), distance: 4, direction: "down" }),
    def: [
      { name: "S1", distance: 8, direction: "left" },
      { name: "S2", distance: 4, direction: "down" },
      { name: "S3", distance: 4, direction: "down" }
    ]
  };
  RECIPES.push({
    id: "lockdown-shutters", title: "Lockdown shutters", icon: "shutters", group: "Security", confidence: "official",
    blurb: "One button moves every shutter at once.",
    fields: [
      shutterField,
      colourField("colour", "Lockdown colour", "Really red"),
      secs("openS", "Shutter move time", 1, "Wire 2's R2 on every shutter."),
      secs("closeS", "Shutter return time", 1, "Wire 1's R2 on every shutter."),
      check("extraButton", "Add a second button (e.g. at the guard desk)", false)
    ],
    build(i) {
      let parts = [];
      let steps = prepSteps();
      const nodes = [{ id: "btn", label: "Button", sub: "sender", col: 0, row: (i.shutters.length - 1) / 2 }];
      const edges = [];
      i.shutters.forEach((s, n) => {
        const grp = "Shutter " + s.name;
        const sec = "Build shutter " + s.name;
        const m = mover({
          group: grp, section: sec, thing: "shutter",
          panelName: s.name + " panel", panelPlace: "Where shutter " + s.name + " sits before lockdown.",
          panelStep: "Press " + key(K.newPart) + " to make shutter " + s.name + " and press " + key(K.move) + " to put it where it waits before lockdown.",
          dir: s.direction, distance: s.distance, openS: i.openS, closeS: i.closeS, soundId: "0",
          goWord: "move into place", backWord: "move back"
        });
        const recv = wirePart(grp, "Receiver", T.RECEIVER, null, "0", i.colour, "Anywhere in shutter " + s.name + "'s group.");
        m.parts.push(recv);
        m.steps.push(wireStep(sec, recv, "the receiver", "Put it on the shutter."));
        m.steps.push(groupStep(sec, ["shutter " + s.name, "wire 1", "wire 2", "the receiver"]));
        parts = parts.concat(m.parts);
        steps = steps.concat(m.steps);
        nodes.push({ id: "s" + n, label: s.name, sub: fmt(s.distance) + " " + s.direction, col: 1, row: n });
        edges.push({ from: "btn", to: "s" + n, colour: i.colour });
      });
      const b1 = buttonGroup({ group: "Lockdown button", section: "Build the lockdown button", colour: i.colour, seconds: 0.2, travel: 0.2, buttonName: "Lockdown button", where: "in the control room", place: "In the control room." });
      parts = parts.concat(b1.parts);
      steps = steps.concat(b1.steps);
      if (i.extraButton) {
        const b2 = buttonGroup({ group: "Second button", section: "Build the second button", colour: i.colour, seconds: 0.2, travel: 0.2, buttonName: "Second button", where: "at the guard desk", place: "At the guard desk." });
        parts = parts.concat(b2.parts);
        steps = steps.concat(b2.steps);
        nodes.push({ id: "btn2", label: "Button 2", sub: "sender", col: 0, row: (i.shutters.length - 1) / 2 + 1 });
        i.shutters.forEach((s, n) => edges.push({ from: "btn2", to: "s" + n, colour: i.colour, faint: true }));
        nodes[0].row = Math.max(0, nodes[0].row - 0.5);
      }
      steps = steps.concat(finishSteps("Press " + key(K.interact) + " on the lockdown button. Every shutter should move at once.", "lockdown"));
      const warnings = [
        badge("official", "A sender triggers every receiver of the same colour on your plot, with no distance limit, so one button reaches every shutter.", "info", "wiki-type3"),
        badge("official", "Each shutter needs its own group with its own wire 1 and wire 2, because each one moves a different way.", "info", "wiki"),
        badge("official", "Every receiver and every lockdown sender must be exactly " + i.colour + ". " + D.colourReminder, "info", "wiki-type3")
      ];
      return {
        values: [
          { label: "Shutters", value: String(i.shutters.length) },
          { label: "Lockdown colour", value: i.colour, colour: i.colour },
          { label: "Buttons", value: i.extraButton ? "2" : "1" }
        ],
        offset: null,
        parts: parts, steps: steps, warnings: warnings,
        diagram: {
          kind: "multi",
          items: i.shutters.map((s) => ({ label: s.name, move: offsetVector(s.direction, s.distance) })),
          openS: i.openS, closeS: i.closeS,
          flow: { nodes: nodes, edges: edges }
        }
      };
    }
  });

  /* 10. Camera and monitor pairs --------------------------------------- */
  RECIPES.push({
    id: "camera-monitor", title: "Camera and monitor pairs", icon: "camera", group: "Security", confidence: "official",
    needsStartEnd: false,
    blurb: "Press E on a screen to see what its camera sees.",
    fields: [{
      id: "pairs", type: "list", label: "Camera pairs", min: 1, max: 12, addLabel: "Add a camera",
      itemFields: [
        { id: "name", type: "text", label: "Name", def: "CAM" },
        colourField("colour", "Colour", "Lime green")
      ],
      newItem: (n) => ({ name: "CAM-" + (n + 1), colour: paletteNames()[(n + 3) % paletteNames().length] }),
      def: [{ name: "CAM-1", colour: "Lime green" }, { name: "CAM-2", colour: "Toothpaste" }]
    }],
    build(i) {
      let parts = [];
      let steps = prepSteps();
      const nodes = [];
      const edges = [];
      i.pairs.forEach((p, n) => {
        const sec = p.name;
        const cam = wirePart(p.name + " camera", "Camera", T.CAMERA, null, "0", p.colour, "Where you want the view from.");
        const mon = wirePart(p.name + " screen", "Monitor", T.MONITOR, null, "0", p.colour, "The screen, e.g. in the control room.");
        const frame = plainPart(p.name + " screen", "Screen frame", "Your choice", "Touching the monitor. Grouped with it.");
        parts.push(cam, mon, frame);
        steps.push(
          wireStep(sec, cam, "the " + p.name + " camera", "Press " + key(K.move) + " to put it where you want the view from."),
          wireStep(sec, mon, "the " + p.name + " monitor", "Put it where you want the screen."),
          step(sec, "Press " + key(K.newPart) + " to make a frame part touching the monitor."),
          groupStep(sec, ["the monitor", "its frame"], "A monitor must be in a group of at least two parts.")
        );
        nodes.push({ id: "c" + n, label: p.name, sub: "camera", col: 0, row: n });
        nodes.push({ id: "m" + n, label: "Screen", sub: "monitor", col: 1, row: n });
        edges.push({ from: "c" + n, to: "m" + n, colour: p.colour });
      });
      steps = steps.concat(finishSteps("Press " + key(K.interact) + " on each monitor. You should see the view from the camera of the same colour.", "cameras"));
      const cl = colourClashes(i.pairs.map((p) => ({ name: p.name, colour: p.colour })));
      const warnings = [
        badge("official", "Camera and monitor groups don't need a wire 1 and a wire 2.", "info", "wiki"),
        badge("unverified", "Which way a camera faces is not confirmed. If the view is wrong, turn the camera part and rewire.", "warn"),
        badge("official", "Each monitor shows the camera of the same colour. " + D.colourReminder, "info", "wiki")
      ];
      cl.clashes.forEach((c) => warnings.unshift(badge(null, listJoin(c.systems) + " share " + c.colour + ". Each pair needs its own colour, or the screens will show the wrong camera.", "danger")));
      return {
        values: [
          { label: "Pairs", value: String(i.pairs.length) },
          { label: "Colours", value: i.pairs.map((p) => p.colour).join(", ") }
        ],
        offset: null,
        parts: parts, steps: steps, warnings: warnings,
        diagram: { kind: "flowOnly", flow: { nodes: nodes, edges: edges } }
      };
    }
  });

  /* 11. Vault door ----------------------------------------------------- */
  RECIPES.push({
    id: "vault-door", title: "Vault door", icon: "vault", group: "Security", confidence: "official",
    blurb: "A slow, heavy door that opens from a button, lever or keypad.",
    fields: buttonDoorFields({ direction: "left", width: 6, height: 9, thickness: 1, openS: 2, closeS: 2, colour: "Royal purple" }, true),
    build(i) {
      return buildButtonDoor(i, {
        thing: "Vault door", thingLower: "vault door", doorGroup: "Vault door group", save: "vault",
        buttonWhere: "in the control room", buttonPlace: "In the control room (or wherever you want it).",
        extraWarnings: [badge(null, "For a heavier feel, raise the open and close times. In Security HQ, D10 uses 2 seconds each way.", "info")]
      });
    }
  });

  /* 12. Secret hatch --------------------------------------------------- */
  RECIPES.push({
    id: "secret-hatch", title: "Secret hatch", icon: "hatch", group: "Security", confidence: "official",
    blurb: "A sliding door laid flat in the floor.",
    fields: [
      num("width", "Hatch width (left to right)", 4),
      num("length", "Hatch length (front to back)", 4),
      num("thickness", "Thickness", 1),
      sel("direction", "Slide direction", [
        { v: "forward", label: "Forward (away from you)" }, { v: "back", label: "Back (towards you)" },
        { v: "left", label: "Left" }, { v: "right", label: "Right" }
      ], "forward"),
      num("distance", "Slide distance", "", { optional: true, placeholder: "Length (or width)", help: "Blank = the hatch's full size in that direction." }),
      secs("openS", "Open time", 1),
      secs("closeS", "Close time", 1),
      sound()
    ].concat(controlFields("Really blue")),
    build(i) {
      const sideways = i.direction === "left" || i.direction === "right";
      const dist = i.distance === "" ? (sideways ? i.width : i.length) : i.distance;
      const snd = checkSound(i.sound);
      const size = fmt(i.width) + " x " + fmt(i.thickness) + " x " + fmt(i.length);
      const d = DIRS[i.direction];
      const m = mover({
        group: "Hatch group", section: "Build the hatch", thing: "hatch",
        panelName: "Hatch panel", panelPlace: "Lying flat in the floor opening. " + size + " studs.",
        panelStep: "Press " + key(K.newPart) + " to make the hatch, size it " + size + " studs (flat), and press " + key(K.move) + " to lay it in the floor opening.",
        dir: i.direction, distance: dist, openS: i.openS, closeS: i.closeS, soundId: snd.id,
        goWord: "slide open", backWord: "slide shut",
        w1How: "Press " + key(K.move) + " and put it beside the hatch, e.g. just under the floor. R2 " + fmt(i.closeS) + " is the seconds to slide shut.",
        w2How: "Place it exactly " + fmt(dist) + " studs " + d.label + " from wire 1, at the same height and rotation. R2 " + fmt(i.openS) + " is the seconds to slide open."
      });
      const ctl = doorControl(i, { group: "Hatch group", section: "Build the hatch", thing: "hatch", Thing: "Hatch" });
      if (ctl) { m.parts.push(ctl.recv); m.steps.push(ctl.recvStep); }
      const moves = "slide " + fmt(dist) + " studs " + i.direction;
      const steps = prepSteps().concat(m.steps, [groupStep("Build the hatch", ["the hatch", "wire 1", "wire 2"].concat(ctl ? ["the receiver"] : []))],
        ctl ? ctl.steps : [], finishSteps(ctl ? ctl.test(moves) : "Press " + key(K.interact) + " on the hatch. It should " + moves + ".", "hatch"));
      const warnings = [
        badge("official", "It's the sliding door rule laid flat: the hatch moves by the offset between wire 1 and wire 2.", "info", "wiki"),
        badge(null, "Building tip: if the hatch slides into the floor beside it, the two parts overlap. Sink the hatch slightly, or leave a gap under the floor for it to slide into.", "info")
      ].concat(ctl ? ctl.warnings : []);
      if (snd.warning) warnings.unshift(snd.warning);
      return {
        values: [
          { label: "Wire 2 offset", value: fmt(dist) + " studs " + i.direction, key: "offset" },
          { label: "Hatch", value: size },
          { label: "Open / close", value: fmt(i.openS) + " s / " + fmt(i.closeS) + " s" }
        ].concat(ctl ? [ctl.value] : []),
        offset: dist,
        parts: m.parts.concat(ctl ? ctl.parts : []), steps: steps, warnings: warnings,
        diagram: {
          kind: "slide", view: "top", w: i.width, h: i.length,
          move: { x: d.x * dist, y: d.z * dist, z: 0 },
          openS: i.openS, closeS: i.closeS, flow: ctl ? ctl.flow : null
        }
      };
    }
  });

  /* ------------------------------------------------------------------ */
  /* Recipe API                                                          */
  /* ------------------------------------------------------------------ */

  function getRecipe(id) {
    const r = RECIPES.find((x) => x.id === id);
    if (!r) throw new Error("Unknown recipe: " + id);
    return r;
  }

  function defaultInputs(id) {
    return normaliseInputs(id, {});
  }

  /**
   * Builds a full recipe: values, parts table, numbered steps, warnings and a diagram spec.
   */
  function buildRecipe(id, rawInputs) {
    const def = getRecipe(id);
    const inputs = normaliseInputs(id, rawInputs);
    const out = def.build(inputs);
    out.id = def.id;
    out.title = def.title;
    out.icon = def.icon;
    out.blurb = def.blurb;
    out.confidence = def.confidence;
    out.advanced = !!def.advanced;
    out.link = def.link || null;
    out.needsStartEnd = def.needsStartEnd !== false;
    out.inputs = inputs;
    if (inputs.controlType === "lever" && inputs.control !== false && out.diagram) {
      out.diagram.lever = { style: inputs.leverStyle, angle: inputs.leverAngle, dims: CONSOLE };
    }
    if (inputs.controlType === "keypad" && out.diagram) {
      out.diagram.keypad = { key: inputs.secretKey, push: inputs.keyPush, rows: KEYPAD.rows, dims: KEYPAD };
    }
    const seen = {};
    out.steps.forEach((s, n) => {
      s.n = n + 1;
      const h = hashText(s.section + "|" + s.text);
      seen[h] = (seen[h] || 0) + 1;
      s.key = seen[h] > 1 ? h + "-" + seen[h] : h;
    });
    return out;
  }

  /** Plain-text version of a recipe for "Copy as text". */
  function recipeToText(r) {
    const L = [];
    const conf = D.confidence[r.confidence] ? D.confidence[r.confidence].label : r.confidence;
    L.push("TOWN WIRING HELPER - " + r.title.toUpperCase());
    L.push("Confidence: " + conf);
    L.push("");
    L.push("KEY VALUES");
    r.values.forEach((v) => L.push("- " + v.label + ": " + v.value));
    L.push("");
    L.push("PARTS (every row with an R1 is a wire: a Texture, not a Decal, at Transparency " + TR + ")");
    let lastGroup = null;
    r.parts.forEach((p) => {
      if (p.group !== lastGroup) {
        L.push("[" + p.group + "]");
        lastGroup = p.group;
      }
      if (p.r1 == null) {
        L.push("- " + p.name + ": plain part, no texture | Colour " + p.colour + " | Place: " + p.place);
      } else {
        let line = "- " + p.name + ": R1 " + p.r1 + " | R2 " + p.r2 + " | Image ID " + p.imageId + " | Colour " + p.colour;
        if (p.partTransparency != null) line += " | Part Transparency " + p.partTransparency;
        line += " | Place: " + p.place;
        if (p.confidence === "unverified") line += " (" + D.confidence.unverified.label + ")";
        L.push(line);
      }
    });
    L.push("");
    L.push("STEPS");
    let lastSec = null;
    r.steps.forEach((s) => {
      if (s.section !== lastSec) {
        L.push("[" + s.section + "]");
        lastSec = s.section;
      }
      L.push("[ ] " + s.n + ". " + plainText(s.text));
    });
    if (r.warnings.length) {
      L.push("");
      L.push("NOTES AND WARNINGS");
      r.warnings.forEach((w) => {
        const tag = w.confidence ? " (" + D.confidence[w.confidence].label + ")" : "";
        L.push("! " + plainText(w.text) + tag);
      });
    }
    if (r.link) {
      L.push("");
      L.push(r.link.label + ": " + r.link.url);
    }
    L.push("");
    L.push("Facts checked " + D.checked + ". Sources: " + D.sources.wiki.url);
    return L.join("\n");
  }

  /* ------------------------------------------------------------------ */
  /* My base project                                                     */
  /* ------------------------------------------------------------------ */

  function uid(prefix) {
    return (prefix || "id") + "-" + Math.random().toString(36).slice(2, 9);
  }

  function projectFromSample() {
    const s = D.sampleProject;
    return {
      name: s.name,
      summary: s.summary,
      specs: s.specs.map((x) => ({ k: x.k, v: x.v })),
      features: s.features.map((f) => ({
        id: f.id, name: f.name, desc: f.desc, recipe: f.recipe,
        inputs: JSON.parse(JSON.stringify(f.inputs)), status: f.status
      })),
      channels: s.channels.map((c) => ({ system: c.system, colour: c.colour })),
      stages: s.stages.map((st, si) => ({
        id: "stage-" + (si + 1),
        save: st.save,
        title: st.title,
        steps: st.steps.map((t, ti) => ({ id: "st-" + (si + 1) + "-" + (ti + 1), text: t, done: false }))
      })),
      questions: s.openQuestions.map((q, qi) => ({ id: "q-" + (qi + 1), text: q, done: false, answer: "" })),
      notes: ""
    };
  }

  function projectProgress(p) {
    let total = 0;
    let done = 0;
    (p.stages || []).forEach((st) => st.steps.forEach((x) => { total++; if (x.done) done++; }));
    return { total: total, done: done, pct: total ? Math.round((done / total) * 100) : 0 };
  }

  const FEATURE_STATUSES = ["planned", "built", "wired", "tested"];

  /** Checks an imported JSON object. Returns {ok, data, error}. */
  function validateImport(obj) {
    if (!obj || typeof obj !== "object") return { ok: false, error: "That file isn't a Town Wiring Helper export." };
    if (obj.app !== "town-wiring-helper") return { ok: false, error: "That file wasn't made by Town Wiring Helper." };
    const p = obj.project;
    if (p) {
      if (typeof p.name !== "string") return { ok: false, error: "The project has no name." };
      if (!Array.isArray(p.stages) || !p.stages.every((s) => s && Array.isArray(s.steps))) {
        return { ok: false, error: "The project's build stages are damaged." };
      }
      p.features = Array.isArray(p.features) ? p.features.filter((f) => f && typeof f.name === "string") : [];
      p.features.forEach((f) => {
        if (!FEATURE_STATUSES.includes(f.status)) f.status = "planned";
        if (f.recipe && !RECIPES.some((r) => r.id === f.recipe)) f.recipe = null;
      });
      p.channels = Array.isArray(p.channels) ? p.channels.filter((c) => c && typeof c.system === "string") : [];
      p.questions = Array.isArray(p.questions) ? p.questions.filter((q) => q && typeof q.text === "string") : [];
      p.specs = Array.isArray(p.specs) ? p.specs.filter((x) => x && typeof x.k === "string") : [];
      p.stages.forEach((s) => {
        s.id = s.id || uid("stage");
        s.steps = s.steps.filter((x) => x && typeof x.text === "string");
        s.steps.forEach((x) => { x.id = x.id || uid("st"); x.done = !!x.done; });
      });
    }
    if (obj.planner && !Array.isArray(obj.planner.systems)) obj.planner = null;
    return { ok: true, data: obj };
  }

  /* ------------------------------------------------------------------ */
  root.TWH = {
    fmt: fmt,
    plainText: plainText,
    hashText: hashText,
    slug: slug,
    DIRS: DIRS,
    LEVELS: LEVELS,
    levelName: levelName,
    offsetVector: offsetVector,
    slidingOffset: slidingOffset,
    liftTravel: liftTravel,
    risingFits: risingFits,
    checkSound: checkSound,
    paletteNames: paletteNames,
    colourInfo: colourInfo,
    planColours: planColours,
    colourClashes: colourClashes,
    recipes: RECIPES,
    getRecipe: getRecipe,
    normaliseInputs: normaliseInputs,
    defaultInputs: defaultInputs,
    buildRecipe: buildRecipe,
    recipeToText: recipeToText,
    uid: uid,
    projectFromSample: projectFromSample,
    projectProgress: projectProgress,
    FEATURE_STATUSES: FEATURE_STATUSES,
    validateImport: validateImport
  };
})(typeof window !== "undefined" ? window : globalThis);
