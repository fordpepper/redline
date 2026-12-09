// Little die-cast cars: side profiles drawn as SVG, toy proportions, chrome five-spoke wheels.
// Each body type is a rounded polygon: points [x, y, cornerRadius] in a 300 × 120 box, nose to the right,
// ground at y = 104. Windows use the same format. Wheels are [x, radius].
var TOYS = (function () {
  'use strict';
  var GROUND = 104;
  var T = {
    bubble: { w: [[112, 14], [190, 14]], body: [[204, 94, 6], [214, 70, 20], [196, 38, 30], [150, 26, 30], [104, 38, 26], [90, 70, 16], [98, 94, 6]],
      win: [[[198, 60, 6], [188, 40, 16], [150, 32, 18], [113, 42, 14], [104, 60, 4]]], hl: [210, 72], tl: [92, 72], x: ['seam'] },
    city: { w: [[100, 16], [204, 16]], body: [[236, 94, 6], [241, 66, 10], [232, 55, 10], [214, 51, 6], [200, 27, 10], [104, 25, 10], [93, 35, 8], [89, 94, 6]],
      win: [[[211, 52, 3], [198, 30, 5], [108, 29, 5], [98, 39, 3], [98, 52, 2]]], pil: [152], hl: [236, 62], tl: [91, 60], door: [176] },
    tinsnail: { w: [[94, 18], [212, 18]], body: [[250, 94, 6], [254, 75, 10], [238, 66, 14], [206, 58, 8], [194, 34, 20], [150, 22, 30], [96, 30, 26], [72, 62, 20], [70, 94, 6]],
      win: [[[203, 58, 3], [192, 37, 10], [150, 27, 16], [111, 33, 10], [100, 57, 3]]], pil: [150], hl: [244, 64], tl: [74, 66], x: ['roundlight', 'ribs'] },
    threewheeler: { w: [[92, 20], [226, 19]], body: [[262, 84, 6], [262, 68, 10], [236, 60, 12], [158, 58, 6], [128, 58, 6], [80, 56, 14], [64, 72, 12], [66, 88, 6]],
      win: [[[156, 58, 1], [148, 40, 2], [143, 40, 1], [148, 58, 1]]], hl: [256, 64], tl: [68, 72], x: ['helmet', 'cyclewing', 'stripe'] },
    compact: { w: [[94, 17], [210, 17]], body: [[246, 94, 6], [250, 72, 8], [240, 62, 8], [206, 58, 6], [190, 36, 10], [122, 34, 10], [106, 56, 6], [72, 60, 8], [66, 76, 8], [70, 94, 6]],
      win: [[[202, 57, 2], [189, 38, 5], [125, 37, 5], [112, 55, 2]]], pil: [156], hl: [244, 68], tl: [69, 70], door: [180], x: ['whitewall'] },
    supermini: { w: [[94, 17], [206, 17]], body: [[236, 94, 6], [240, 70, 10], [226, 60, 12], [194, 55, 6], [172, 32, 12], [100, 30, 12], [84, 44, 8], [80, 70, 8], [82, 94, 6]],
      win: [[[190, 54, 2], [170, 35, 6], [104, 33, 6], [90, 46, 3], [92, 54, 2]]], pil: [140], hl: [234, 66], tl: [82, 58], door: [164] },
    hatch: { w: [[88, 18], [214, 18]], body: [[250, 94, 6], [255, 70, 10], [240, 60, 12], [200, 54, 6], [178, 32, 12], [100, 30, 12], [80, 44, 8], [76, 70, 8], [78, 94, 6]],
      win: [[[196, 53, 2], [176, 35, 6], [104, 33, 6], [86, 46, 3], [88, 54, 2]]], pil: [144], hl: [250, 66], tl: [78, 58], door: [168], x: ['stripe', 'roofspoiler'] },
    van: { w: [[88, 19], [228, 19]], body: [[262, 94, 6], [266, 68, 10], [252, 58, 14], [224, 52, 8], [206, 20, 14], [64, 18, 8], [56, 30, 6], [56, 94, 6]],
      win: [[[220, 52, 2], [204, 24, 6], [178, 24, 2], [178, 52, 2]]], hl: [262, 64], tl: [58, 40], door: [174, 120], x: ['stripe'] },
    wagon: { w: [[86, 18], [220, 18]], body: [[258, 94, 6], [262, 70, 10], [246, 60, 12], [204, 55, 6], [182, 33, 12], [70, 31, 10], [62, 44, 6], [60, 72, 8], [62, 94, 6]],
      win: [[[200, 54, 2], [180, 36, 6], [74, 34, 5], [68, 46, 2], [70, 54, 2]]], pil: [146, 104], hl: [256, 66], tl: [62, 58], door: [170], x: ['rails'] },
    sedan: { w: [[88, 18], [222, 18]], body: [[262, 94, 6], [266, 72, 8], [250, 62, 10], [208, 57, 6], [186, 35, 12], [118, 33, 12], [98, 55, 6], [66, 58, 8], [60, 74, 8], [62, 94, 6]],
      win: [[[202, 56, 2], [184, 37, 6], [120, 36, 6], [104, 54, 2]]], pil: [152], hl: [262, 68], tl: [62, 66], door: [176] },
    rally: { w: [[88, 18], [222, 18]], body: [[262, 94, 6], [266, 72, 8], [250, 62, 10], [208, 57, 6], [186, 35, 12], [118, 33, 12], [98, 55, 6], [66, 58, 8], [60, 74, 8], [62, 94, 6]],
      win: [[[202, 56, 2], [184, 37, 6], [120, 36, 6], [104, 54, 2]]], pil: [152], hl: [262, 68], tl: [62, 66], x: ['livery', 'number', 'wing', 'scoop', 'flaps'] },
    coupe: { w: [[86, 19], [224, 19]], body: [[264, 92, 6], [268, 72, 8], [250, 64, 12], [196, 58, 6], [170, 36, 16], [124, 34, 16], [88, 52, 10], [64, 58, 8], [60, 76, 8], [62, 92, 6]],
      win: [[[192, 57, 2], [169, 39, 8], [126, 37, 8], [100, 52, 3]]], hl: [262, 68], tl: [62, 66], door: [160], x: ['stripe'] },
    pickup: { w: [[84, 21], [226, 21]], body: [[266, 90, 6], [268, 62, 8], [254, 52, 8], [206, 48, 6], [192, 22, 10], [146, 20, 8], [140, 50, 2], [52, 50, 4], [50, 90, 6]],
      win: [[[202, 48, 2], [190, 25, 5], [152, 24, 3], [150, 48, 2]]], hl: [264, 58], tl: [53, 58], door: [170], x: ['bed'] },
    vintage: { w: [[84, 20], [216, 20]], body: [[262, 76, 6], [262, 48, 6], [250, 44, 4], [186, 44, 4], [174, 20, 6], [112, 18, 8], [100, 28, 10], [94, 58, 10], [100, 76, 4]],
      win: [[[180, 44, 1], [170, 24, 3], [146, 24, 2], [146, 44, 1]], [[140, 44, 1], [140, 24, 2], [114, 23, 4], [106, 36, 3], [106, 44, 1]]],
      hl: [262, 52], tl: [96, 60], x: ['fenders', 'grille', 'spare'] },
    roadster: { w: [[88, 18], [214, 18]], body: [[248, 92, 6], [252, 72, 10], [236, 62, 12], [186, 56, 6], [176, 56, 2], [110, 56, 4], [80, 58, 12], [66, 70, 8], [68, 92, 6]],
      win: [[[186, 56, 1], [172, 40, 2], [167, 40, 1], [177, 56, 1]]], hl: [248, 68], tl: [68, 66], x: ['driver', 'rollhoop'] },
    offroad: { w: [[88, 23], [218, 23]], body: [[256, 86, 4], [258, 58, 6], [248, 50, 4], [204, 48, 4], [194, 22, 6], [76, 22, 6], [70, 30, 4], [68, 86, 4]],
      win: [[[200, 48, 2], [192, 26, 3], [150, 26, 2], [150, 48, 2]], [[144, 48, 1], [144, 26, 2], [82, 26, 3], [80, 48, 1]]],
      hl: [255, 56], tl: [70, 44], x: ['spare', 'rack'] },
    muscle: { w: [[86, 20], [222, 20]], body: [[266, 92, 6], [270, 70, 8], [256, 62, 8], [194, 58, 6], [170, 36, 14], [128, 34, 14], [96, 52, 8], [66, 56, 8], [62, 74, 8], [64, 92, 6]],
      win: [[[190, 57, 2], [169, 38, 7], [130, 37, 7], [106, 51, 2]]], pil: [150], hl: [266, 66], tl: [63, 64], door: [168], x: ['cstripe', 'hoodscoop'] },
    hotrod: { w: [[84, 23], [228, 15]], body: [[256, 84, 4], [258, 62, 6], [248, 56, 4], [200, 56, 4], [192, 36, 6], [112, 34, 6], [104, 50, 8], [64, 54, 10], [58, 70, 8], [62, 86, 4]],
      win: [[[188, 55, 1], [186, 40, 2], [116, 38, 2], [110, 52, 1]]], hl: [256, 66], tl: [60, 66], x: ['flames', 'blower', 'sidepipe'] },
    midship: { w: [[84, 19], [218, 19]], body: [[262, 88, 6], [266, 72, 10], [250, 66, 14], [200, 60, 10], [176, 40, 16], [136, 36, 14], [104, 46, 10], [66, 54, 10], [60, 70, 8], [64, 88, 6]],
      win: [[[196, 59, 2], [175, 42, 8], [138, 39, 8], [118, 47, 3]]], hl: [260, 70], tl: [62, 60], x: ['intake'] },
    supercar: { w: [[86, 19], [222, 19]], body: [[264, 88, 4], [270, 74, 4], [246, 66, 6], [206, 60, 4], [180, 42, 8], [136, 38, 8], [100, 48, 6], [62, 56, 4], [58, 74, 4], [62, 88, 4]],
      win: [[[202, 59, 1], [179, 44, 4], [138, 41, 4], [116, 47, 2]]], hl: [262, 72], tl: [60, 62], x: ['intake', 'wing'] },
    gt: { w: [[84, 20], [226, 20]], body: [[268, 90, 6], [272, 72, 8], [254, 64, 10], [178, 58, 6], [160, 38, 14], [118, 36, 14], [86, 52, 10], [62, 58, 8], [58, 74, 8], [62, 90, 6]],
      win: [[[174, 57, 2], [158, 40, 7], [120, 39, 7], [98, 52, 2]]], pil: [138], hl: [268, 68], tl: [60, 66], door: [154], x: ['vent'] },
    hypercar: { w: [[86, 20], [222, 20]], body: [[264, 90, 6], [270, 72, 12], [252, 62, 14], [200, 58, 8], [178, 40, 18], [134, 36, 16], [100, 46, 12], [64, 56, 12], [58, 72, 8], [62, 90, 6]],
      win: [[[196, 57, 2], [177, 42, 9], [136, 39, 8], [112, 47, 3]]], hl: [264, 68], tl: [60, 64], x: ['twotone', 'wing'] },
    bug: { w: [[86, 18], [212, 18]], body: [[244, 94, 6], [248, 74, 12], [232, 64, 16], [206, 58, 12], [188, 34, 22], [146, 22, 30], [100, 30, 26], [74, 58, 20], [70, 80, 10], [72, 94, 6]],
      win: [[[198, 57, 3], [186, 37, 10], [146, 28, 16], [110, 35, 10], [100, 54, 3]]], pil: [146], hl: [240, 68], tl: [72, 70], door: [168], x: ['roundlight', 'whitewall'] },
    rearsport: { w: [[86, 19], [216, 19]], body: [[256, 90, 6], [262, 74, 10], [246, 66, 14], [204, 60, 8], [182, 38, 16], [142, 32, 20], [100, 42, 22], [70, 58, 14], [64, 74, 8], [66, 90, 6]],
      win: [[[200, 59, 2], [180, 41, 8], [144, 36, 10], [116, 44, 4], [124, 53, 2]]], hl: [254, 70], tl: [65, 66], door: [166], x: ['ducktail'] },
    wedge: { w: [[86, 19], [224, 19]], body: [[268, 86, 2], [270, 76, 2], [240, 68, 2], [200, 60, 2], [176, 42, 4], [132, 40, 4], [110, 50, 4], [62, 54, 2], [58, 70, 2], [62, 86, 2]],
      win: [[[198, 59, 1], [175, 44, 2], [134, 42, 2], [120, 48, 1]]], hl: [266, 77], tl: [60, 60], x: ['strakes', 'cstripe'] },
    rotary: { w: [[88, 18], [216, 18]], body: [[256, 90, 6], [260, 74, 8], [244, 66, 10], [200, 60, 6], [180, 40, 12], [136, 36, 14], [104, 46, 10], [72, 56, 8], [66, 72, 8], [68, 90, 6]],
      win: [[[196, 59, 2], [179, 42, 6], [138, 39, 7], [116, 47, 3]]], hl: [254, 72], tl: [66, 64], door: [164], x: ['popup', 'lip'] },
    prototype: { w: [[78, 19], [226, 19]], body: [[272, 86, 6], [276, 74, 8], [256, 68, 14], [206, 62, 10], [186, 44, 16], [150, 40, 14], [124, 50, 10], [52, 54, 6], [48, 74, 6], [52, 86, 6]],
      win: [[[202, 61, 2], [185, 46, 8], [152, 43, 6], [136, 50, 2]]], hl: [270, 74], tl: [50, 62], x: ['livery', 'number', 'fin', 'bigwing'] }
  };

  var f = function (n) { return Math.round(n * 10) / 10; };
  function rpoly(pts) {
    var n = pts.length, d = '';
    for (var i = 0; i < n; i++) {
      var p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], r = p1[2] || 0;
      var d1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1, d2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1;
      var k1 = Math.min(r, d1 / 2) / d1, k2 = Math.min(r, d2 / 2) / d2;
      d += (i ? 'L' : 'M') + f(p1[0] + (p0[0] - p1[0]) * k1) + ' ' + f(p1[1] + (p0[1] - p1[1]) * k1) +
           'Q' + f(p1[0]) + ' ' + f(p1[1]) + ' ' + f(p1[0] + (p2[0] - p1[0]) * k2) + ' ' + f(p1[1] + (p2[1] - p1[1]) * k2);
    }
    return d + 'Z';
  }
  function mix(hex, to, a) {
    var c = parseInt(hex.slice(1), 16), r = c >> 16, g = (c >> 8) & 255, b = c & 255;
    var t = to === 'w' ? 255 : 0;
    var h = function (v) { return ('0' + Math.round(v + (t - v) * a).toString(16)).slice(-2); };
    return '#' + h(r) + h(g) + h(b);
  }
  function bounds(pts) {
    var o = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 };
    pts.forEach(function (p) { o.x0 = Math.min(o.x0, p[0]); o.x1 = Math.max(o.x1, p[0]); o.y0 = Math.min(o.y0, p[1]); o.y1 = Math.max(o.y1, p[1]); });
    return o;
  }

  // Details. "clip" ones are painted onto the body and clipped to it, the rest sit on top.
  var CLIP = {
    stripe: function (b, c) { return '<rect x="0" y="' + (b.belt + 14) + '" width="300" height="5" fill="' + c.acc + '"/>'; },
    cstripe: function (b, c) { return '<path d="M' + (b.x1 - 30) + ' ' + (b.belt + 6) + 'L' + (b.x0 + 40) + ' ' + (b.belt + 6) + 'Q' + (b.x0 + 26) + ' ' + (b.belt + 14) + ' ' + (b.x0 + 40) + ' ' + (b.belt + 22) + 'L' + (b.x1 - 50) + ' ' + (b.belt + 22) + '" fill="none" stroke="' + c.acc + '" stroke-width="4"/>'; },
    livery: function (b, c) { return '<path d="M' + (b.x0 + 30) + ' 120L' + (b.x0 + 90) + ' 0L' + (b.x0 + 120) + ' 0L' + (b.x0 + 60) + ' 120Z" fill="' + c.acc + '"/><path d="M' + (b.x1 - 40) + ' 120L' + (b.x1 - 10) + ' 0L' + (b.x1 + 10) + ' 0L' + (b.x1 - 20) + ' 120Z" fill="' + c.acc + '"/>'; },
    twotone: function (b, c) { return '<path d="M0 0L' + (b.x0 + 150) + ' 0Q' + (b.x0 + 120) + ' 70 ' + (b.x0 + 150) + ' 120L0 120Z" fill="' + c.acc + '"/>'; },
    flames: function (b, c) {
      var x = b.x1 - 6, y = b.belt + 18;
      return '<path d="M' + x + ' ' + (y - 10) + 'L' + (x - 60) + ' ' + (y - 12) + 'Q' + (x - 70) + ' ' + (y - 6) + ' ' + (x - 56) + ' ' + (y - 4) + 'L' + (x - 74) + ' ' + y + 'Q' + (x - 84) + ' ' + (y + 6) + ' ' + (x - 66) + ' ' + (y + 6) + 'L' + (x - 80) + ' ' + (y + 12) + 'Q' + (x - 70) + ' ' + (y + 18) + ' ' + (x - 50) + ' ' + (y + 12) + 'L' + x + ' ' + (y + 14) + 'Z" fill="' + c.acc + '"/>';
    },
    ribs: function (b) { var s = ''; for (var y = b.belt + 8; y < b.bottom - 4; y += 5) s += '<line x1="0" x2="300" y1="' + y + '" y2="' + y + '" stroke="#000" stroke-opacity=".12" stroke-width="1.4"/>'; return s; },
    strakes: function (b) { var s = ''; for (var i = 0; i < 4; i++) s += '<line x1="' + (b.x0 + 34) + '" x2="' + (b.x0 + 70) + '" y1="' + (b.belt + 6 + i * 5) + '" y2="' + (b.belt + 6 + i * 5) + '" stroke="#111" stroke-opacity=".55" stroke-width="2"/>'; return s; },
    intake: function (b) { return '<path d="M' + (b.x0 + 46) + ' ' + (b.belt + 10) + 'L' + (b.x0 + 70) + ' ' + (b.belt + 6) + 'L' + (b.x0 + 70) + ' ' + (b.belt + 18) + 'Z" fill="#0c0c0e"/>'; },
    vent: function (b) { return '<path d="M' + (b.x1 - 66) + ' ' + (b.belt + 10) + 'L' + (b.x1 - 50) + ' ' + (b.belt + 10) + 'L' + (b.x1 - 54) + ' ' + (b.belt + 16) + 'L' + (b.x1 - 70) + ' ' + (b.belt + 16) + 'Z" fill="#0c0c0e"/>'; }
  };
  var TOP = {
    number: function (b, c) { var x = (b.x0 + b.x1) / 2 + 4, y = b.belt + 15; return '<circle cx="' + x + '" cy="' + y + '" r="9" fill="#f6f3ea"/><text x="' + x + '" y="' + (y + 4) + '" text-anchor="middle" font-size="11" font-weight="700" font-family="Saira Condensed, Arial Narrow, sans-serif" fill="#111">' + (c.num || '7') + '</text>'; },
    wing: function (b, c) { var x = b.x0 + 4; return '<path d="M' + (x + 10) + ' ' + (b.tailTop) + 'L' + (x + 12) + ' ' + (b.tailTop - 10) + 'M' + (x + 28) + ' ' + (b.tailTop) + 'L' + (x + 28) + ' ' + (b.tailTop - 10) + '" stroke="#1a1a1c" stroke-width="2.5"/><rect x="' + (x - 2) + '" y="' + (b.tailTop - 15) + '" width="40" height="5" rx="2" fill="' + c.dark + '"/>'; },
    bigwing: function (b, c) { var x = b.x0 + 2; return '<path d="M' + (x + 14) + ' ' + b.tailTop + 'L' + (x + 14) + ' ' + (b.tailTop - 16) + 'M' + (x + 30) + ' ' + b.tailTop + 'L' + (x + 30) + ' ' + (b.tailTop - 16) + '" stroke="#1a1a1c" stroke-width="2.5"/><rect x="' + (x - 4) + '" y="' + (b.tailTop - 22) + '" width="46" height="7" rx="2" fill="' + c.dark + '"/>'; },
    fin: function (b, c) { return '<path d="M150 42Q110 30 60 40L58 54L130 52Z" fill="' + c.paint + '" stroke="' + c.dark + '" stroke-width=".8"/>'; },
    roofspoiler: function (b, c) { return '<path d="M' + (b.x0 + 18) + ' 32L' + (b.x0 + 4) + ' 38L' + (b.x0 + 8) + ' 42L' + (b.x0 + 24) + ' 36Z" fill="' + c.dark + '"/>'; },
    scoop: function () { return '<path d="M168 35L176 29L190 29L186 35Z" fill="#141416"/>'; },
    hoodscoop: function () { return '<path d="M222 60L228 53L246 54L246 60Z" fill="#141416"/>'; },
    flaps: function (b, c) { return '<rect x="' + (b.w0 + 20) + '" y="' + (b.bottom - 4) + '" width="4" height="13" fill="' + c.acc + '"/><rect x="' + (b.w1 - 24) + '" y="' + (b.bottom - 4) + '" width="4" height="13" fill="' + c.acc + '"/>'; },
    rails: function (b) { return '<rect x="80" y="27" width="96" height="3" rx="1.5" fill="#b9bcc2"/>'; },
    rack: function () { return '<rect x="84" y="15" width="104" height="4" rx="2" fill="#2a2a2e"/><rect x="96" y="18" width="3" height="5" fill="#2a2a2e"/><rect x="170" y="18" width="3" height="5" fill="#2a2a2e"/>'; },
    spare: function (b) { var x = b.x0 - 4, y = (b.belt + b.bottom) / 2 - 6; return '<rect x="' + (x - 2) + '" y="' + (y - 15) + '" width="9" height="30" rx="4" fill="#141416"/><rect x="' + x + '" y="' + (y - 7) + '" width="5" height="14" rx="2" fill="#a9acb2"/>'; },
    bed: function (b, c) { return '<rect x="52" y="49" width="88" height="3" fill="' + c.dark + '"/>'; },
    helmet: function (b, c) { return '<circle cx="118" cy="46" r="9" fill="' + c.acc + '"/><rect x="119" y="43" width="8.5" height="3.4" rx="1.5" fill="#20252c"/>'; },
    driver: function (b, c) { return '<circle cx="140" cy="46" r="8.5" fill="#f2efe6"/><rect x="141" y="43" width="8" height="3.4" rx="1.5" fill="#20252c"/>'; },
    rollhoop: function () { return '<path d="M118 56L120 42Q124 38 128 42L130 56" fill="none" stroke="#1d1d20" stroke-width="3"/>'; },
    cyclewing: function (b, c) { var x = b.w1, r = b.r1; return '<path d="M' + (x - r - 4) + ' ' + (GROUND - r + 2) + 'Q' + x + ' ' + (GROUND - 2 * r - 12) + ' ' + (x + r + 4) + ' ' + (GROUND - r + 2) + '" fill="none" stroke="' + c.paint + '" stroke-width="5" stroke-linecap="round"/>'; },
    blower: function () { return '<rect x="206" y="42" width="30" height="15" rx="2" fill="#c7cad0"/><rect x="210" y="34" width="22" height="9" rx="2" fill="#1d1d20"/><line x1="210" y1="49" x2="232" y2="49" stroke="#8d9096" stroke-width="1.5"/>'; },
    sidepipe: function (b) { return '<rect x="110" y="' + (b.bottom - 4) + '" width="96" height="6" rx="3" fill="#c7cad0"/>'; },
    fenders: function (b, c) {
      var s = '', ws = [[b.w0, b.r0], [b.w1, b.r1]];
      ws.forEach(function (w) {
        var x = w[0], r = w[1] + 5, y = GROUND - w[1];
        s += '<path d="M' + (x - r - 6) + ' ' + (y + 6) + 'Q' + (x - r) + ' ' + (y - r) + ' ' + x + ' ' + (y - r) + 'Q' + (x + r) + ' ' + (y - r) + ' ' + (x + r + 8) + ' ' + (y + 8) + 'L' + (x + r - 2) + ' ' + (y + 8) + 'Q' + x + ' ' + (y - r + 10) + ' ' + (x - r + 4) + ' ' + (y + 6) + 'Z" fill="' + c.paint + '" stroke="' + c.dark + '" stroke-width=".8"/>';
      });
      return s + '<rect x="' + (b.w0 + 22) + '" y="80" width="' + (b.w1 - b.w0 - 46) + '" height="4" rx="1" fill="#1d1d20"/>';
    },
    grille: function () { return '<rect x="256" y="46" width="7" height="30" rx="2" fill="#c7cad0"/>'; },
    roundlight: function (b) { return '<circle cx="' + b.hl[0] + '" cy="' + b.hl[1] + '" r="5.5" fill="#d9dce0" stroke="#7d8086" stroke-width="1"/>'; },
    ducktail: function (b, c) { return '<path d="M' + (b.x0 + 2) + ' 58L' + (b.x0 - 4) + ' 52L' + (b.x0 + 14) + ' 50Z" fill="' + c.dark + '"/>'; },
    popup: function () { return '<line x1="236" y1="66" x2="250" y2="67" stroke="#000" stroke-opacity=".35" stroke-width="1"/>'; },
    lip: function (b, c) { return '<path d="M' + (b.x0 + 4) + ' 56L' + (b.x0 - 2) + ' 52L' + (b.x0 + 18) + ' 52Z" fill="' + c.dark + '"/>'; },
    seam: function () { return '<line x1="150" y1="62" x2="150" y2="92" stroke="#000" stroke-opacity=".25"/>'; },
    whitewall: function () { return ''; }
  };

  var uid = 0;
  function svg(p, opts) {
    opts = opts || {};
    var t = T[p.toy.type] || T.sedan, id = 'toy' + (uid++);
    var c = { paint: p.toy.color, acc: p.toy.accent || '#f4f1e8', num: p.toy.num, dark: mix(p.toy.color, 'b', .45) };
    var bb = bounds(t.body), wb = bounds(t.win[0]);
    var w0 = t.w[0], w1 = t.w[1];
    var b = { x0: bb.x0, x1: bb.x1, top: bb.y0, bottom: bb.y1, belt: wb.y1, w0: w0[0], w1: w1[0], r0: w0[1], r1: w1[1], hl: t.hl, tl: t.tl };
    var tail = t.body.filter(function (q) { return q[0] < bb.x0 + 30; });
    b.tailTop = Math.min.apply(null, tail.map(function (q) { return q[1]; }));
    var body = rpoly(t.body), x = t.x || [], s = '';
    s += '<svg class="toy" viewBox="38 6 250 106" role="img" aria-label="' + p.model + '" xmlns="http://www.w3.org/2000/svg">';
    s += '<defs><linearGradient id="' + id + 'p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + mix(c.paint, 'w', .38) + '"/><stop offset=".42" stop-color="' + c.paint + '"/><stop offset="1" stop-color="' + mix(c.paint, 'b', .5) + '"/></linearGradient>';
    s += '<linearGradient id="' + id + 'g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b6a7a"/><stop offset="1" stop-color="#11161d"/></linearGradient>';
    s += '<linearGradient id="' + id + 'h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>';
    s += '<radialGradient id="' + id + 'w" cx=".38" cy=".35" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#b8bbc0"/><stop offset="1" stop-color="#585c62"/></radialGradient>';
    s += '<clipPath id="' + id + 'c"><path d="' + body + '"/></clipPath>';
    s += '<filter id="' + id + 's" x="-20%" y="-100%" width="140%" height="300%"><feGaussianBlur stdDeviation="2.6"/></filter></defs>';
    s += '<ellipse cx="' + (bb.x0 + bb.x1) / 2 + '" cy="' + (GROUND + 1) + '" rx="' + ((bb.x1 - bb.x0) / 2 + 6) + '" ry="4.5" fill="#000" opacity=".6" filter="url(#' + id + 's)"/>';
    s += '<g class="toy-body">';
    s += '<rect x="' + (w0[0] - 10) + '" y="' + (bb.y1 - 4) + '" width="' + (w1[0] - w0[0] + 20) + '" height="8" rx="2" fill="#8e9197"/>';
    if (x.indexOf('sidepipe') >= 0) s += TOP.sidepipe(b, c);
    s += '<path d="' + body + '" fill="url(#' + id + 'p)"/>';
    s += '<g clip-path="url(#' + id + 'c)">';
    x.forEach(function (k) { if (CLIP[k]) s += CLIP[k](b, c); });
    t.w.forEach(function (w) { s += '<circle cx="' + w[0] + '" cy="' + (GROUND - w[1]) + '" r="' + (w[1] + 3.5) + '" fill="#0c0c0e"/>'; });
    s += '<rect x="0" y="0" width="300" height="' + (b.belt + 2) + '" fill="url(#' + id + 'h)"/>';
    s += '<line x1="0" x2="300" y1="' + (b.belt + 4.5) + '" y2="' + (b.belt + 4.5) + '" stroke="#fff" stroke-opacity=".55" stroke-width="1.3"/>';
    s += '<rect x="0" y="' + (bb.y1 - 7) + '" width="300" height="9" fill="#000" opacity=".22"/>';
    (t.door || []).forEach(function (dx) { s += '<line x1="' + dx + '" x2="' + (dx - 1) + '" y1="' + (b.belt + 1) + '" y2="' + (bb.y1 - 6) + '" stroke="' + c.dark + '" stroke-width="1" opacity=".7"/>'; });
    s += '</g>';
    t.win.forEach(function (w, i) {
      var wp = rpoly(w), wbb = bounds(w);
      s += '<path d="' + wp + '" fill="url(#' + id + 'g)"/>';
      s += '<clipPath id="' + id + 'v' + i + '"><path d="' + wp + '"/></clipPath>';
      s += '<path clip-path="url(#' + id + 'v' + i + ')" d="M' + (wbb.x0 + (wbb.x1 - wbb.x0) * .35) + ' ' + wbb.y0 + 'l14 0l-22 ' + (wbb.y1 - wbb.y0) + 'l-10 0z" fill="#fff" opacity=".22"/>';
    });
    (t.pil || []).forEach(function (px) { s += '<rect x="' + (px - 2.5) + '" y="' + (wb.y0 - 2) + '" width="5" height="' + (wb.y1 - wb.y0 + 2) + '" fill="' + mix(c.paint, 'b', .2) + '"/>'; });
    if (t.hl) s += '<ellipse cx="' + t.hl[0] + '" cy="' + t.hl[1] + '" rx="3.2" ry="3.6" fill="#fff4cf"/>';
    if (t.tl) s += '<rect x="' + (t.tl[0] - 1.5) + '" y="' + (t.tl[1] - 3) + '" width="5" height="6" rx="1.5" fill="#d61f2a"/>';
    x.forEach(function (k) { if (TOP[k] && k !== 'sidepipe') s += TOP[k](b, c); });
    s += '<path d="' + body + '" fill="none" stroke="' + c.dark + '" stroke-width=".8" opacity=".6"/>';
    s += '<path class="toy-flame" d="M' + (bb.x0 + 2) + ' ' + (bb.y1 - 3) + 'l-16 -4l5 4l-9 3l12 1z" fill="#ffb21f" opacity="0"/>';
    s += '</g>';
    var ww = x.indexOf('whitewall') >= 0;
    t.w.forEach(function (w) {
      var cx = w[0], cy = GROUND - w[1], r = w[1];
      s += '<g class="toy-wheel" data-cx="' + cx + '" data-cy="' + cy + '">';
      s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#141416"/>';
      s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r - 1.6) + '" fill="none" stroke="#2c2c31" stroke-width="1.2"/>';
      if (ww) s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * .74) + '" fill="none" stroke="#f1efe8" stroke-width="' + (r * .14) + '"/>';
      s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * .58) + '" fill="url(#' + id + 'w)"/>';
      s += '<g class="toy-spokes">';
      for (var k = 0; k < 5; k++) {
        var a = k * Math.PI * 2 / 5 - Math.PI / 2;
        s += '<line x1="' + f(cx + Math.cos(a) * r * .18) + '" y1="' + f(cy + Math.sin(a) * r * .18) + '" x2="' + f(cx + Math.cos(a) * r * .52) + '" y2="' + f(cy + Math.sin(a) * r * .52) + '" stroke="#6e7278" stroke-width="' + f(r * .12) + '" stroke-linecap="round"/>';
      }
      s += '</g><circle cx="' + cx + '" cy="' + cy + '" r="' + (r * .17) + '" fill="#e8e9ec"/></g>';
    });
    return s + '</svg>';
  }
  return { svg: svg, types: T };
})();
