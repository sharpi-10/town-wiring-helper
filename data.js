/*
 * Town Wiring Helper - data.js
 *
 * EVERY game fact used by the site lives in this file. When Town changes,
 * edit this file only (see README.md, "Updating data.js").
 *
 * Each fact carries:
 *   confidence: "official"   - from the official Town Wiki (hapless.studio/wiki)
 *               "community"  - from community guides
 *               "unverified" - not confirmed; the site shows "Not confirmed - test in game"
 *   source:     a key from TWH_DATA.sources
 *
 * Do not add facts that are not backed by a source. Never fill gaps with guesses.
 */
(function (root) {
  "use strict";

  var DATA = {
    checked: "December 2026",

    /* ------------------------------------------------------------------ */
    /* Sources                                                             */
    /* ------------------------------------------------------------------ */
    sources: {
      "wiki": { label: "Official Town Wiki", url: "https://hapless.studio/wiki", kind: "official" },
      "wiki-interactable-door": { label: "Town Wiki: Interactable door", url: "https://hapless.studio/wiki/interactable-door", kind: "official" },
      "wiki-signal-door": { label: "Town Wiki: Signal-activated door", url: "https://hapless.studio/wiki/signal-activated-door", kind: "official" },
      "wiki-elevator": { label: "Town Wiki: Elevator with doors", url: "https://hapless.studio/wiki/elevator-with-doors", kind: "official" },
      "wiki-nested": { label: "Town Wiki: Nested wiring", url: "https://hapless.studio/wiki/nested-wiring", kind: "official" },
      "wiki-type1": { label: "Town Wiki: Wire type 1, start position", url: "https://hapless.studio/wiki/wire-type-1-start-position", kind: "official" },
      "wiki-type3": { label: "Town Wiki: Wire type 3, sender", url: "https://hapless.studio/wiki/wire-type-3-sender", kind: "official" },
      "wiki-type5": { label: "Town Wiki: Wire type 5, force gate", url: "https://hapless.studio/wiki/wire-type-5-force-gate", kind: "official" },
      "wiki-type7": { label: "Town Wiki: Wire type 7, touch gate", url: "https://hapless.studio/wiki/wire-type-7-touch-gate", kind: "official" },
      "wiki-commands": { label: "Town Wiki: Commands", url: "https://hapless.studio/wiki/commands", kind: "official" },
      "snqwq": { label: "Unofficial wiring guide (snqwq)", url: "https://gist.github.com/snqwq/5c9938d2c629511e66b69951e9aafe27", kind: "community" },
      "paryx": { label: "Town docs wiring guide (Paryx-games)", url: "https://github.com/Paryx-games/town-docs", kind: "community" },
      "paryx-building": { label: "Town docs building guide (Paryx-games): part shapes and tools", url: "https://github.com/Paryx-games/town-docs/blob/main/building-and-plots/building-guide.md", kind: "community" },
      "video": { label: "Video: The Basics Of Wiring", url: "https://www.youtube.com/watch?v=A9GtZphoMh8", kind: "community" },
      "community": { label: "Community guides", url: null, kind: "community" },
      "brickcolor": {
        label: "Roblox creator-docs: BrickColor codes (swatch previews only)",
        url: "https://raw.githubusercontent.com/Roblox/creator-docs/main/content/en-us/reference/engine/datatypes/BrickColor.yaml",
        kind: "roblox"
      }
    },

    /* Order shown on the Sources page */
    sourceOrder: [
      "wiki-interactable-door", "wiki-signal-door", "wiki-elevator", "wiki-nested",
      "wiki-type1", "wiki-type3", "wiki-type5", "wiki-type7", "wiki-commands",
      "snqwq", "paryx", "paryx-building", "video", "brickcolor"
    ],

    confidence: {
      official: { label: "Official", long: "From the official Town Wiki" },
      community: { label: "Community", long: "From community guides" },
      unverified: { label: "Not confirmed - test in game", long: "Not confirmed. Test it in game before you rely on it." }
    },

    /* ------------------------------------------------------------------ */
    /* Getting started                                                     */
    /* ------------------------------------------------------------------ */
    gettingStarted: [
      { id: "group", text: "Building tools need membership of the Hapless Studios Roblox group.", confidence: "official", source: "wiki-commands" },
      { id: "playtime", text: "You also need about 1 hour of playtime first.", confidence: "community", source: "community" },
      { id: "f3x", text: "The building tool is a cut-down version of F3X Building Tools.", confidence: "community", source: "community" },
      { id: "own-plot", text: "You can only build and wire on your own plot, or on a plot whose owner trusted you with !ptrust.", confidence: "official", source: "wiki-commands" },
      { id: "plot-size", text: "A plot is 99 x 99 studs (one beginner guide says so).", confidence: "unverified", source: "community" }
    ],

    /* ------------------------------------------------------------------ */
    /* Commands (official)                                                 */
    /* ------------------------------------------------------------------ */
    commandWhere: "Type commands in chat, or in the command bar (; on US keyboards).",
    commands: [
      { cmd: "!btools", alias: "!bt", copy: "!btools", desc: "Gives the building tools. You must be in the Hapless Studios group.", confidence: "official", source: "wiki-commands" },
      { cmd: "!createplot [true]", alias: "!pc", copy: "!createplot", desc: "Spawns a plot. Add true to snap it to the nearest stud.", confidence: "official", source: "wiki-commands" },
      { cmd: "!removeplot", alias: "!rmp", copy: "!removeplot", desc: "Removes your plot.", confidence: "official", source: "wiki-commands" },
      { cmd: "!clearplot", alias: "!clp", copy: "!clearplot", desc: "Deletes all parts on your plot.", confidence: "official", source: "wiki-commands", danger: true },
      { cmd: "!rotateplot 90 | 180", alias: "!rtp", copy: "!rotateplot 90", desc: "Rotates your plot by 90 or 180. Only works while the plot is empty.", confidence: "official", source: "wiki-commands" },
      { cmd: "!savegui", alias: "!sg", copy: "!savegui", desc: "Opens the save menu.", confidence: "official", source: "wiki-commands" },
      { cmd: "!nsave <name>", alias: "!ns", copy: "!nsave ", desc: "Saves your plot under a name.", confidence: "official", source: "wiki-commands" },
      { cmd: "!nload <name>", alias: "!nl", copy: "!nload ", desc: "Loads a saved plot.", confidence: "official", source: "wiki-commands" },
      { cmd: "!ptrust <user>", alias: "", copy: "!ptrust ", desc: "Lets that player build and wire on your plot.", confidence: "official", source: "wiki-commands" },
      { cmd: "!puntrust <user>", alias: "", copy: "!puntrust ", desc: "Removes that trust.", confidence: "official", source: "wiki-commands" },
      { cmd: "!wireconnections", alias: "!wc", copy: "!wc", desc: "Wires (turns on) valid connections on your plot. On a trusted friend's plot it works if you have your own plot somewhere and are closer to theirs.", confidence: "official", source: "wiki-commands", key: true },
      { cmd: "!unwireconnections", alias: "!uwc", copy: "!uwc", desc: "Unwires everything so you can edit.", confidence: "official", source: "wiki-commands", key: true },
      { cmd: "!legacywireconnections", alias: "!lwc", copy: "!lwc", desc: "Wires the older way, from before wired parts became interactable.", confidence: "official", source: "wiki-commands" }
    ],

    /* ------------------------------------------------------------------ */
    /* Keybinds                                                            */
    /* ------------------------------------------------------------------ */
    keys: {
      newPart: "J",
      move: "Z",
      texture: "G",
      multiSelect: "Shift + click",
      group: "Shift+G",
      ungroup: "Shift+U",
      resize: "X",
      rotate: "C",
      interact: "E"
    },
    keybinds: [
      { keys: "J", does: "New part tool", confidence: "official", source: "wiki" },
      { keys: "Z", does: "Move tool", confidence: "official", source: "wiki" },
      { keys: "G", does: "Texture tool", confidence: "official", source: "wiki" },
      { keys: "Shift + click", does: "Select several parts", confidence: "official", source: "wiki" },
      { keys: "Shift+G", does: "Group the selected parts", confidence: "official", source: "wiki" },
      { keys: "Shift+U", does: "Ungroup", confidence: "community", source: "community" },
      { keys: "X", does: "Resize tool", confidence: "community", source: "paryx-building" },
      { keys: "C", does: "Rotate tool", confidence: "community", source: "paryx-building" }
    ],

    /* ------------------------------------------------------------------ */
    /* What a wire is                                                      */
    /* ------------------------------------------------------------------ */
    wire: {
      transparency: -500,          /* Texture Transparency, exactly */
      transparencyAlt: 500,        /* community: also works */
      glitchIdMin: 1,              /* Image IDs 1..15 can glitch wiring */
      glitchIdMax: 15,
      buttonWirePartTransparency: 1
    },
    wireFacts: [
      { id: "texture", text: "A wire is a normal part with a Texture (not a Decal) whose Transparency is exactly -500.", confidence: "official", source: "wiki" },
      { id: "plus500", text: "A Transparency of 500 also works.", confidence: "community", source: "community" },
      { id: "r1", text: "Repeat box 1 (R1) is the wire type.", confidence: "official", source: "wiki" },
      { id: "r2", text: "Repeat box 2 (R2) is that type's setting.", confidence: "official", source: "wiki" },
      { id: "image", text: "Image ID is an optional sound: an audio asset ID from the Creator Store. Blank or 0 means no sound.", confidence: "official", source: "wiki" },
      { id: "glitch", text: "Image IDs from 1 to 15 can glitch wiring.", confidence: "official", source: "wiki" },
      { id: "colour", text: "The part's colour is the channel for senders, receivers, monitors and cameras.", confidence: "official", source: "wiki" },
      { id: "group", text: "Parts and their wires must be grouped with Shift+G to work.", confidence: "official", source: "wiki" },
      { id: "no-model", text: "A door must be separate parts grouped together with its wire parts, not an already-grouped model.", confidence: "official", source: "wiki" },
      { id: "needs-12", text: "Every group needs a type 1 and a type 2, except camera and monitor groups. Touch gate groups still need 1 and 2.", confidence: "official", source: "wiki" },
      { id: "edit", text: "To edit: !uwc, make the change, then !wc again.", confidence: "official", source: "wiki" },
      { id: "relative", text: "Movement is relative. The object moves by the offset between wire 1 and wire 2, in position and rotation, even if the wires are far from the object.", confidence: "official", source: "wiki" },
      { id: "pivot", text: "Rotating the pair rotates the object, pivoting on the centre of wires 1 and 2.", confidence: "official", source: "wiki" },
      { id: "button-hide", text: "Setting the part Transparency of a button's wire 1 and wire 2 to 1 makes them non-interactable, so E lands on the button.", confidence: "official", source: "wiki-signal-door" },
      { id: "press-e", text: "A door with plain 1 and 2 wires opens and closes when you press E on it.", confidence: "official", source: "wiki-interactable-door" },
      { id: "receiver-only", text: "A door that has a receiver (type 4) opens and closes only from its button.", confidence: "official", source: "wiki-signal-door" },
      { id: "two-positions", text: "Movement uses exactly two positions, start and end, so a simple lift has two stops.", confidence: "official", source: "wiki" },
      { id: "more-stops", text: "More stops would need nested wiring. This is advanced and not confirmed.", confidence: "unverified", source: "community" }
    ],

    /* ------------------------------------------------------------------ */
    /* Wire types                                                          */
    /* ------------------------------------------------------------------ */
    T: { START: 1, END: 2, SENDER: 3, RECEIVER: 4, FORCE: 5, SHOOT: 6, TOUCH: 7, MONITOR: 8, CAMERA: 9, LOGIC: 10, EASE_STYLE: 11, EASE_DIR: 12 },

    wireTypes: [
      {
        r1: 1, name: "Start position", icon: "start",
        r2: "Seconds to return from end to start (decimals OK).",
        notes: [
          { text: "Image ID plays when activated.", confidence: "official" },
          { text: "For buttons and delays, a sender fires only when this time completes.", confidence: "official" }
        ],
        confidence: ["official"], source: "wiki-type1"
      },
      {
        r1: 2, name: "End position", icon: "end",
        r2: "Seconds to move from start to end.",
        notes: [],
        confidence: ["official"], source: "wiki"
      },
      {
        r1: 3, name: "Sender", icon: "sender",
        r2: "Order signals are sent, lowest first (the wiki page is unfinished).",
        notes: [
          { text: "Triggers every receiver of the same colour.", confidence: "official" },
          { text: "No distance limit inside your plot.", confidence: "official" }
        ],
        confidence: ["official"], source: "wiki-type3"
      },
      {
        r1: 4, name: "Receiver", icon: "receiver",
        r2: "-",
        notes: [{ text: "Triggered by senders of the same colour.", confidence: "official" }],
        confidence: ["official"], source: "wiki"
      },
      {
        r1: 5, name: "Force gate", icon: "force",
        r2: "1 negative when activated, 2 positive when activated, 3 negative when deactivated, 4 positive when deactivated, 5 always negative, 6 always positive.",
        r2Confidence: "community",
        r2Values: [
          { v: 1, label: "Negative when activated" },
          { v: 2, label: "Positive when activated" },
          { v: 3, label: "Negative when deactivated" },
          { v: 4, label: "Positive when deactivated" },
          { v: 5, label: "Always negative" },
          { v: 6, label: "Always positive" }
        ],
        notes: [
          { text: "Paired with a sender, it forces the signal that sender sends.", confidence: "official" },
          { text: "Only one force gate per group.", confidence: "official" }
        ],
        confidence: ["official"], source: "wiki-type5"
      },
      {
        r1: 6, name: "Shoot gate", icon: "shoot",
        r2: "-",
        notes: [
          { text: "Activates when shot.", confidence: "community" },
          { text: "Image ID plays when shot.", confidence: "community" }
        ],
        confidence: ["community"], source: "community"
      },
      {
        r1: 7, name: "Touch gate", icon: "touch",
        r2: "1 on enter, 2 on leave, 3 on both.",
        r2Values: [
          { v: 1, label: "On enter" },
          { v: 2, label: "On leave" },
          { v: 3, label: "On both" }
        ],
        notes: [
          { text: "Works with collision off.", confidence: "official" },
          { text: "Touch gate groups still need a type 1 and a type 2.", confidence: "official" },
          { text: "Image ID values 0 to 5 act as a filter for what can trigger it, but they are not explained.", confidence: "unverified" }
        ],
        confidence: ["official"], source: "wiki-type7"
      },
      {
        r1: 8, name: "Monitor", icon: "monitor",
        r2: "-",
        notes: [
          { text: "Press E on it to view the camera of the same colour.", confidence: null },
          { text: "Must be in a group of at least two parts.", confidence: null }
        ],
        mixedNote: "These facts come from a mix of the official wiki and community guides.",
        confidence: ["official", "community"], source: "wiki"
      },
      {
        r1: 9, name: "Camera", icon: "camera",
        r2: "-",
        notes: [
          { text: "Viewed from a monitor of the same colour.", confidence: "official" },
          { text: "Which way a camera faces is not documented.", confidence: "unverified" }
        ],
        confidence: ["official"], source: "wiki"
      },
      {
        r1: 10, name: "Logic gate", icon: "logic",
        r2: "1 OR, 2 AND, 3 NOT, 4 NAND, 5 NOR, 6 XOR, 7 XNOR.",
        r2Confidence: "community",
        notes: [{ text: "How the inputs connect is not documented.", confidence: "unverified" }],
        confidence: ["community", "unverified"], source: "community"
      },
      {
        r1: "11 / 12", name: "Easing style / easing direction", icon: "ease",
        r2: "The wiki's elevator guide suggests 11-3 and 12-3 for smooth movement.",
        notes: [{ text: "The meaning of other values is not documented.", confidence: "unverified" }],
        confidence: ["unverified"], source: "wiki-elevator"
      }
    ],

    easing: { styleR1: 11, dirR1: 12, suggestedStyle: 3, suggestedDir: 3, confidence: "unverified", source: "wiki-elevator" },

    touchModes: [
      { v: 1, label: "On enter", help: "when something steps onto it" },
      { v: 2, label: "On leave", help: "when it steps off" },
      { v: 3, label: "On both", help: "on enter and on leave" }
    ],

    /* ------------------------------------------------------------------ */
    /* Nested wiring (official)                                            */
    /* ------------------------------------------------------------------ */
    nested: {
      confidence: "official", source: "wiki-nested",
      points: [
        "Group the inner connection on its own first.",
        "Then group the outer connection, including the whole inner group.",
        "A connection group behaves like a single part, and chains can be as long as needed.",
        "It can run in sequence (a sender triggers a receiver in the next connection) or at the same time (one activation triggers two nested connections)."
      ]
    },

    /* ------------------------------------------------------------------ */
    /* Elevator with doors (official wiki guide, difficulty 4/10)          */
    /* ------------------------------------------------------------------ */
    elevatorGuide: {
      difficulty: "4/10", confidence: "official", source: "wiki-elevator",
      steps: [
        "Build the base and the doors.",
        "Give each door and the lift car a start, end and receiver. Add a sender to the car. Door receivers use the same colour as the car's sender; the car's receiver uses a different colour.",
        "Make a button that sends the door colour.",
        "On one door, add a force gate (R2 1 or 2) and a sender of a new colour.",
        "Make a \"signal processor\" group: a receiver in that new colour, a camera block, and a sender in the car receiver's colour.",
        "Group the button, the doors and the processor separately, then group everything together.",
        "Optional: easing 11-3 and 12-3 on every moving group."
      ]
    },

    /* ------------------------------------------------------------------ */
    /* Colours                                                             */
    /* Channel palette: distinct Roblox BrickColor names.                  */
    /* rgb values are swatch previews from Roblox's BrickColor table       */
    /* (source "brickcolor"). Always check the name in Town's paint tool.  */
    /* ------------------------------------------------------------------ */
    palette: [
      { name: "Really red", code: 1004, rgb: [255, 0, 0] },
      { name: "Royal purple", code: 1031, rgb: [98, 37, 209] },
      { name: "New Yeller", code: 1009, rgb: [255, 255, 0] },
      { name: "Lime green", code: 1020, rgb: [0, 255, 0] },
      { name: "Toothpaste", code: 1019, rgb: [0, 255, 255] },
      { name: "Hot pink", code: 1032, rgb: [255, 0, 191] },
      { name: "Deep orange", code: 1005, rgb: [255, 176, 0], note: "Roblox lists two colours with this name (1005 and 1017). They look almost the same." },
      { name: "Really blue", code: 1010, rgb: [0, 0, 255] },
      { name: "Bright green", code: 37, rgb: [75, 151, 75] },
      { name: "Bright violet", code: 104, rgb: [107, 50, 124] },
      { name: "Cyan", code: 1013, rgb: [4, 175, 236] },
      { name: "Magenta", code: 1015, rgb: [170, 0, 170] },
      { name: "Teal", code: 1018, rgb: [18, 238, 212] },
      { name: "Gold", code: 333, rgb: [239, 184, 56], note: "Roblox lists two colours called Gold (127 and 333). Check which one Town's paint tool shows." },
      { name: "Pink", code: 1016, rgb: [255, 102, 204] },
      { name: "Alder", code: 1006, rgb: [180, 128, 255] }
    ],
    /* Colours for decorative parts that are not channels (the console lever). */
    /* Same source as the palette: Roblox's BrickColor table.                  */
    partColours: [
      { name: "Dark stone grey", code: 199, rgb: [99, 95, 98] },
      { name: "Light stone grey", code: 208, rgb: [229, 228, 223] },
      { name: "Really black", code: 1003, rgb: [17, 17, 17] }
    ],
    /* New part tool shapes (community building guide). */
    partShapes: { list: ["Normal", "Truss", "Wedge", "Corner", "Cylinder", "Ball", "Seat", "Vehicle Seat", "Spawn"], confidence: "community", source: "paryx-building" },
    reservedColour: { name: "Medium stone grey", code: 194, rgb: [163, 162, 165], use: "every start (type 1) and end (type 2) wire part" },
    colourReminder: "Check that each colour name matches the colour in Town's paint tool. The swatches here are previews.",

    /* ------------------------------------------------------------------ */
    /* Golden rules (Start here)                                           */
    /* ------------------------------------------------------------------ */
    goldenRules: [
      { title: "A wire is a texture at -500", text: "Add a Texture (not a Decal) to a normal part and set its Transparency to exactly -500.", confidence: "official", source: "wiki" },
      { title: "R1 is the type", text: "Repeat box 1 (R1) picks the wire type. Repeat box 2 (R2) is that type's setting.", confidence: "official", source: "wiki" },
      { title: "Every group needs 1 and 2", text: "Each group needs a start (R1 = 1) and an end (R1 = 2). Only camera and monitor groups skip them.", confidence: "official", source: "wiki" },
      { title: "Group with Shift+G", text: "Shift + click the parts and their wires, then press Shift+G. Don't reuse an old model.", confidence: "official", source: "wiki" },
      { title: "!uwc before, !wc after", text: "Type !uwc before you edit anything that's wired, and !wc when you're done.", confidence: "official", source: "wiki" }
    ],

    /* ------------------------------------------------------------------ */
    /* Troubleshooter                                                      */
    /* Each symptom has checks. Answering "No" to a check shows its fix.   */
    /* If every check is "Yes", the symptom's final text is shown.         */
    /* ------------------------------------------------------------------ */
    troubleshooter: [
      {
        id: "nothing-moves", title: "Nothing moves after !wc", icon: "freeze",
        checks: [
          { q: "Is each wire a Texture, not a Decal?", fix: "Remove the Decal. Select the wire part, press G (Texture tool) and add a Texture instead.", confidence: "official", source: "wiki" },
          { q: "Is each wire texture's Transparency exactly -500?", fix: "Set the texture's Transparency to exactly -500 (community guides say 500 also works).", confidence: "official", source: "wiki" },
          { q: "Does the group have a part with R1 = 1 and a part with R1 = 2?", fix: "Add the missing start (R1 = 1) or end (R1 = 2) wire. Every group needs both, except camera and monitor groups.", confidence: "official", source: "wiki" },
          { q: "Is everything (the moving parts and their wires) grouped together with Shift+G?", fix: "Shift + click the moving parts and every wire part, then press Shift+G.", confidence: "official", source: "wiki" },
          { q: "Are the door's parts separate parts, not left inside an old model?", fix: "Take the parts out of the old model (community guides say Shift+U ungroups), then group the parts with their wires using Shift+G.", confidence: "official", source: "wiki" }
        ],
        final: "Those are the usual causes. Type !uwc, then !wc again. If it still doesn't move, check for an Image ID between 1 and 15, and make sure you're on your own plot."
      },
      {
        id: "broke-after-edit", title: "It worked, then broke after an edit", icon: "broken",
        checks: [
          { q: "Did you type !uwc before you made the change?", fix: "Type !uwc, redo your change, then type !wc.", confidence: "official", source: "wiki" },
          { q: "Did you type !wc again after the change?", fix: "Type !wc to wire it again.", confidence: "official", source: "wiki" }
        ],
        final: "If the edit added or removed parts, run through \"Nothing moves after !wc\" to check the group still has its wires."
      },
      {
        id: "wrong-way", title: "It moves the wrong way", icon: "swap",
        checks: [],
        final: "Movement goes from wire 1 towards wire 2. Type !uwc, put wire 2 on the other side of wire 1 (same distance), then !wc.",
        confidence: "official", source: "wiki"
      },
      {
        id: "wrong-distance", title: "It moves too far or not far enough", icon: "ruler",
        checks: [],
        final: "The object moves by exactly the distance between wire 1 and wire 2. Type !uwc, change that distance, then !wc. The recipe builder works the distance out for you.",
        confidence: "official", source: "wiki", link: "#/recipes"
      },
      {
        id: "glitches", title: "Odd glitches", icon: "spark",
        checks: [
          { q: "Is every Image ID either blank, 0, or a real audio ID above 15?", fix: "Image IDs from 1 to 15 can glitch wiring. Set them to 0 or leave them blank.", confidence: "official", source: "wiki" }
        ],
        final: "Type !uwc then !wc to rewire. If it keeps glitching, rebuild the group from separate parts."
      },
      {
        id: "button-dead", title: "A button or lever does nothing", icon: "button",
        checks: [
          { q: "Are the sender and the receiver exactly the same colour?", fix: "Paint the sender part and the receiver part the exact same colour. Check the colour name in the paint tool.", confidence: "official", source: "wiki-type3" },
          { q: "Are the button and the thing it controls both on your plot?", fix: "Senders reach every receiver of the same colour on your plot, with no distance limit, but only inside the plot. Move both onto your plot.", confidence: "official", source: "wiki-type3" },
          { q: "When you press E, does the prompt land on the button itself?", fix: "Set the part Transparency of the button's wire 1 and wire 2 to 1. That makes them non-interactable, so E lands on the button.", confidence: "official", source: "wiki-signal-door" }
        ],
        final: "Also check that the button group has its own wire 1 and wire 2, and type !uwc then !wc."
      },
      {
        id: "monitor-blank", title: "A monitor shows nothing", icon: "monitor",
        checks: [
          { q: "Are the camera and the monitor exactly the same colour?", fix: "Paint the camera part and the monitor part the same colour.", confidence: "official", source: "wiki" },
          { q: "Is the monitor grouped with at least one other part?", fix: "Monitors must be in a group of at least two parts. Add a frame part and group it with the monitor using Shift+G.", confidence: ["official", "community"], source: "wiki" }
        ],
        final: "Which way a camera faces isn't confirmed. Try turning the camera part, then !uwc and !wc."
      },
      {
        id: "wc-refuses", title: "!wc refuses", icon: "lock",
        checks: [
          { q: "Are you on your own plot?", fix: "You can only wire on your own plot, or on one whose owner trusted you.", confidence: "official", source: "wiki-commands" },
          { q: "If it's a friend's plot, did they trust you with !ptrust?", fix: "Ask the owner to type !ptrust followed by your username.", confidence: "official", source: "wiki-commands" },
          { q: "On a friend's plot: do you have your own plot somewhere, and are you closer to theirs?", fix: "Spawn your own plot with !createplot, then stand closer to your friend's plot and type !wc.", confidence: "official", source: "wiki-commands" }
        ],
        final: "If it still refuses, type !uwc, then !wc again."
      },
      {
        id: "shaky-lift", title: "A shaky lift", icon: "lift",
        checks: [],
        final: "Make it slower: a bigger R2 means a slower move. Raise R2 on wire 2 (going up) and on wire 1 (coming back down). The wiki's elevator guide also suggests easing 11-3 and 12-3 for smooth movement (not confirmed).",
        confidence: "official", source: "wiki-type1"
      }
    ],

    /* ------------------------------------------------------------------ */
    /* Sample project: Security HQ (preloaded in My base)                  */
    /* Facts about the player's own plan, not about the game.              */
    /* ------------------------------------------------------------------ */
    sampleProject: {
      name: "Security HQ",
      summary: "A raised-basement security base with sliding doors, a vault, a lift, cameras and a lockdown.",
      specs: [
        { k: "Footprint", v: "48 x 40 studs" },
        { k: "Walls", v: "2 studs thick" },
        { k: "Level spacing", v: "14 studs (1-stud floor slab + 13 headroom)" },
        { k: "Levels", v: "Basement, Ground, Floor 2, Floor 3, roof" },
        { k: "Basement", v: "Raised. Sloped earth banks of wedge parts cover its walls; the front bank is the ramp up to the entrance." },
        { k: "Spare colour", v: "Really blue, for a perimeter gate later" }
      ],
      features: [
        { id: "d1-9", name: "D1 to D9, D11", desc: "Sliding press-E doors, 6 x 9 x 1, slide 6", recipe: "sliding-door", inputs: { width: 6, height: 9, thickness: 1, direction: "left", openS: 1, closeS: 1 }, status: "planned" },
        { id: "d10", name: "D10 vault door", desc: "Button door, Royal purple, 2 s each way, button in the control room", recipe: "vault-door", inputs: { width: 6, height: 9, thickness: 1, direction: "left", openS: 2, closeS: 2, colour: "Royal purple" }, status: "planned" },
        { id: "h1", name: "H1 secret hatch (optional)", desc: "4 x 4 x 1, slides 4", recipe: "secret-hatch", inputs: { width: 4, length: 4, thickness: 1, direction: "forward", openS: 1, closeS: 1 }, status: "planned" },
        { id: "lift", name: "Lift", desc: "Ground floor to Floor 3, 28 studs, 4 s each way. Stage 2 adds call buttons in New Yeller", recipe: "two-stop-lift", inputs: { levelHeight: 14, from: "0", to: "2", seconds: 4, callButtons: false, colour: "New Yeller" }, status: "planned" },
        { id: "cams", name: "CAM-1 to CAM-4", desc: "Entrance, lobby, back, approach. Each pairs with a screen in the control room", recipe: "camera-monitor", inputs: { pairs: [
          { name: "CAM-1 entrance", colour: "Lime green" },
          { name: "CAM-2 lobby", colour: "Toothpaste" },
          { name: "CAM-3 back", colour: "Hot pink" },
          { name: "CAM-4 approach", colour: "Deep orange" }
        ] }, status: "planned" },
        { id: "lockdown", name: "Lockdown S1 to S3", desc: "Really red. S1 8 x 10 x 1 slides 8 sideways over the entrance; S2 and S3 drop 4 over the control room windows", recipe: "lockdown-shutters", inputs: { colour: "Really red", openS: 1, closeS: 1, extraButton: true, shutters: [
          { name: "S1 entrance", distance: 8, direction: "left" },
          { name: "S2 window", distance: 4, direction: "down" },
          { name: "S3 window", distance: 4, direction: "down" }
        ] }, status: "planned" }
      ],
      channels: [
        { system: "D10 vault door", colour: "Royal purple" },
        { system: "Lift call buttons", colour: "New Yeller" },
        { system: "CAM-1 entrance", colour: "Lime green" },
        { system: "CAM-2 lobby", colour: "Toothpaste" },
        { system: "CAM-3 back", colour: "Hot pink" },
        { system: "CAM-4 approach", colour: "Deep orange" },
        { system: "Lockdown", colour: "Really red" },
        { system: "Perimeter gate (spare)", colour: "Really blue" }
      ],
      stages: [
        { save: "hq-1-basement", title: "Basement", steps: [
          "Build the raised basement, 48 x 40 studs with walls 2 thick",
          "Cover the basement walls with sloped earth banks made of wedge parts",
          "Make the front bank the ramp up to the entrance"
        ] },
        { save: "hq-2-shell", title: "Shell", steps: [
          "Build Ground, Floor 2, Floor 3 and the roof, 14 studs apart (1-stud slab + 13 headroom)",
          "Leave 6 x 9 openings for the doors and a gap for the lift"
        ] },
        { save: "hq-3-first-door", title: "First door", steps: [
          "Build D1 with the Sliding door recipe (6 x 9 x 1, slides 6)",
          "Type !wc and press E to test it",
          "Test loading the save in another server and check D1 still works"
        ] },
        { save: "hq-4-doors", title: "Doors", steps: [
          "Build D2 to D9 and D11 the same way as D1",
          "Optional: build H1, the secret hatch (4 x 4 x 1, slides 4)"
        ] },
        { save: "hq-5-lift", title: "Lift", steps: [
          "Build the lift from the ground floor to Floor 3: 28 studs, 4 seconds each way",
          "Ride it up and down to test"
        ] },
        { save: "hq-6-cameras", title: "Cameras", steps: [
          "CAM-1 entrance (Lime green) with its screen in the control room",
          "CAM-2 lobby (Toothpaste) with its screen in the control room",
          "CAM-3 back (Hot pink) with its screen in the control room",
          "CAM-4 approach (Deep orange) with its screen in the control room"
        ] },
        { save: "hq-7-lockdown", title: "Lockdown", steps: [
          "S1: 8 x 10 x 1 shutter that slides 8 sideways over the entrance",
          "S2 and S3: drop 4 over the control room windows",
          "Lockdown button in the control room (Really red)",
          "Optional: a copy of the button at the guard desk"
        ] },
        { save: "hq-8-vault", title: "Vault", steps: [
          "D10 vault door: button door in Royal purple, 2 seconds each way",
          "Put its button in the control room"
        ] },
        { save: "hq-9-call-buttons", title: "Call buttons", steps: [
          "Add a receiver to the lift car and a call button on each floor, all New Yeller"
        ] }
      ],
      openQuestions: [
        "Does wiring survive saving and loading?",
        "Does Town allow building underground?",
        "Which way does a camera face?",
        "What is the real plot size?"
      ]
    }
  };

  root.TWH_DATA = DATA;
})(typeof window !== "undefined" ? window : globalThis);
