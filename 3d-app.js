/* ============================================================
   3D 건물 미리보기 — 견적왕 (샘플)
   Three.js + OrbitControls, 로컬 번들(vendor/)로 오프라인 동작
   ============================================================ */
(function () {
  "use strict";
  var T = window.THREE;
  if (T.ColorManagement) T.ColorManagement.legacyMode = false;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var stageEl = $("#stage3d");
  var canvasEl = $("#gl");
  var pinsEl = $("#pins");
  var loadingEl = $("#loading");

  if (!T || !T.OrbitControls) {
    if (loadingEl) loadingEl.innerHTML = '<div class="box"><span>3D 엔진을 불러오지 못했어요.<br>새로고침 해주세요.</span></div>';
    return;
  }

  /* ---------------------------------------------------------
     0. 기본 장면
     --------------------------------------------------------- */
  var scene = new T.Scene();
  scene.fog = new T.Fog(0x06101c, 62, 138);

  var camera = new T.PerspectiveCamera(38, 1, 0.1, 400);
  camera.position.set(19, 15, 22);

  /* 모바일(좁은 화면·터치 기기)은 해상도·안티앨리어싱을 낮춰 GPU 부하를 줄인다 */
  function isMobileViewport() {
    if (window.innerWidth <= 820) return true;
    try { return !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches); } catch (e) { return false; }
  }
  function targetPixelRatio() {
    var dpr = window.devicePixelRatio || 1;
    return isMobileViewport() ? Math.min(dpr, 1.25) : Math.min(dpr, 2);
  }
  var MOBILE_VIEW = isMobileViewport();

  var renderer;
  try {
    renderer = new T.WebGLRenderer({
      canvas: canvasEl,
      antialias: !MOBILE_VIEW,          // 모바일은 MSAA 끔 (픽셀 비율 상한과 함께 GPU 부하 절감)
      alpha: true,
      stencil: false,
      powerPreference: "high-performance"
    });
  } catch (e) {
    loadingEl.innerHTML = '<div class="box"><span>이 브라우저에서는 3D 화면을 열 수 없어요.</span></div>';
    return;
  }
  renderer.setPixelRatio(targetPixelRatio());
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.NoToneMapping;
  renderer.setClearColor(0x000000, 0);
  // 그림자 맵은 쓰지 않는다(접지 그림자는 정적 텍스처 평면) — 매 프레임 그림자 패스 방지
  if (renderer.shadowMap) { renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = false; }

  var controls = new T.OrbitControls(camera, canvasEl);
  controls.enableDamping = true;
  controls.dampingFactor = 0.062;
  controls.rotateSpeed = 0.62;
  controls.zoomSpeed = 0.9;
  controls.panSpeed = 0.6;
  controls.enablePan = false;
  controls.minDistance = 9;
  controls.maxDistance = 78;
  controls.minPolarAngle = 0.14;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.5;
  controls.target.set(0, 6, 0);

  /* 조명 */
  var hemi = new T.HemisphereLight(0xdff0ff, 0x33485c, 0.92);
  scene.add(hemi);
  var dlKey = new T.DirectionalLight(0xfff4e6, 1.15);
  dlKey.position.set(17, 26, 16);
  scene.add(dlKey);
  var dlFill = new T.DirectionalLight(0x9ad4ff, 0.45);
  dlFill.position.set(-20, 14, -12);
  scene.add(dlFill);
  var dlRim = new T.DirectionalLight(0xffb089, 0.38);
  dlRim.position.set(8, 7, -22);
  scene.add(dlRim);
  var amb = new T.AmbientLight(0xb8d4ea, 0.3);
  scene.add(amb);
  var lobbyLight = new T.PointLight(0xFFC27A, 0.7, 32, 2);
  lobbyLight.position.set(0, 2.4, 1.2);
  scene.add(lobbyLight);

  var BLD_LIGHT = {
    oneroom: { hemi: 0xFFEDD6, gnd: 0x41352A, hi: 1.02, key: 0xFFF1DA, ki: 1.28, fill: 0xFFD9A8, fi: 0.42, rim: 0xFFB07A, ri: 0.38, amb: 0xE8CFAF, ai: 0.34, pl: 0xFFC27A, pi: 0.75, plp: [0, 2.2, 1.0], fog: 0x140F0A },
    hotel:  { hemi: 0xCFE0F6, gnd: 0x232B36, hi: 0.95, key: 0xFFE7BC, ki: 1.25, fill: 0xA9C0DC, fi: 0.5, rim: 0xFFB054, ri: 0.6, amb: 0xA8BACE, ai: 0.34, pl: 0xFFBE72, pi: 2.1, plp: [0, 2.4, 1.0], fog: 0x05080D },
    office: { hemi: 0xD8ECFA, gnd: 0x2A3A49, hi: 0.8, key: 0xFFFFFF, ki: 1.0, fill: 0x8FD8FF, fi: 0.45, rim: 0xB9E8FF, ri: 0.28, amb: 0xB0C9DD, ai: 0.26, pl: 0x9FD8FF, pi: 0.75, plp: [0, 2.6, 1.0], fog: 0x061019 }
  };
  function applyBuildingLight(k) {
    var L = BLD_LIGHT[k] || BLD_LIGHT.oneroom;
    hemi.color.setHex(L.hemi); hemi.groundColor.setHex(L.gnd); hemi.intensity = L.hi;
    dlKey.color.setHex(L.key); dlKey.intensity = L.ki;
    dlFill.color.setHex(L.fill); dlFill.intensity = L.fi;
    dlRim.color.setHex(L.rim); dlRim.intensity = L.ri;
    amb.color.setHex(L.amb); amb.intensity = L.ai;
    lobbyLight.color.setHex(L.pl); lobbyLight.intensity = L.pi;
    lobbyLight.position.set(L.plp[0], L.plp[1], L.plp[2]);
    scene.fog.color.setHex(L.fog);
  }

  /* 바닥 격자 + 접지 그림자 */
  var grid = new T.GridHelper(90, 45, 0x3f7ba8, 0x18354e);
  grid.material.transparent = true;
  grid.material.opacity = 0.3;
  grid.position.y = -0.04;
  scene.add(grid);

  function radialShadowTexture() {
    var c = document.createElement("canvas");
    c.width = c.height = 256;
    var g = c.getContext("2d");
    var rg = g.createRadialGradient(128, 128, 6, 128, 128, 126);
    rg.addColorStop(0, "rgba(0,0,0,.62)");
    rg.addColorStop(0.55, "rgba(0,0,0,.30)");
    rg.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = rg;
    g.fillRect(0, 0, 256, 256);
    var tx = new T.CanvasTexture(c);
    tx.encoding = T.sRGBEncoding;
    return tx;
  }
  var shadowTex = radialShadowTexture();

  /* ---------------------------------------------------------
     1. 공통 건축 헬퍼
     --------------------------------------------------------- */
  var COL = {
    slab: 0x9DBBD4,
    slabSide: 0x7E9FBA,
    floorRoom: 0xE4EFF9,
    floorCorr: 0x6F8EA8,
    wall: 0xD3E3F0,
    wallSoft: 0xBAD0E3,
    struct: 0x93B2CB,
    glass: 0x7FD9FF,
    dark: 0x1B2A3A,
    metal: 0x9DB0C2,
    steel: 0x8698A9,
    wood: 0xB98F5E,
    white: 0xEDF4FA,
    fabric: 0x82A9C9,
    fabric2: 0x5C86A8,
    accent: 0xFF6A34,
    gold: 0xE8C58C,
    screen: 0x35C4FF,
    green: 0x4BE3A0,
    leaf: 0x49A97C,
    water: 0x66C4E8
  };

  var FH = 3.0; // 층 높이(기본)

  function roundedBox(w, h, d) {
    return new T.BoxGeometry(w, h, d);
  }

  function Ctx(parent, W, D) {
    this.g = new T.Group();
    this.W = W;
    this.D = D;
    this.mats = [];
    this.cache = new Map();
    this.geos = [];
    if (parent) parent.add(this.g);
    this.mat = function (color, opt) {
      var key = color + "|" + JSON.stringify(opt || {});
      if (this.cache.has(key)) return this.cache.get(key);
      var o = { color: color, roughness: 0.78, metalness: 0.06 };
      if (opt) for (var k in opt) o[k] = opt[k];
      var m = new T.MeshStandardMaterial(o);
      m.userData.baseOpacity = m.opacity;
      m.userData.baseTransparent = !!m.transparent;
      m.userData.baseDepthWrite = m.depthWrite;
      this.cache.set(key, m);
      this.mats.push(m);
      return m;
    };
    this.edgeMat = function (color, op) {
      return this.mat(color, { transparent: true, opacity: op == null ? 0.5 : op, roughness: 1, metalness: 0 });
    };
    this.box = function (w, h, d, x, y, z, color, opt) {
      var geo = roundedBox(w, h, d);
      this.geos.push(geo);
      var m = new T.Mesh(geo, this.mat(color, opt));
      m.position.set(x, y, z);
      this.g.add(m);
      return m;
    };
    this.lineBox = function (w, h, d, x, y, z, color, op) {
      var geo = new T.EdgesGeometry(new T.BoxGeometry(w, h, d));
      this.geos.push(geo);
      var lm = new T.LineBasicMaterial({ color: color, transparent: true, opacity: op == null ? 0.55 : op });
      lm.userData.baseOpacity = lm.opacity;
      lm.userData.baseTransparent = true;
      lm.userData.baseDepthWrite = true;
      this.mats.push(lm);
      var ln = new T.LineSegments(geo, lm);
      ln.position.set(x, y, z);
      this.g.add(ln);
      return ln;
    };
    this.cyl = function (rt, rb, h, seg, x, y, z, color, opt) {
      var geo = new T.CylinderGeometry(rt, rb, h, seg || 16);
      this.geos.push(geo);
      var m = new T.Mesh(geo, this.mat(color, opt));
      m.position.set(x, y, z);
      this.g.add(m);
      return m;
    };
    /** 유리 외벽 + 창틀 격자 */
    this.glass = function (w, h, x, y, z, rotY, cols, rows, op, mullionColor) {
      var geo = new T.PlaneGeometry(w, h);
      this.geos.push(geo);
      var gm = new T.MeshStandardMaterial({
        color: 0x9BDFFF, transparent: true, opacity: op == null ? 0.2 : op,
        roughness: 0.08, metalness: 0.25, side: T.DoubleSide, depthWrite: false,
        emissive: 0x0E3550, emissiveIntensity: 0.45
      });
      gm.userData.baseOpacity = gm.opacity;
      gm.userData.baseTransparent = true;
      gm.userData.baseDepthWrite = false;
      this.mats.push(gm);
      var mesh = new T.Mesh(geo, gm);
      mesh.position.set(x, y, z);
      mesh.rotation.y = rotY || 0;
      this.g.add(mesh);

      // 창틀
      cols = cols || Math.max(2, Math.round(w / 2.2));
      rows = rows || 1;
      var pts = [], i;
      for (i = 0; i <= cols; i++) {
        var px = -w / 2 + (w / cols) * i;
        pts.push(px, -h / 2, 0, px, h / 2, 0);
      }
      for (i = 0; i <= rows; i++) {
        var py = -h / 2 + (h / rows) * i;
        pts.push(-w / 2, py, 0, w / 2, py, 0);
      }
      var lg = new T.BufferGeometry();
      lg.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
      this.geos.push(lg);
      var lm = new T.LineBasicMaterial({ color: mullionColor || 0xBFEFFF, transparent: true, opacity: 0.55 });
      lm.userData.baseOpacity = lm.opacity;
      lm.userData.baseTransparent = true;
      lm.userData.baseDepthWrite = true;
      this.mats.push(lm);
      var gridLines = new T.LineSegments(lg, lm);
      gridLines.position.set(x, y, z);
      gridLines.rotation.y = rotY || 0;
      this.g.add(gridLines);
      return mesh;
    };
    /** 천장·복도 조명 띠 */
    this.lightStrip = function (w, d, x, y, z, color) {
      var m = this.box(w, 0.045, d, x, y, z, color || 0x9FE9FF, { emissive: color || 0x9FE9FF, emissiveIntensity: 1.1, roughness: 0.4 });
      return m;
    };
    /** 반짝이는 신호 구체(와이파이 AP 표시) */
    this.signal = function (x, y, z, color, r) {
      var geo = new T.SphereGeometry(r || 0.14, 14, 12);
      this.geos.push(geo);
      var m = new T.MeshBasicMaterial({ color: color || 0x63E1FF, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false });
      var mesh = new T.Mesh(geo, m);
      mesh.position.set(x, y, z);
      mesh.userData.keep = true;
      this.g.add(mesh);
      this._signals = this._signals || [];
      this._signals.push({ mesh: mesh, base: r || 0.14, phase: Math.random() * Math.PI * 2 });
      return mesh;
    };
  }

  function floorLabel(text) {
    var pad = 18, fs = 32;
    var c = document.createElement("canvas");
    var g = c.getContext("2d");
    g.font = "700 " + fs + 'px "Pretendard Local", Pretendard, sans-serif';
    var tw = Math.ceil(g.measureText(text).width);
    var w = tw + pad * 2, h = 64;
    c.width = w; c.height = h;
    g = c.getContext("2d");
    g.font = "700 " + fs + 'px "Pretendard Local", Pretendard, sans-serif';
    g.textBaseline = "middle";
    var r = 14;
    g.beginPath();
    g.moveTo(r, 2); g.lineTo(w - r, 2); g.quadraticCurveTo(w - 2, 2, w - 2, r);
    g.lineTo(w - 2, h - r); g.quadraticCurveTo(w - 2, h - 2, w - r, h - 2);
    g.lineTo(r, h - 2); g.quadraticCurveTo(2, h - 2, 2, h - r);
    g.lineTo(2, r); g.quadraticCurveTo(2, 2, r, 2); g.closePath();
    g.fillStyle = "rgba(5,14,26,.82)"; g.fill();
    g.strokeStyle = "rgba(122,214,255,.55)"; g.lineWidth = 2; g.stroke();
    g.fillStyle = "#DDF1FF"; g.fillText(text, pad, h / 2 + 1);
    var tex = new T.CanvasTexture(c);
    tex.encoding = T.sRGBEncoding;
    var mat = new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false });
    var sp = new T.Sprite(mat);
    var hh = 0.62;
    sp.scale.set((w / h) * hh, hh, 1);
    sp.userData.dispose = function () { tex.dispose(); mat.dispose(); };
    return sp;
  }

  /* --- 가구/장비 컴포넌트 --- */
  function bed(ctx, x, z, w, d, ry, blanketColor) {
    var g = ctx.g;
    var grp = new T.Group(); grp.position.set(x, 0, z); grp.rotation.y = ry || 0; g.add(grp);
    function bx(w2, h2, d2, px, py, pz, color, opt) {
      var geo = new T.BoxGeometry(w2, h2, d2); ctx.geos.push(geo);
      var m = new T.Mesh(geo, ctx.mat(color, opt)); m.position.set(px, py, pz); grp.add(m); return m;
    }
    bx(w, 0.22, d, 0, 0.42, 0, COL.wood);                    // 침대 틀
    bx(w * 0.96, 0.26, d * 0.97, 0, 0.64, 0, COL.white);     // 매트리스
    bx(w * 0.95, 0.16, d * 0.46, 0, 0.85, d * 0.22, blanketColor || 0x6E9BC4); // 이불
    bx(w * 0.42, 0.13, d * 0.15, -w * 0.22, 0.82, -d * 0.32, 0xFFFFFF);       // 베개1
    bx(w * 0.42, 0.13, d * 0.15, w * 0.22, 0.82, -d * 0.32, 0xFFFFFF);        // 베개2
    bx(w * 1.04, 0.55, 0.08, 0, 0.62, -d / 2 - 0.02, COL.wood);              // 머리판
    return grp;
  }

  function tv(ctx, x, y, z, w, h, ry) {
    var grp = new T.Group(); grp.position.set(x, y, z); grp.rotation.y = ry || 0; ctx.g.add(grp);
    function bx(w2, h2, d2, px, py, pz, color, opt) {
      var geo = new T.BoxGeometry(w2, h2, d2); ctx.geos.push(geo);
      var m = new T.Mesh(geo, ctx.mat(color, opt)); m.position.set(px, py, pz); grp.add(m); return m;
    }
    bx(w, h, 0.07, 0, 0, 0, COL.dark);
    bx(w * 0.94, h * 0.88, 0.02, 0, 0, 0.045, COL.screen, { emissive: COL.screen, emissiveIntensity: 0.95, roughness: 0.3 });
    return grp;
  }

  function deskUnit(ctx, x, z, ry, withMonitor, seatColor) {
    var grp = new T.Group(); grp.position.set(x, 0, z); grp.rotation.y = ry || 0; ctx.g.add(grp);
    function bx(w, h, d, px, py, pz, color, opt) {
      var geo = new T.BoxGeometry(w, h, d); ctx.geos.push(geo);
      var m = new T.Mesh(geo, ctx.mat(color, opt)); m.position.set(px, py, pz); grp.add(m); return m;
    }
    bx(1.5, 0.06, 0.72, 0, 0.74, 0, COL.white);        // 상판
    bx(0.05, 0.72, 0.05, -0.68, 0.37, -0.3, COL.steel);
    bx(0.05, 0.72, 0.05, 0.68, 0.37, -0.3, COL.steel);
    bx(0.05, 0.72, 0.05, -0.68, 0.37, 0.3, COL.steel);
    bx(0.05, 0.72, 0.05, 0.68, 0.37, 0.3, COL.steel);
    if (withMonitor !== false) {
      bx(0.62, 0.38, 0.03, 0, 1.03, -0.18, COL.dark);
      bx(0.57, 0.33, 0.015, 0, 1.03, -0.157, 0x2BD0FF, { emissive: 0x2BD0FF, emissiveIntensity: 0.9, roughness: 0.3 });
      bx(0.16, 0.14, 0.14, 0, 0.84, -0.18, COL.dark);
      bx(0.42, 0.03, 0.2, 0, 0.78, -0.05, 0x2A3846);   // 키보드
    }
    // 의자
    bx(0.44, 0.07, 0.44, 0, 0.45, 0.52, seatColor || 0x2C3E50);
    bx(0.44, 0.42, 0.07, 0, 0.68, 0.73, seatColor || 0x2C3E50);
    bx(0.06, 0.42, 0.06, 0, 0.22, 0.52, COL.steel);
    return grp;
  }

  function chair(ctx, x, z, ry, color) {
    var grp = new T.Group(); grp.position.set(x, 0, z); grp.rotation.y = ry || 0; ctx.g.add(grp);
    function bx(w, h, d, px, py, pz, c) {
      var geo = new T.BoxGeometry(w, h, d); ctx.geos.push(geo);
      var m = new T.Mesh(geo, ctx.mat(c)); m.position.set(px, py, pz); grp.add(m);
    }
    bx(0.44, 0.07, 0.44, 0, 0.44, 0, color || 0x2C3E50);
    bx(0.44, 0.4, 0.06, 0, 0.66, -0.2, color || 0x2C3E50);
    bx(0.06, 0.4, 0.06, 0, 0.22, 0, COL.steel);
  }

  function plant(ctx, x, z, s) {
    s = s || 1;
    ctx.cyl(0.2 * s, 0.16 * s, 0.34 * s, 12, x, 0.17 * s, z, 0xC7B49A);
    ctx.cyl(0.02 * s, 0.02 * s, 0.4 * s, 6, x, 0.5 * s, z, 0x5C7A55);
    var leaf = new T.IcosahedronGeometry(0.24 * s, 0);
    ctx.geos.push(leaf);
    [[0, 0.72, 0], [0.16, 0.6, 0.1], [-0.14, 0.62, -0.08], [0.05, 0.86, -0.05]].forEach(function (p, i) {
      var m = new T.Mesh(leaf, ctx.mat(i === 3 ? 0x5FBF86 : COL.leaf, { roughness: 1 }));
      m.position.set(x + p[0] * s, p[1] * s, z + p[2] * s);
      m.scale.setScalar((i === 3 ? 0.72 : 1) * (0.8 + 0.2 * (i % 2)));
      ctx.g.add(m);
    });
  }

  function sofa(ctx, x, z, w, ry) {
    var grp = new T.Group(); grp.position.set(x, 0, z); grp.rotation.y = ry || 0; ctx.g.add(grp);
    function bx(w2, h2, d2, px, py, pz, color) {
      var geo = new T.BoxGeometry(w2, h2, d2); ctx.geos.push(geo);
      var m = new T.Mesh(geo, ctx.mat(color)); m.position.set(px, py, pz); grp.add(m);
    }
    bx(w, 0.34, 0.86, 0, 0.3, 0, 0x33506B);
    bx(w * 0.94, 0.16, 0.78, 0, 0.52, 0.01, 0x4C6E8D);
    bx(w, 0.5, 0.16, 0, 0.58, -0.36, 0x33506B);
    bx(0.14, 0.4, 0.86, -w / 2 + 0.07, 0.48, 0, 0x2C4761);
    bx(0.14, 0.4, 0.86, w / 2 - 0.07, 0.48, 0, 0x2C4761);
  }

  function serverRack(ctx, x, z, ry, h) {
    h = h || 1.9;
    var grp = new T.Group(); grp.position.set(x, 0, z); grp.rotation.y = ry || 0; ctx.g.add(grp);
    function bx(w, h2, d, px, py, pz, color, opt) {
      var geo = new T.BoxGeometry(w, h2, d); ctx.geos.push(geo);
      var m = new T.Mesh(geo, ctx.mat(color, opt)); m.position.set(px, py, pz); grp.add(m); return m;
    }
    bx(0.82, h, 0.95, 0, h / 2 + 0.03, 0, 0x18242F, { roughness: 0.5, metalness: 0.35 });
    bx(0.72, h * 0.86, 0.02, 0, h / 2 + 0.03, 0.485, 0x0B131B);
    for (var i = 0; i < 7; i++) {
      bx(0.06, 0.03, 0.02, -0.24, 0.2 + i * (h * 0.12), 0.5, i % 3 === 0 ? 0x63F2B7 : 0x2BD0FF,
        { emissive: i % 3 === 0 ? 0x63F2B7 : 0x2BD0FF, emissiveIntensity: 1.4, roughness: 0.4 });
    }
    return grp;
  }

  function cctv(ctx, x, y, z, ry) {
    var grp = new T.Group(); grp.position.set(x, y, z); grp.rotation.y = ry || 0; ctx.g.add(grp);
    function bx(w, h, d, px, py, pz, color) {
      var geo = new T.BoxGeometry(w, h, d); ctx.geos.push(geo);
      var m = new T.Mesh(geo, ctx.mat(color)); m.position.set(px, py, pz); grp.add(m);
    }
    bx(0.06, 0.06, 0.34, 0, 0, 0, COL.steel);
    bx(0.18, 0.18, 0.42, 0, -0.06, 0.3, 0xF2F7FC);
    bx(0.12, 0.12, 0.03, 0, -0.06, 0.52, 0x0B2B3D, { emissive: 0x1E8DBB, emissiveIntensity: 0.6 });
  }

  function car(ctx, x, z, color, ry) {
    var grp = new T.Group(); grp.position.set(x, 0, z); grp.rotation.y = ry || 0; ctx.g.add(grp);
    function bx(w, h, d, px, py, pz, c, opt) {
      var geo = new T.BoxGeometry(w, h, d); ctx.geos.push(geo);
      var m = new T.Mesh(geo, ctx.mat(c, opt)); m.position.set(px, py, pz); grp.add(m);
    }
    bx(1.82, 0.52, 3.9, 0, 0.52, 0, color);
    bx(1.62, 0.44, 2.0, 0, 0.98, -0.15, 0x22303E, { roughness: 0.3, metalness: 0.4 });
    bx(1.66, 0.12, 3.6, 0, 0.34, 0, 0x111A24);
    var wheel = new T.CylinderGeometry(0.3, 0.3, 0.2, 14);
    ctx.geos.push(wheel);
    [[-0.86, 1.3], [0.86, 1.3], [-0.86, -1.3], [0.86, -1.3]].forEach(function (p) {
      var m = new T.Mesh(wheel, ctx.mat(0x0C1219, { roughness: 0.9 }));
      m.rotation.z = Math.PI / 2;
      m.position.set(p[0], 0.3, p[1]);
      grp.add(m);
    });
    return grp;
  }

  function wifiAp(ctx, x, y, z) {
    ctx.cyl(0.2, 0.2, 0.05, 18, x, y, z, 0xF3F9FF);
    ctx.signal(x, y - 0.13, z, 0x6FE6FF, 0.1);
    return new T.Vector3(x, y, z);
  }

  function stairCore(ctx, w, h, d, x, z) {
    ctx.box(w, h, d, x, h / 2, z, COL.wallSoft);
    ctx.box(w, 0.06, d, x, h + 0.03, z, COL.slab);
    // 계단 라인
    var geo = new T.BufferGeometry();
    var pts = [];
    var steps = 8, sh = h * 0.82 / steps, sw = w * 0.62;
    for (var i = 0; i < steps; i++) {
      var yy = 0.12 + i * sh;
      pts.push(x - sw / 2, yy, z + d / 2 - 0.15, x + sw / 2, yy, z + d / 2 - 0.15);
    }
    geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
    ctx.geos.push(geo);
    var lm = new T.LineBasicMaterial({ color: 0x7FB4D6, transparent: true, opacity: 0.5 });
    lm.userData.baseOpacity = 0.5; lm.userData.baseTransparent = true; lm.userData.baseDepthWrite = true;
    ctx.mats.push(lm);
    ctx.g.add(new T.LineSegments(geo, lm));
  }


  /* 같은 재질의 정적 메시를 하나로 합쳐 그리기 호출을 줄인다 (모바일 성능) */
  function mergeCtx(ctx) {
    if (!T.BufferGeometryUtils || !ctx || ctx._merged) return;
    ctx._merged = true;
    ctx.g.updateMatrixWorld(true);
    var inv = new T.Matrix4().copy(ctx.g.matrixWorld).invert();
    var buckets = new Map();
    var victims = [];
    ctx.g.traverse(function (o) {
      if (!o.isMesh || o.userData.keep || o.isSprite) return;
      if (!o.geometry || !o.geometry.attributes || !o.geometry.attributes.position) return;
      var mat = o.material;
      if (Array.isArray(mat)) return;
      var m4 = new T.Matrix4().multiplyMatrices(inv, o.matrixWorld);
      var geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      geo.applyMatrix4(m4);
      if (!buckets.has(mat)) buckets.set(mat, []);
      buckets.get(mat).push(geo);
      victims.push(o);
    });
    victims.forEach(function (o) {
      if (o.parent) o.parent.remove(o);
      // 병합 후 원본 메시의 지오메트리는 장면에서 빠지므로 여기서 정리(전환 시 누수 방지)
      if (o.geometry) o.geometry.dispose();
    });
    buckets.forEach(function (geos, mat) {
      var merged = geos.length === 1 ? geos[0] : T.BufferGeometryUtils.mergeBufferGeometries(geos, false);
      if (!merged) return;
      var mesh = new T.Mesh(merged, mat);
      mesh.frustumCulled = true;
      ctx.g.add(mesh);
      if (geos.length > 1) geos.forEach(function (g) { g.dispose(); });
    });
  }

  /* ---------------------------------------------------------
     2. 건물 정의
     --------------------------------------------------------- */
  var ICON = {
    plug: '<path d="M9 2.5v4M15 2.5v4M6.5 6.5h11v3.2a5.5 5.5 0 0 1-11 0V6.5Z"/><path d="M12 15.2v6.3"/>',
    wifi: '<path d="M4.5 10.2a11 11 0 0 1 15 0M7.6 13.6a7 7 0 0 1 8.8 0"/><circle cx="12" cy="18.4" r="1.3"/>',
    tv: '<rect x="3" y="4.5" width="18" height="12" rx="1.6"/><path d="M9 20h6M12 16.5V20"/>',
    cable: '<path d="M4 18c3.5 0 4-6 8-6s4.5 6 8 6"/><circle cx="4" cy="18" r="1.4"/><circle cx="20" cy="18" r="1.4"/><path d="M4 6h16"/>',
    camera: '<path d="M3.5 8.5h11l3-2v11l-3-2h-11z"/><circle cx="9" cy="13" r="2.4"/>',
    server: '<rect x="4" y="3" width="16" height="7" rx="1.4"/><rect x="4" y="14" width="16" height="7" rx="1.4"/><path d="M7.5 6.5h.01M7.5 17.5h.01"/>',
    desk: '<path d="M3 9h18M5 9v11M19 9v11M8 9V6h8v3"/><rect x="9" y="3" width="6" height="3" rx="0.6"/>',
    phone: '<rect x="3" y="4" width="12" height="16" rx="2"/><path d="M15 9h6v11h-6z"/><path d="M7 8h4M7 12h4"/>',
    bed: '<path d="M3 18V8M3 12h18v6M21 18v-4"/><path d="M7 12V9.5h4V12"/>',
    meeting: '<path d="M3 8h18M5 8v11M19 8v11"/><ellipse cx="12" cy="14" rx="6" ry="3"/>',
    gate: '<path d="M4 20V6a2 2 0 0 1 2-2h3M20 20V6a2 2 0 0 0-2-2h-3"/><path d="M9 12h6M12 9v6"/>',
    parking: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M10 17V7h3.2a3 3 0 0 1 0 6H10"/>'
  };

  function iconSvg(name) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + (ICON[name] || ICON.plug) + "</svg>";
  }

  var BUILDINGS = {
    oneroom: {
      name: "원룸·고시원",
      nameSub: "필로티 주차 + 호실 8개",
      meta: ["지상 4층", "호실 8개", "3사 회선"],
      floors: 4,
      fh: 3.0,
      view: { pos: [19, 13.6, 21], target: [0, 5.9, 0] },
      floorNames: ["1층 주차·입구", "2층 호실", "3층 호실", "4층 호실"],
      info: {
        title: "원룸·고시원",
        sub: "1층은 필로티 주차, 2~4층은 호실 8개. 복도 천장으로 선이 지나가 방을 뜯지 않습니다.",
        pts: ["<b>호실 8개</b> · 3사(SK·KT·LG) 회선", "인터넷 1회선으로 <b>TV 8대</b>까지", "단자함·CCTV까지 <b>한 번에</b> 시공"],
        tags: ["4층", "8호실", "필로티 주차"],
        kicker: "건물 안내"
      },
      pins: [
        {
          id: "terminal", floor: 1, at: [-5.85, 1.45, 4.32], side: "l", icon: "plug",
          title: "단자함·광선", kicker: "통신 단자", sub: "건물로 들어오는 인터넷 선이 처음 도착하는 곳",
          pts: ["SK·KT·LG <b>3사 광케이블</b>을 한 함에 모아 각 호실로 나눕니다.", "정전에 대비한 <b>보조 배터리</b>까지 함께 넣어요.", "열쇠로 잠그는 <b>전용 함체</b>라 밖에서 건드릴 수 없습니다."],
          tags: ["3사 회선", "분배", "잠금 함체"]
        },
        {
          id: "roomtv", floor: 3, at: [4.35, 1.6, 2.6], side: "r", icon: "tv",
          title: "호실 인터넷·TV", kicker: "호실", sub: "방마다 인터넷 랜선 1개 + TV 1대",
          pts: ["방마다 <b>랜선 포트 1개</b>를 기본으로 넣습니다.", "인터넷 1회선에 <b>TV 8대</b>까지 연결돼요.", "세입자가 이사 오면 <b>바로 개통</b>되도록 처리합니다."],
          tags: ["호실 랜", "TV", "바로 개통"]
        },
        {
          id: "corridor", floor: 2, at: [0.4, 1.5, 0.1], side: "r", icon: "cable",
          title: "복도 배선", kicker: "배선", sub: "복도 천장으로 각 호실 선을 깔아요",
          pts: ["방 안을 뜯지 않고 <b>복도 천장</b>으로만 선을 보냅니다.", "호실을 추가하거나 옮겨도 <b>복도에서 바로</b> 연결.", "선 정리까지 해서 <b>깔끔하게</b> 마무리합니다."],
          tags: ["복도 배선", "깔끔 시공"]
        },
        {
          id: "wifi", floor: 3, at: [-3.05, 2.42, 0], side: "l", icon: "wifi",
          title: "공용 와이파이", kicker: "공용", sub: "복도 중앙 공유기 1대로 층 전체가 잡혀요",
          pts: ["방마다 공유기를 두지 않아도 <b>층 전체</b>가 잡힙니다.", "세입자 문의가 줄어드는 <b>공용 와이파이</b>.", "필요하면 호실별 <b>전용 회선</b>도 따로 드립니다."],
          tags: ["공용 Wi-Fi", "층 단위"]
        },
        {
          id: "cctv", floor: 1, at: [-3.0, 2.55, 4.55], side: "r", icon: "camera",
          title: "입구 CCTV", kicker: "CCTV", sub: "현관·주차장을 휴대폰으로 확인",
          pts: ["CCTV 영상도 <b>같은 인터넷 회선</b>으로 보냅니다.", "휴대폰 앱으로 <b>언제든 확인</b>.", "녹화는 <b>건물 안 저장장치</b>에 보관합니다."],
          tags: ["CCTV", "원격 확인"]
        }
      ],
      build: buildOneroom
    },

    hotel: {
      name: "호텔·모텔",
      nameSub: "로비 + 객실 12실",
      meta: ["지상 4층", "객실 12실", "장비실·주차"],
      floors: 4,
      fh: 3.1,
      view: { pos: [20, 14.4, 22], target: [0, 6.4, 0] },
      floorNames: ["1층 로비·장비실", "2층 객실", "3층 객실", "4층 객실"],
      info: {
        title: "호텔·모텔",
        sub: "1층 로비·프런트·장비실, 2~4층은 객실 12실. 객실마다 TV와 와이파이를 따로 챙깁니다.",
        pts: ["객실 <b>12실</b> · 객실별 TV·와이파이", "로비·주차장 <b>CCTV</b>까지 한 회선", "프런트 <b>대표번호·키폰</b> 함께"],
        tags: ["4층", "객실 12", "주차장"],
        kicker: "건물 안내"
      },
      pins: [
        {
          id: "server", floor: 1, at: [-5.15, 1.4, 3.85], side: "l", icon: "server",
          title: "메인 장비실", kicker: "장비실", sub: "호텔 전체 인터넷·TV·CCTV를 한 곳에서",
          pts: ["객실·로비·CCTV 회선을 <b>한 장비실</b>에서 관리합니다.", "3사 회선 + <b>예비 회선</b>으로 끊김에 대비.", "문제가 생기면 <b>원격으로 먼저</b> 확인합니다."],
          tags: ["메인 장비", "예비 회선"]
        },
        {
          id: "front", floor: 1, at: [-3.9, 1.55, 1.0], side: "l", icon: "phone",
          title: "프런트·카운터", kicker: "프런트", sub: "예약·결제·전화를 한 자리에서",
          pts: ["예약 PC·<b>POS·카드단말기(체크기)</b>·<b>키폰 대표번호</b>를 프런트에 모읍니다.", "무인 체크인 <b>키오스크</b>까지 같은 회선으로 연결.", "결제선은 <b>따로</b> 나눠 카드 결제가 끊기지 않게 합니다."],
          tags: ["POS·체크기", "키오스크", "대표번호"]
        },
        {
          id: "roomtv", floor: 3, at: [4.3, 1.75, 4.45], side: "r", icon: "tv",
          title: "객실 TV·OTT", kicker: "객실", sub: "객실 큰 TV로 OTT까지",
          pts: ["객실 TV에 <b>OTT(넷플릭스 등)</b>를 연결합니다.", "객실마다 <b>채널·안내 화면</b>을 맞춰 드려요.", "TV·인터넷 요금을 <b>한 장</b>으로 정리합니다."],
          tags: ["객실 TV", "OTT"]
        },
        {
          id: "wifi", floor: 2, at: [4.4, 2.62, -2.9], side: "r", icon: "wifi",
          title: "객실 와이파이", kicker: "객실 Wi-Fi", sub: "객실 천장 AP로 방 안까지 빵빵",
          pts: ["문 닫으면 끊기는 공유기 대신 <b>천장형 AP</b>.", "객실마다 <b>전용 와이파이</b> 이름도 만들 수 있어요.", "투숙객이 몰리는 시간에도 <b>느려지지 않게</b> 설계합니다."],
          tags: ["객실 Wi-Fi", "천장 AP"]
        },
        {
          id: "cctv", floor: 1, at: [-3.3, 2.5, 7.2], side: "l", icon: "camera",
          title: "주차장 CCTV", kicker: "CCTV", sub: "주차장·출입구를 한눈에",
          pts: ["외부 주차장 CCTV를 <b>프런트 화면</b>에서 확인합니다.", "영상도 <b>같은 회선</b>으로 보내 별도 요금이 없어요.", "필요하면 <b>객실 TV 채널</b>로도 연결합니다."],
          tags: ["주차장", "CCTV"]
        }
      ],
      build: buildHotel
    },

    office: {
      name: "사무실·기업",
      nameSub: "로비 + 오픈 오피스·전산실",
      meta: ["지상 3층", "오픈 오피스", "전산실·방화벽"],
      floors: 3,
      fh: 3.3,
      view: { pos: [21, 15.2, 24], target: [0, 5.6, 0] },
      floorNames: ["1층 로비·출입", "2층 오픈 오피스", "3층 오피스·전산실"],
      info: {
        title: "사무실·기업",
        sub: "1층 로비·출입게이트, 2층 오픈 오피스·회의실, 3층 전산실. 직원 수에 맞춘 기업용 회선.",
        pts: ["직원 자리마다 <b>랜선 + 전원</b>", "회의실·전산실 <b>전용 네트워크</b>", "대표번호·CCTV까지 <b>한 번에</b>"],
        tags: ["3층", "오피스", "전산실"],
        kicker: "건물 안내"
      },
      pins: [
        {
          id: "server", floor: 3, at: [5.7, 1.5, -3.3], side: "r", icon: "server",
          title: "서버실·방화벽", kicker: "전산실", sub: "회사 인터넷의 관문",
          pts: ["방화벽·VPN으로 <b>외부 침입</b>을 막습니다.", "직원 수에 맞춘 <b>기업용 회선</b> + 예비 회선.", "서버·NAS·CCTV를 <b>한 네트워크</b>로 묶어요."],
          tags: ["방화벽", "기업 회선"]
        },
        {
          id: "desk", floor: 2, at: [1.6, 1.15, 1.8], side: "l", icon: "desk",
          title: "직원 자리 랜선", kicker: "오피스", sub: "자리마다 랜선 + 전원",
          pts: ["직원 자리마다 <b>랜선 포트</b>를 기본으로 넣습니다.", "20~30명이 동시에 써도 <b>속도가 유지</b>돼요.", "자리를 옮겨도 <b>패치만 바꿔</b> 바로 사용합니다."],
          tags: ["자리 랜", "기업용"]
        },
        {
          id: "meeting", floor: 2, at: [-4.4, 2.15, 2.6], side: "l", icon: "meeting",
          title: "회의실 와이파이", kicker: "회의실", sub: "유리벽 회의실 전용 와이파이",
          pts: ["회의실 전용 <b>AP</b>로 화상회의 끊김을 막습니다.", "회의실 TV·화상장비는 <b>유선</b>으로 연결.", "방문객용 <b>손님 와이파이</b>도 따로 드려요."],
          tags: ["회의실", "화상회의"]
        },
        {
          id: "phone", floor: 1, at: [2.4, 1.6, 2.0], side: "r", icon: "phone",
          title: "대표번호·키폰", kicker: "대표번호", sub: "대표번호 1개로 모든 내선",
          pts: ["대표번호 하나로 <b>내선 연결</b>이 됩니다.", "상담 전화를 <b>놓치지 않게</b> 돌려받기.", "인터넷과 <b>함께 신청</b>하면 설치 1회로 끝나요."],
          tags: ["대표번호", "키폰"]
        },
        {
          id: "cctv", floor: 1, at: [-7.9, 2.7, 4.9], side: "l", icon: "gate",
          title: "출입문 CCTV", kicker: "출입", sub: "출입게이트·CCTV를 한 화면에",
          pts: ["출입 기록과 CCTV 영상을 <b>같은 화면</b>에서 봅니다.", "직원 출입·방문객이 <b>자동 기록</b>.", "필요한 곳만 <b>골라서</b> 설치합니다."],
          tags: ["출입", "CCTV"]
        }
      ],
      build: buildOffice
    }
  };

  /* ---------------------------------------------------------
     3. 건물별 색감 팔레트 / 공통 집기
     --------------------------------------------------------- */
  var PAL = {
    oneroom: {
      wall: 0xE5D5C0, wallDark: 0xD6C0A4, brick: 0xB86B4B, brickDark: 0x9E5740,
      trim: 0xF3E9DB, wood: 0xC99A6B, woodDark: 0x9C7346, corridor: 0xD4C4AE,
      roof: 0x8B7B72, light: 0xFFD48A, asphalt: 0x3B424D, line: 0xEDF1F5,
      door: 0x8B5E3C, white: 0xF8F3EB, glass: 0xBFD9E4, mullion: 0xC9A98A
    },
    hotel: {
      wall: 0x2B3340, wall2: 0x3A4352, gold: 0xE6A23C, goldLight: 0xFFC978,
      carpet: 0x7A4E57, corridor: 0x3B4451, roof: 0x1E2530, glass: 0x8FC6D8,
      light: 0xFFC98A, door: 0x4A3A32, linen: 0xF3EAD9, marble: 0x4A5361
    },
    office: {
      frame: 0x5A6E84, frameDark: 0x36475A, glass: 0x5FBCE5, floor: 0x9AADBE,
      corridor: 0x879CAC, wall: 0x7A8FA3, light: 0xE8F7FF, teal: 0x3FA9A0,
      dark: 0x2A3947, white: 0xF4F8FC, metal: 0x93A5B6
    }
  };

  var WIRE = { fiber: 0xFF9A5A, lan: 0x63DFFF, tv: 0xF0C674, cctv: 0x63F2A8 };

  function grp(ctx, x, y, z, ry) {
    var g = new T.Group();
    g.position.set(x, y || 0, z || 0);
    if (ry) g.rotation.y = ry;
    ctx.g.add(g);
    return g;
  }
  function gb(ctx, g, w, h, d, px, py, pz, color, opt) {
    var geo = new T.BoxGeometry(w, h, d);
    ctx.geos.push(geo);
    var m = new T.Mesh(geo, ctx.mat(color, opt));
    m.position.set(px, py, pz);
    g.add(m);
    return m;
  }
  function gcyl(ctx, g, rt, rb, h, seg, px, py, pz, color, opt, rx) {
    var geo = new T.CylinderGeometry(rt, rb, h, seg || 14);
    ctx.geos.push(geo);
    var m = new T.Mesh(geo, ctx.mat(color, opt));
    m.position.set(px, py, pz);
    if (rx) m.rotation.x = rx;
    g.add(m);
    return m;
  }

  /* 글자 간판 (캔버스 텍스처) */
  function textSign(text, w, h, color, bg, opt) {
    opt = opt || {};
    var c = document.createElement("canvas");
    c.width = 640; c.height = 160;
    var g = c.getContext("2d");
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, 640, 160); }
    g.font = "800 " + (opt.size || 92) + 'px "Pretendard Local", Pretendard, sans-serif';
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = color;
    g.fillText(text, 320, 84);
    var tex = new T.CanvasTexture(c);
    tex.encoding = T.sRGBEncoding;
    tex.anisotropy = 4;
    var mat = new T.MeshBasicMaterial({ map: tex, transparent: !bg, side: T.DoubleSide });
    var mesh = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    mesh.userData.keep = true;
    mesh.userData.dispose = function () { tex.dispose(); mat.dispose(); };
    return mesh;
  }

  /* 창문 (벽에 붙는 발광 유리) */
  function windowPanel(ctx, w, h, x, y, z, ry, glass, frame, glow, gi) {
    var g = grp(ctx, x, y, z, ry || 0);
    gb(ctx, g, w + 0.16, h + 0.16, 0.06, 0, 0, 0, frame);
    gb(ctx, g, w, h, 0.04, 0, 0, 0.05, glass, glow ? { emissive: glow, emissiveIntensity: gi == null ? 0.5 : gi, roughness: 0.25 } : { roughness: 0.25 });
    return g;
  }

  /* 옷장 */
  function wardrobe(ctx, x, z, ry, color, w, h, d) {
    w = w || 0.62; h = h || 2.05; d = d || 1.1;
    var g = grp(ctx, x, 0, z, ry || 0);
    gb(ctx, g, w, h, d, 0, h / 2 + 0.04, 0, color || 0xF3E9DB);
    gb(ctx, g, 0.03, h - 0.1, 0.02, w / 2 + 0.005, h / 2 + 0.04, d * 0.25, 0x9AA3A9);
    gb(ctx, g, 0.03, h - 0.1, 0.02, w / 2 + 0.005, h / 2 + 0.04, -d * 0.25, 0x9AA3A9);
    gb(ctx, g, 0.05, 0.24, 0.04, w / 2 + 0.03, h * 0.62, d * 0.06, 0xC9C2B6);
    return g;
  }

  /* 냉장고 (투도어) */
  function fridge(ctx, x, z, ry, color) {
    var g = grp(ctx, x, 0, z, ry || 0);
    color = color || 0xF2F4F5;
    gb(ctx, g, 0.64, 1.74, 0.64, 0, 0.91, 0, color);
    gb(ctx, g, 0.66, 0.02, 0.66, 0, 1.28, 0, 0xA9B3BA);
    gb(ctx, g, 0.02, 0.44, 0.02, 0.31, 1.5, 0.28, 0x8B969E);
    gb(ctx, g, 0.02, 0.6, 0.02, 0.31, 0.98, 0.28, 0x8B969E);
    gb(ctx, g, 0.36, 0.05, 0.02, 0, 1.5, 0.33, 0x3E4A54, { emissive: 0x6FE6FF, emissiveIntensity: 0.5 });
    return g;
  }

  /* 드럼세탁기 */
  function washer(ctx, x, z, ry, color) {
    var g = grp(ctx, x, 0, z, ry || 0);
    color = color || 0xEDF1F3;
    gb(ctx, g, 0.62, 0.86, 0.62, 0, 0.47, 0, color);
    gb(ctx, g, 0.58, 0.05, 0.58, 0, 0.91, 0, 0xD4DBE0);
    var door = gcyl(ctx, g, 0.2, 0.2, 0.05, 18, 0, 0.5, 0.32, 0x5D6C79, { roughness: 0.3, metalness: 0.4 }, Math.PI / 2);
    gcyl(ctx, g, 0.13, 0.13, 0.06, 18, 0, 0.5, 0.34, 0x9FD9EE, { emissive: 0x6EC4E8, emissiveIntensity: 0.35 }, Math.PI / 2);
    gb(ctx, g, 0.16, 0.06, 0.02, 0.16, 0.82, 0.32, 0x37424C);
    return g;
  }

  /* 주방 싱크대 (카운터 + 싱크볼 + 수전 + 수납) */
  function kitchenette(ctx, x, z, ry, lenW, color) {
    lenW = lenW || 1.6;
    var g = grp(ctx, x, 0, z, ry || 0);
    var top = color || 0xEDE6DA;
    gb(ctx, g, lenW, 0.82, 0.58, 0, 0.43, 0, 0xE4D8C8);
    gb(ctx, g, lenW + 0.08, 0.06, 0.64, 0, 1.28 - 0.41, 0, top);
    // 도어 라인
    gb(ctx, g, 0.02, 0.72, 0.02, -lenW * 0.17, 0.44, 0.3, 0xB6A895);
    gb(ctx, g, 0.02, 0.72, 0.02, lenW * 0.17, 0.44, 0.3, 0xB6A895);
    // 싱크볼 + 수전
    gb(ctx, g, 0.5, 0.06, 0.36, 0, 0.9, 0, 0xB9C6CE);
    gcyl(ctx, g, 0.022, 0.022, 0.3, 8, -0.18, 1.0, -0.12, 0xA7B2BA);
    gcyl(ctx, g, 0.02, 0.02, 0.2, 8, -0.06, 1.13, -0.12, 0xA7B2BA, null, Math.PI / 2);
    // 상부장
    gb(ctx, g, lenW * 0.8, 0.6, 0.34, 0, 2.0, -0.1, 0xF1E7D8);
    // 전자레인지
    gb(ctx, g, 0.46, 0.3, 0.34, lenW * 0.28, 1.02, -0.02, 0x3B444E);
    return g;
  }

  /* 미니바 냉장고 캐비닛 */
  function minibar(ctx, x, z, ry) {
    var g = grp(ctx, x, 0, z, ry || 0);
    gb(ctx, g, 0.9, 1.1, 0.5, 0, 0.58, 0, 0x3C332C);
    gb(ctx, g, 0.84, 0.36, 0.03, 0, 0.66, 0.26, 0x2A2420, { emissive: 0xE6A23C, emissiveIntensity: 0.18 });
    gb(ctx, g, 0.12, 0.03, 0.03, 0.3, 0.86, 0.28, 0xE6A23C, { emissive: 0xE6A23C, emissiveIntensity: 0.8 });
    // 티·커피 세트
    gcyl(ctx, g, 0.05, 0.05, 0.1, 10, -0.2, 1.18, 0.02, 0xF2F7FC);
    gcyl(ctx, g, 0.05, 0.05, 0.1, 10, -0.05, 1.18, 0.02, 0xF2F7FC);
    return g;
  }

  /* 티테이블 + 암체어 */
  function teaSet(ctx, x, z, ry) {
    var g = grp(ctx, x, 0, z, ry || 0);
    gcyl(ctx, g, 0.42, 0.42, 0.05, 20, 0, 0.46, 0, 0x4A3A32);
    gcyl(ctx, g, 0.05, 0.05, 0.44, 10, 0, 0.23, 0, 0x2B241F);
    gb(ctx, g, 0.16, 0.16, 0.16, 0, 0.55, 0, 0x8C6A4A);
    // 암체어
    var ax = 0.95;
    gb(ctx, g, 0.68, 0.16, 0.66, ax, 0.42, 0.05, 0x6B454E);
    gb(ctx, g, 0.66, 0.5, 0.14, ax, 0.66, -0.28, 0x6B454E);
    gb(ctx, g, 0.13, 0.28, 0.62, ax - 0.3, 0.53, 0.03, 0x57383F);
    gb(ctx, g, 0.13, 0.28, 0.62, ax + 0.3, 0.53, 0.03, 0x57383F);
    gb(ctx, g, 0.06, 0.34, 0.06, ax - 0.26, 0.17, 0.2, 0x3B2C25);
    gb(ctx, g, 0.06, 0.34, 0.06, ax + 0.26, 0.17, 0.2, 0x3B2C25);
    return g;
  }

  /* 호텔 킹사이즈 침대 */
  function kingBed(ctx, x, z, ry, linen, runner) {
    var g = grp(ctx, x, 0, z, ry || 0);
    gb(ctx, g, 2.2, 0.3, 2.2, 0, 0.46, 0, 0x4A3A32);
    gb(ctx, g, 2.1, 0.26, 2.1, 0, 0.72, 0, linen || 0xF3EAD9);
    gb(ctx, g, 2.12, 0.14, 0.9, 0, 0.9, 0.55, runner || 0x6B454E);
    gb(ctx, g, 0.6, 0.16, 0.36, -0.55, 0.88, -0.78, 0xFFFFFF);
    gb(ctx, g, 0.6, 0.16, 0.36, 0.55, 0.88, -0.78, 0xFFFFFF);
    gb(ctx, g, 2.24, 0.9, 0.12, 0, 0.9, -1.12, 0x5A4136);
    gb(ctx, g, 2.3, 0.06, 1.6, 0, 1.15, 0, 0x8C6A4A);
    return g;
  }

  /* 협탁 + 따뜻한 스탠드 */
  function nightstand(ctx, x, z, ry) {
    var g = grp(ctx, x, 0, z, ry || 0);
    gb(ctx, g, 0.5, 0.5, 0.44, 0, 0.55, 0, 0x5A4136);
    gb(ctx, g, 0.46, 0.02, 0.4, 0, 0.81, 0, 0x8C6A4A);
    gcyl(ctx, g, 0.06, 0.06, 0.36, 10, 0, 1.0, 0, 0xC9A46A);
    gcyl(ctx, g, 0.13, 0.16, 0.18, 12, 0, 1.24, 0, 0xFFE2B0, { emissive: 0xFFC978, emissiveIntensity: 1.15 });
    ctx.signal(x + 0.02, 1.24, z, 0xFFC978, 0.06);
    return g;
  }

  /* 복합기 (프린터·팩스·스캐너) */
  function printerMF(ctx, x, z, ry) {
    var g = grp(ctx, x, 0, z, ry || 0);
    gb(ctx, g, 1.0, 0.06, 0.7, 0, 0.06, 0, 0x8C9AA8); // 받침
    gb(ctx, g, 0.94, 0.78, 0.66, 0, 0.45, 0, 0xE9EEF3);
    gb(ctx, g, 0.8, 0.08, 0.5, 0, 1.02, 0, 0xF3F7FA);   // 상단 스캐너 덮개
    gb(ctx, g, 0.5, 0.03, 0.36, 0, 1.08, 0.02, 0x2A3947); // 유리
    gb(ctx, g, 0.34, 0.12, 0.16, 0, 0.92, 0.3, 0xC7D3DD); // 용지 출력
    gb(ctx, g, 0.22, 0.14, 0.05, -0.3, 0.78, 0.34, 0x2A3947); // 조작 패널
    gb(ctx, g, 0.16, 0.1, 0.02, -0.3, 0.79, 0.37, 0x63DFFF, { emissive: 0x63DFFF, emissiveIntensity: 0.8 });
    // 급지 트레이 2단
    gb(ctx, g, 0.86, 0.14, 0.04, 0, 0.28, 0.35, 0xB9C7D2);
    gb(ctx, g, 0.86, 0.14, 0.04, 0, 0.12, 0.35, 0xB9C7D2);
    // 팩스 전화기 팁
    gb(ctx, g, 0.16, 0.05, 0.24, 0.55, 1.02, 0.06, 0x1B2530);
    return g;
  }

  /* 회의용 컨퍼런스 폰 */
  function confPhone(ctx, x, y, z) {
    var g = grp(ctx, x, y, z, 0);
    gcyl(ctx, g, 0.17, 0.17, 0.05, 16, 0, 0.02, 0, 0x1B2530);
    gcyl(ctx, g, 0.1, 0.1, 0.02, 16, 0, 0.06, 0, 0x2F3D4A);
    for (var i = 0; i < 3; i++) {
      gcyl(ctx, g, 0.015, 0.015, 0.03, 8, Math.cos(i * 2.1) * 0.12, 0.05, Math.sin(i * 2.1) * 0.12, 0x63DFFF, { emissive: 0x63DFFF, emissiveIntensity: 0.9 });
    }
    return g;
  }

  /* 사무용 키폰 전화기 */
  function deskPhone(ctx, g, x, y, z, ry) {
    var p = grp(ctx, x, 0, z, ry || 0);
    p.position.y = y || 0.78;
    gb(ctx, p, 0.2, 0.05, 0.17, 0, 0, 0, 0x1B2530);
    gb(ctx, p, 0.22, 0.07, 0.05, 0, 0.06, -0.06, 0x2B3946); // 수화기
    gb(ctx, p, 0.09, 0.008, 0.05, 0.04, 0.03, 0.05, 0x63DFFF, { emissive: 0x63DFFF, emissiveIntensity: 0.9 });
    return p;
  }

  /* 직원 워크스테이션 (듀얼 모니터 + 본체 + 키폰) */
  function workstation(ctx, x, z, ry, opt) {
    opt = opt || {};
    var g = grp(ctx, x, 0, z, ry || 0);
    var top = 0.74;
    gb(ctx, g, 1.95, 0.06, 0.85, 0, top, 0, 0xF1F5F9);
    gb(ctx, g, 0.05, top, 0.05, -0.9, top / 2, -0.35, 0x8C9AA8);
    gb(ctx, g, 0.05, top, 0.05, 0.9, top / 2, -0.35, 0x8C9AA8);
    gb(ctx, g, 0.05, top, 0.05, -0.9, top / 2, 0.35, 0x8C9AA8);
    gb(ctx, g, 0.05, top, 0.05, 0.9, top / 2, 0.35, 0x8C9AA8);
    // 듀얼 모니터
    [-0.34, 0.34].forEach(function (dx) {
      gb(ctx, g, 0.64, 0.4, 0.03, dx, 1.06, -0.2, 0x16212C);
      gb(ctx, g, 0.58, 0.34, 0.02, dx, 1.06, -0.183, 0x5FDBFF, { emissive: 0x4FD2FF, emissiveIntensity: 1.35 });
      gb(ctx, g, 0.06, 0.16, 0.06, dx, 0.86, -0.2, 0x39424C);
    });
    gb(ctx, g, 0.72, 0.03, 0.03, 0, 0.86, -0.24, 0x39424C);
    // 본체
    gb(ctx, g, 0.22, 0.5, 0.46, 0.76, 0.43, 0.12, 0x2A3947);
    gb(ctx, g, 0.02, 0.04, 0.02, 0.87, 0.62, 0.32, 0x63F2A8, { emissive: 0x63F2A8, emissiveIntensity: 1.3 });
    // 키보드 · 마우스
    gb(ctx, g, 0.52, 0.02, 0.17, -0.06, 0.78, 0.16, 0x2A3846);
    gb(ctx, g, 0.07, 0.02, 0.11, 0.34, 0.78, 0.18, 0x2A3846);
    // 서류 · 컵
    gb(ctx, g, 0.26, 0.03, 0.2, -0.68, 0.79, 0.02, 0xF6F1E7);
    gcyl(ctx, g, 0.05, 0.05, 0.11, 10, 0.6, 0.83, -0.02, 0xF2F7FC);
    // 키폰 전화기
    deskPhone(ctx, g, 0.66, 0.78, 0.28, -0.25);
    // 의자
    gb(ctx, g, 0.46, 0.07, 0.46, 0, 0.46, 0.62, 0x2C3E50);
    gb(ctx, g, 0.46, 0.46, 0.07, 0, 0.7, 0.84, 0x2C3E50);
    gb(ctx, g, 0.06, 0.44, 0.06, 0, 0.23, 0.62, 0x8C9AA8);
    return g;
  }

  /* 무인 체크인 키오스크 */
  function kiosk(ctx, x, z, ry) {
    var g = grp(ctx, x, 0, z, ry || 0);
    gb(ctx, g, 0.66, 0.12, 0.5, 0, 0.06, 0, 0x2B3340);
    gb(ctx, g, 0.6, 1.5, 0.36, 0, 0.83, 0, 0x3A4352);
    gb(ctx, g, 0.44, 0.66, 0.03, 0, 1.28, 0.19, 0x0E1720);
    gb(ctx, g, 0.4, 0.62, 0.02, 0, 1.28, 0.205, 0x63D8FF, { emissive: 0x4CC9F0, emissiveIntensity: 0.95 });
    gb(ctx, g, 0.22, 0.1, 0.05, 0, 0.86, 0.2, 0x1B2530);
    gb(ctx, g, 0.12, 0.04, 0.02, 0, 0.87, 0.23, 0x63F2A8, { emissive: 0x63F2A8, emissiveIntensity: 1 });
    gb(ctx, g, 0.26, 0.04, 0.04, 0, 1.5, 0.16, 0xE6A23C, { emissive: 0xE6A23C, emissiveIntensity: 0.9 });
    ctx.signal(x, 1.55, z + 0.2, 0x63D8FF, 0.07);
    return g;
  }

  /* 로비 리셉션 데스크 (호텔) */
  function receptionDesk(ctx, x, z, w, ry) {
    w = w || 4.6;
    var g = grp(ctx, x, 0, z, ry || 0);
    gb(ctx, g, w, 1.05, 0.9, 0, 0.53, 0, 0x3A2F28);
    gb(ctx, g, w, 0.45, 0.06, 0, 0.32, 0.47, 0xE6A23C, { emissive: 0xE6A23C, emissiveIntensity: 0.25 });
    gb(ctx, g, w + 0.2, 0.09, 1.05, 0, 1.1, 0, 0x1E1915);
    gb(ctx, g, w + 0.24, 0.03, 1.08, 0, 1.15, 0, 0xE6A23C, { emissive: 0xE6A23C, emissiveIntensity: 0.55 });
    // 모니터 2대
    [-0.9, 0.7].forEach(function (dx) {
      gb(ctx, g, 0.5, 0.32, 0.03, dx, 1.36, -0.18, 0x1B2530);
      gb(ctx, g, 0.46, 0.28, 0.02, dx, 1.36, -0.163, 0xF2C078, { emissive: 0xE6A23C, emissiveIntensity: 0.55 });
    });
    // 벨
    gb(ctx, g, 0.12, 0.06, 0.12, 1.5, 1.19, 0.1, 0xE6A23C, { emissive: 0xE6A23C, emissiveIntensity: 0.7 });
    // POS 모니터 (고객용)
    gb(ctx, g, 0.3, 0.24, 0.05, 1.0, 1.3, 0.16, 0x1B2530);
    gb(ctx, g, 0.27, 0.2, 0.02, 1.0, 1.3, 0.19, 0x63D8FF, { emissive: 0x63D8FF, emissiveIntensity: 0.85 });
    gb(ctx, g, 0.05, 0.12, 0.05, 1.0, 1.16, 0.14, 0x39424C);
    // 카드결제 단말기 (체크기) + 영수증
    gb(ctx, g, 0.26, 0.09, 0.3, 1.52, 1.2, 0.17, 0x1B2530);
    gb(ctx, g, 0.2, 0.02, 0.24, 1.52, 1.25, 0.17, 0x2F3D4A);
    gb(ctx, g, 0.2, 0.05, 0.03, 1.52, 1.27, 0.02, 0xE6A23C, { emissive: 0xE6A23C, emissiveIntensity: 0.5 });
    gb(ctx, g, 0.04, 0.02, 0.02, 1.52, 1.26, 0.33, 0x63F2A8, { emissive: 0x63F2A8, emissiveIntensity: 1.2 });
    gb(ctx, g, 0.1, 0.13, 0.01, 1.62, 1.47, 0.06, 0xF6F1E7);
    deskPhone(ctx, g, -0.1, 1.16, 0.08, 0.4);
    return g;
  }

  /* 현관 스피드 게이트 */
  function speedGate(ctx, x, z, ry) {
    var g = grp(ctx, x, 0, z, ry || 0);
    gb(ctx, g, 0.34, 1.0, 1.7, 0, 0.52, 0, 0x8FA1B2);
    gb(ctx, g, 0.4, 0.06, 1.78, 0, 1.05, 0, 0xE4EDF5);
    gb(ctx, g, 0.02, 0.42, 0.9, 0, 0.75, 0.55, 0x6EC4E8, { transparent: true, opacity: 0.35 });
    gb(ctx, g, 0.06, 0.06, 0.04, 0.18, 1.12, 0.4, 0x63F2A8, { emissive: 0x63F2A8, emissiveIntensity: 1.3 });
    return g;
  }

  /* 배선 (광택 있는 튜브) */
  function cable(ctx, pts, color, radius, flow) {
    var v = pts.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); });
    var curve = new T.CatmullRomCurve3(v, false, "catmullrom", 0.15);
    var geo = new T.TubeGeometry(curve, Math.max(10, pts.length * 5), radius || 0.026, 6, false);
    ctx.geos.push(geo);
    var m = new T.Mesh(geo, ctx.mat(color, { emissive: color, emissiveIntensity: 1.15, roughness: 0.3, metalness: 0.15 }));
    ctx.g.add(m);
    if (flow) {
      ctx._flows = ctx._flows || [];
      ctx._flows.push({ curve: curve, color: color });
    }
    return m;
  }

  /* ---------------------------------------------------------
     4. 건물 ① 원룸·고시원 (벽돌·우드)
     --------------------------------------------------------- */
  function buildOneroom(B) {
    var P = PAL.oneroom;
    var W = 13, D = 9.4, root = new T.Group();
    B.W = W; B.D = D;
    var FHl = B.fh;

    var site = new Ctx(root, W, D);
    site.box(W + 3.2, 0.16, D + 3.2, 0, -0.08, 0.3, 0x12202A, { roughness: 0.95 });
    site.lineBox(W + 3.2, 0.16, D + 3.2, 0, -0.08, 0.3, 0x3E6B8C, 0.32);

    // ---- 1층: 필로티 주차 + 입구 ----
    var f1 = new Ctx(root, W, D);
    f1.box(W, 0.3, D, 0, 0.15, 0, 0xE2CFB4);
    f1.lineBox(W, 0.3, D, 0, 0.15, 0, 0xF0B98F, 0.55);
    f1.box(W - 0.24, 0.05, D - 0.24, 0, 0.32, 0, P.asphalt, { roughness: 0.95 });
    // 주차선
    [-4.7, -1.95, 0.8, 3.55].forEach(function (x) {
      f1.box(0.07, 0.014, 4.0, x, 0.35, 2.1, P.line);
    });
    f1.box(8.3, 0.014, 0.07, -0.57, 0.35, 4.1, P.line);
    car(f1, -3.35, 2.05, 0x2F6E96, 0);
    car(f1, -0.6, 2.05, 0xB4544A, 0);
    // 기둥 (아이보리 + 벽돌 밑단)
    [-6.1, -2.05, 2.05, 6.1].forEach(function (x) {
      [-4.05, 4.05].forEach(function (z) {
        f1.box(0.44, 2.68, 0.44, x, 1.34, z, P.wall);
        f1.box(0.47, 0.5, 0.47, x, 0.25, z, P.brick);
      });
    });
    // 뒤쪽 벽
    f1.box(W, 2.68, 0.24, 0, 1.34, -D / 2 + 0.12, P.wall);
    f1.box(W, 0.9, 0.08, 0, 0.77, -D / 2 + 0.26, P.brick);
    f1.box(W, 0.06, 0.1, 0, 1.24, -D / 2 + 0.27, P.brickDark);
    // 계단실
    stairCore(f1, 3.4, 2.68, 2.5, 4.2, -3.0);
    f1.box(0.92, 2.02, 0.05, 2.5, 1.03, -3.0, P.door);
    // 우편함
    f1.box(2.3, 1.4, 0.4, -4.6, 1.0, -4.0, P.white);
    for (var mi = 0; mi < 4; mi++) {
      for (var mj = 0; mj < 2; mj++) {
        f1.box(0.42, 0.28, 0.04, -5.42 + mi * 0.55, 1.42 - mj * 0.42, -3.78, 0xD9CBB8);
        f1.box(0.06, 0.02, 0.02, -5.42 + mi * 0.55, 1.5 - mj * 0.42, -3.75, 0x8B5E3C);
      }
    }
    // 입구 캐노피 (따뜻한 조명)
    f1.box(4.6, 0.16, 2.8, -4.5, 2.78, 3.0, P.wall);
    f1.lineBox(4.6, 0.16, 2.8, -4.5, 2.78, 3.0, 0xF0B98F, 0.6);
    f1.box(3.6, 0.05, 2.2, -4.5, 2.68, 3.0, P.light, { emissive: P.light, emissiveIntensity: 1.1 });
    f1.box(0.12, 0.12, 2.8, -6.75, 2.6, 3.0, 0x8C9AA8);
    // 단자함
    f1.box(0.8, 1.1, 0.34, -5.9, 1.5, 4.2, 0xB9C9D6, { roughness: 0.45, metalness: 0.5 });
    f1.box(0.62, 0.1, 0.05, -5.9, 1.82, 4.38, P.brick, { emissive: 0xB86B4B, emissiveIntensity: 0.35 });
    f1.cyl(0.045, 0.045, 1.1, 8, -5.9, 0.62, 4.34, 0x39424C);
    f1.signal(-5.9, 1.95, 4.36, 0x6FE6FF, 0.075);
    // 안내 간판
    var sg = textSign("원룸 · 고시원", 2.1, 0.5, "#FFF3E2", "rgba(120,62,40,.92)", { size: 74 });
    sg.position.set(-4.5, 2.42, 3.05); sg.rotation.y = Math.PI;
    f1.g.add(sg);
    // 현관 CCTV
    cctv(f1, -6.55, 2.55, 4.5, Math.PI * 0.75);
    // 필로티 조명
    f1.box(0.7, 0.05, 0.7, -4.2, 2.65, 0.4, P.light, { emissive: P.light, emissiveIntensity: 1.0 });
    f1.box(0.7, 0.05, 0.7, 0.9, 2.65, 0.4, P.light, { emissive: P.light, emissiveIntensity: 1.0 });
    // 1층 광 배선
    cable(f1, [[-5.9, 1.9, 4.34], [-5.9, 2.62, 4.2], [-3.2, 2.62, 2.6], [-3.2, 2.2, 0.9]], WIRE.fiber, 0.03);
    cable(f1, [[-5.9, 1.5, 4.36], [-6.5, 1.4, 4.5]], WIRE.cctv, 0.022);

    var floors = [{ ctx: f1 }];
    for (var n = 2; n <= 4; n++) {
      var f = new Ctx(root, W, D);
      f.g.position.y = (n - 1) * FHl;
      buildOneroomFloor(f, n, W, D);
      floors.push({ ctx: f });
    }

    var roof = new Ctx(root, W, D);
    buildRoofOneroom(roof, W, D);
    floors[3].ctx.g.add(roof.g);
    roof.g.position.y = 2.72;

    floors.forEach(function (fl, i) {
      var lab = floorLabel(B.floorNames[i]);
      lab.position.set(-W / 2 - 0.7, 1.5, D / 2 - 0.35);
      fl.ctx.g.add(lab);
      fl.label = lab;
    });
    if (window.innerWidth < 620) {
      floors.forEach(function (fl) { if (fl.label) fl.label.visible = false; });
    }

    return { root: root, floors: floors, W: W, D: D, height: 4 * FHl };
  }

  function buildOneroomFloor(f, n, W, D) {
    var P = PAL.oneroom;
    var zF0 = 1.0, zF1 = 4.5, zB0 = -4.5, zB1 = -1.0;
    var xs = [-6.4, -2.13, 2.13, 6.4];

    // 바닥: 슬라브 + 우드 마루 + 복도 타일
    f.box(W, 0.28, D, 0, 0.14, 0, 0xE2CFB4);
    f.lineBox(W, 0.28, D, 0, 0.14, 0, 0xF0B98F, 0.5);
    f.box(W - 0.3, 0.05, D - 0.3, 0, 0.305, 0, P.wood, { roughness: 0.72 });
    // 마루 결
    for (var wi = -6; wi <= 6; wi += 1.2) {
      f.box(0.02, 0.006, D - 0.5, wi, 0.333, 0, 0xA87B50, { roughness: 0.9 });
    }
    f.box(W - 0.5, 0.055, 1.9, 0, 0.31, 0, P.corridor, { roughness: 0.85 });
    f.box(W - 0.5, 0.012, 0.08, 0, 0.345, 0, 0xB29C80);

    // 외벽: 뒤·왼쪽 불투명, 오른쪽 유리, 앞면 열림(컷어웨이)
    f.box(W, 2.62, 0.24, 0, 1.45, -D / 2 + 0.12, P.wall);
    f.box(W, 0.86, 0.08, 0, 0.82, -D / 2 + 0.26, P.brick);
    f.box(0.24, 2.62, D, -W / 2 + 0.12, 1.45, 0, P.wall);
    f.box(0.08, 0.86, D, -W / 2 + 0.25, 0.82, 0, P.brick);
    f.glass(D - 0.3, 2.5, W / 2 - 0.04, 1.52, 0, Math.PI / 2, 3, 1, 0.13, P.mullion);
    // 앞면 모서리 기둥 + 벽돌 난간 턱
    f.box(0.32, 2.62, 0.32, -W / 2 + 0.16, 1.45, D / 2 - 0.16, P.wall);
    f.box(0.32, 2.62, 0.32, W / 2 - 0.16, 1.45, D / 2 - 0.16, P.wall);
    f.box(W, 0.1, 0.3, 0, 0.36, D / 2 - 0.15, P.brick);
    f.glass(W - 0.7, 2.42, 0, 1.6, D / 2 - 0.03, 0, 6, 1, 0.07, P.mullion);

    // 창문 (뒤벽, 방마다 따뜻한 불빛)
    for (var i = 0; i < 3; i++) {
      var cx = (xs[i] + xs[i + 1]) / 2;
      windowPanel(f, 1.5, 1.0, cx, 1.82, -D / 2 + 0.25, 0, 0xFFE2B0, P.brick, 0xFFC978, 0.55);
    }
    // 창문 (왼쪽 벽)
    windowPanel(f, 1.3, 0.95, -W / 2 + 0.26, 1.82, 2.2, Math.PI / 2, 0xFFE2B0, P.brick, 0xFFC978, 0.45);

    // 복도 벽 + 방 칸막이
    [zF0, zB1].forEach(function (z, si) {
      for (var i2 = 0; i2 < 3; i2++) {
        var x0 = xs[i2], x1 = xs[i2 + 1], mid = (x0 + x1) / 2;
        [[x0 + 0.05, mid - 0.45], [mid + 0.45, x1 - 0.05]].forEach(function (pp) {
          f.box(pp[1] - pp[0], 2.45, 0.1, (pp[0] + pp[1]) / 2, 1.53, z, P.trim);
        });
        f.box(0.86, 2.04, 0.06, mid, 1.35, z + (si ? -0.02 : 0.02), P.door);
        f.box(0.08, 0.08, 0.08, mid + 0.32, 1.32, z + (si ? 0.04 : -0.04), 0xD9B979);
      }
    });
    for (var i3 = 1; i3 < 3; i3++) {
      [[zF0, zF1], [zB0, zB1]].forEach(function (zz) {
        f.box(0.1, 2.45, Math.abs(zz[1] - zz[0]) - 0.1, xs[i3], 1.53, (zz[0] + zz[1]) / 2, P.trim);
      });
    }

    // 방 6개 (앞 3 · 뒤 3)
    for (var r = 0; r < 6; r++) {
      var front = r < 3;
      var idx = r % 3;
      var x0 = xs[idx] + 0.1, x1 = xs[idx + 1] - 0.1;
      var z0 = front ? zF0 + 0.1 : zB0 + 0.1;
      var z1 = front ? zF1 - 0.1 : zB1 - 0.1;
      oneroomRoom(f, x0, x1, z0, z1, front, idx);
    }

    // 복도 마감: 천장 조명 · 공용 AP · 배선
    for (var li = -1; li <= 1; li++) {
      f.box(0.9, 0.04, 0.42, li * 3.4, 2.66, 0, P.light, { emissive: P.light, emissiveIntensity: 1.15 });
    }
    wifiAp(f, -3.05, 2.72, 0);
    wifiAp(f, 3.2, 2.72, 0);
    cable(f, [[-6.1, 0.4, 4.15], [-6.1, 2.62, 4.15], [-6.1, 2.62, 0], [6.0, 2.62, 0]], WIRE.fiber, 0.03);
    cable(f, [[-6.1, 2.6, 0.6], [-3.05, 2.72, 0.1]], WIRE.lan, 0.02);
    cable(f, [[6.0, 2.6, -0.6], [3.2, 2.72, -0.1]], WIRE.lan, 0.02);
    // 복도 수직 배선
    f.cyl(0.05, 0.05, 2.5, 8, -6.1, 1.6, 4.15, 0xE8D5BC, { metalness: 0.2 });
    // 전면 노출 배선 (건물 앞에서도 보이게)
    var fz = D / 2 + 0.05;
    cable(f, [[-6.2, 2.78, fz], [6.2, 2.78, fz]], WIRE.fiber, 0.085);
    cable(f, [[-6.35, 0.36, fz], [-6.35, 2.78, fz]], WIRE.fiber, 0.07);
    cable(f, [[-6.35, 2.78, fz], [-6.2, 2.78, fz]], WIRE.fiber, 0.07);
    for (var qi = 0; qi < 3; qi++) {
      var qx = (xs[qi] + xs[qi + 1]) / 2;
      f.box(0.22, 0.19, 0.16, qx, 2.62, fz + 0.02, 0xE8D5BC);
      f.box(0.08, 0.06, 0.02, qx, 2.62, fz + 0.11, 0x63DFFF, { emissive: 0x63DFFF, emissiveIntensity: 1.4 });
      cable(f, [[qx, 2.6, fz], [qx, 2.66, 3.6], [qx, 2.66, 1.2], [qx + 0.55, 1.72, 1.16]], WIRE.lan, 0.036);
      cable(f, [[qx, 2.66, 3.8], [qx, 2.66, 0.2], [qx, 2.66, -1.2]], WIRE.lan, 0.02);
    }
    f.box(0.26, 0.22, 0.2, -6.35, 1.05, fz, 0xE8D5BC);
    f.box(0.09, 0.07, 0.02, -6.35, 1.05, fz + 0.11, 0xFF9A5A, { emissive: 0xFF9A5A, emissiveIntensity: 1.4 });
  }

  /* 원룸 한 칸: 침대·냉장고·세탁기·싱크대·옷장·TV */
  function oneroomRoom(f, x0, x1, z0, z1, front, idx) {
    var P = PAL.oneroom;
    var cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    var dir = front ? 1 : -1;
    var innerZ = front ? z0 : z1;     // 복도 쪽
    var outerZ = front ? z1 : z0;     // 바깥 창 쪽
    var ry = front ? 0 : Math.PI;
    var sideLeft = idx % 2 === 0;
    var sideX = sideLeft ? x0 + 0.36 : x1 - 0.36;
    var sideX2 = sideLeft ? x1 - 0.42 : x0 + 0.42;
    var blank = idx % 2 ? 0x5B7FA6 : 0xA8694F;

    // 침대
    bed(f, sideX + (sideLeft ? 0.45 : -0.45), outerZ - dir * 1.0, 1.25, 2.0, ry, blank);
    // 벽걸이 TV + 셋톱 · 공유기
    tv(f, cx + 0.55, 1.62, innerZ + dir * 0.13, 1.0, 0.6, front ? 0 : Math.PI);
    f.box(0.5, 0.05, 0.22, cx + 0.55, 1.26, innerZ + dir * 0.18, P.white);
    f.box(0.16, 0.06, 0.16, cx + 0.55, 1.31, innerZ + dir * 0.18, 0x2B3340);
    f.box(0.11, 0.04, 0.11, cx + 0.55, 1.36, innerZ + dir * 0.18, 0xE8F3F8);
    f.signal(cx + 0.55, 1.62, innerZ + dir * 0.2, 0x63DFFF, 0.06);
    // 옷장 (측벽)
    wardrobe(f, sideX2 + (sideLeft ? 0.2 : -0.2), cz - dir * 0.15, sideLeft ? Math.PI / 2 : -Math.PI / 2, P.trim, 0.7, 2.05, 1.0);
    // 주방 (반대쪽 측벽)
    var kx = sideLeft ? x1 - 0.45 : x0 + 0.45;
    kitchenette(f, kx, innerZ + dir * 1.05, sideLeft ? -Math.PI / 2 : Math.PI / 2, 1.5, 0xEFE4D6);
    // 냉장고 (카운터 옆)
    fridge(f, kx, innerZ + dir * 2.05, sideLeft ? -Math.PI / 2 : Math.PI / 2, 0xF4F6F7);
    // 드럼세탁기 (문 옆)
    washer(f, cx + (sideLeft ? 0.75 : -0.75), innerZ + dir * 0.55, front ? 0 : Math.PI, 0xEDF1F3);
    // 책상 + 의자
    f.box(1.1, 0.05, 0.55, cx - 0.55, 0.75, outerZ - dir * 0.42, P.wood);
    f.box(0.05, 0.72, 0.05, cx - 1.05, 0.38, outerZ - dir * 0.2, 0x8C6A4A);
    f.box(0.05, 0.72, 0.05, cx - 0.05, 0.38, outerZ - dir * 0.2, 0x8C6A4A);
    f.box(0.42, 0.05, 0.4, cx - 0.55, 0.45, outerZ - dir * 1.0, 0x2C3E50);
    f.box(0.42, 0.4, 0.05, cx - 0.55, 0.66, outerZ - dir * 1.18, 0x2C3E50);
    // 러그 · 스탠드
    f.box(1.6, 0.012, 1.1, cx - 0.2, 0.345, cz + dir * 0.1, idx % 2 ? 0xB86B4B : 0x8C9E8A);
    f.cyl(0.09, 0.11, 0.3, 10, sideX + (sideLeft ? 0.5 : -0.5), 0.55, outerZ - dir * 1.9, 0xFFE2B0, { emissive: 0xFFC978, emissiveIntensity: 0.9 });
    // 천장 조명
    f.box(0.5, 0.035, 0.5, cx, 2.69, cz, P.light, { emissive: P.light, emissiveIntensity: 1.2 });
    // 방 안 배선: TV · 공유기
    cable(f, [[cx, 2.62, 0.0], [cx + 0.55, 2.4, innerZ + dir * 0.5], [cx + 0.55, 1.7, innerZ + dir * 0.2]], WIRE.lan, 0.016);
    cable(f, [[cx - 0.2, 0.4, innerZ + dir * 0.3], [cx - 0.5, 0.75, outerZ - dir * 0.35]], WIRE.fiber, 0.014);
  }

  function buildRoofOneroom(r, W, D) {
    var P = PAL.oneroom;
    r.box(W - 0.2, 0.16, D - 0.2, 0, 0.08, 0, P.roof, { transparent: true, opacity: 0.6, depthWrite: false });
    r.lineBox(W - 0.2, 0.16, D - 0.2, 0, 0.08, 0, 0xF0B98F, 0.55);
    // 난간 (아이보리 + 벽돌 캡)
    r.box(W - 0.2, 0.52, 0.14, 0, 0.26, D / 2 - 0.14, P.wall);
    r.box(W - 0.2, 0.52, 0.14, 0, 0.26, -D / 2 + 0.14, P.wall);
    r.box(0.14, 0.52, D - 0.2, -W / 2 + 0.14, 0.26, 0, P.wall);
    r.box(0.14, 0.52, D - 0.2, W / 2 - 0.14, 0.26, 0, P.wall);
    r.box(W - 0.2, 0.07, 0.19, 0, 0.55, D / 2 - 0.14, P.brick);
    r.box(W - 0.2, 0.07, 0.19, 0, 0.55, -D / 2 + 0.14, P.brick);
    // 급수탱크
    r.cyl(0.95, 0.95, 1.5, 20, 3.4, 0.95, -2.2, 0xD5E4F0, { metalness: 0.4, roughness: 0.45 });
    r.cyl(0.07, 0.07, 0.4, 8, 3.4, 0.2, -2.2, 0x8C9AA8);
    r.cyl(1.0, 1.0, 0.08, 20, 3.4, 1.72, -2.2, 0xA9B8C6);
    // 실외기
    r.box(1.5, 0.7, 0.9, -2.6, 0.55, -2.4, 0xC8D8E6);
    r.box(1.5, 0.7, 0.9, -0.7, 0.55, -2.4, 0xC8D8E6);
    r.box(0.9, 0.04, 0.06, -2.6, 0.94, -2.0, 0x8C9AA8);
    // 안테나
    r.cyl(0.04, 0.04, 2.5, 8, -4.4, 1.45, -1.6, 0x8C9AA8);
    r.box(0.95, 0.04, 0.04, -4.4, 2.35, -1.6, 0x8C9AA8);
    r.box(0.6, 0.04, 0.04, -4.4, 2.08, -1.6, 0x8C9AA8);
    r.signal(-4.4, 2.66, -1.6, 0xFF8A3D, 0.09);
    // 안테나 케이블 (짧게 정리)
    cable(r, [[-4.4, 2.3, -1.6], [-4.4, 0.35, -1.6], [-3.6, 0.15, -1.7]], WIRE.cctv, 0.018);
  }

  /* ---------------------------------------------------------
     5. 건물 ② 호텔·모텔 (다크그레이·골드)
     --------------------------------------------------------- */
  function buildHotel(B) {
    var P = PAL.hotel;
    var W = 15, D = 10.5, root = new T.Group();
    B.W = W; B.D = D;
    var FHl = B.fh;

    var site = new Ctx(root, W, D);
    site.box(W + 3.6, 0.16, D + 4.6, -0.4, -0.08, 2.0, 0x0C1219, { roughness: 0.95 });
    site.lineBox(W + 3.6, 0.16, D + 4.6, -0.4, -0.08, 2.0, 0x54483A, 0.4);

    // ---- 1층 로비 ----
    var f1 = new Ctx(root, W, D);
    f1.box(W, 0.3, D, 0, 0.15, 0, 0x39414E);
    f1.lineBox(W, 0.3, D, 0, 0.15, 0, 0xE6A23C, 0.5);
    f1.box(W - 0.5, 0.05, D - 0.5, 0, 0.315, 0, 0x5C6674, { roughness: 0.35, metalness: 0.15 });
    // 대리석 패턴
    for (var gi = -3; gi <= 3; gi++) {
      f1.box(W - 0.6, 0.004, 0.03, 0, 0.345, gi * 1.4, 0x6C7788);
    }
    // 뒤벽 (다크 + 골드 몰딩)
    f1.box(W, 2.8, 0.26, 0, 1.45, -D / 2 + 0.13, P.wall);
    f1.box(W, 0.08, 0.32, 0, 2.72, -D / 2 + 0.2, P.gold);
    f1.box(W, 0.06, 0.32, 0, 0.42, -D / 2 + 0.2, P.gold);
    f1.box(5.0, 2.4, 0.14, -3.4, 1.5, -D / 2 + 0.3, 0x1C232D);
    // 로비 안내 모니터 3개
    for (var mi = 0; mi < 3; mi++) {
      f1.box(1.0, 0.62, 0.06, -5.0 + mi * 1.42, 1.95, -D / 2 + 0.4, 0x0B1520);
      f1.box(0.92, 0.54, 0.02, -5.0 + mi * 1.42, 1.95, -D / 2 + 0.44, 0xFFC978, { emissive: 0xE6A23C, emissiveIntensity: 0.55 });
    }
    // 리셉션
    receptionDesk(f1, -3.9, 0.9, 4.6, 0);
    // 무인 체크인 키오스크
    kiosk(f1, 2.9, 2.3, 0.15);
    // 라운지 소파 + 테이블
    sofa(f1, 5.1, 0.6, 2.5, Math.PI);
    sofa(f1, 5.1, 3.0, 2.5, 0);
    f1.box(1.5, 0.36, 0.9, 5.1, 0.34, 1.8, 0x3A2F28);
    f1.box(1.4, 0.03, 0.8, 5.1, 0.53, 1.8, 0xE6A23C, { emissive: 0xE6A23C, emissiveIntensity: 0.2 });
    plant(f1, -0.4, 4.2, 1.1);
    plant(f1, 6.6, 4.2, 1.1);
    // 로비 다운라이트
    [[-5.0, -1.0], [-1.0, -1.0], [3.0, -1.0], [-4.0, 3.4], [2.2, 3.6]].forEach(function (p) {
      f1.cyl(0.2, 0.2, 0.05, 14, p[0], 2.78, p[1], 0xFFE2B0, { emissive: 0xFFC978, emissiveIntensity: 1.2 });
    });
    // 샹들리에 (앰버)
    f1.cyl(1.0, 1.0, 0.08, 24, 1.2, 2.66, 2.2, 0xFFE3B0, { emissive: 0xFFC978, emissiveIntensity: 1.15 });
    f1.signal(1.2, 2.62, 2.2, 0xFFC978, 0.14);
    // 엘리베이터 (골드 트림)
    [-4.3, -3.0].forEach(function (x) {
      f1.box(1.2, 2.5, 1.5, x, 1.3, -4.55, 0x232B36);
      f1.box(0.55, 2.3, 0.06, x, 1.24, -3.76, 0xB08A50, { metalness: 0.6, roughness: 0.3 });
      f1.box(0.04, 2.3, 0.02, x, 1.24, -3.72, 0x0E1925);
    });
    f1.box(0.16, 0.34, 0.04, -3.65, 1.5, -3.74, 0xE6A23C, { emissive: 0xE6A23C, emissiveIntensity: 1 });

    // 장비실 (다크 유리)
    var SR = { x: -5.15, z: 3.7 };
    f1.glass(3.9, 2.3, SR.x, 1.44, SR.z, 0, 2, 1, 0.18, 0xE6A23C);
    f1.glass(3.0, 2.3, SR.x + 1.95, 1.44, SR.z - 0.2, Math.PI / 2, 2, 1, 0.18, 0xE6A23C);
    f1.box(3.9, 0.06, 3.0, SR.x, 0.33, SR.z - 0.15, 0x1A2129);
    serverRack(f1, SR.x - 1.2, SR.z - 0.3, 0, 1.9);
    serverRack(f1, SR.x - 0.2, SR.z - 0.3, 0, 1.9);
    serverRack(f1, SR.x + 0.8, SR.z - 0.3, 0, 1.6);
    f1.box(0.6, 1.1, 0.5, SR.x + 1.5, 0.88, SR.z - 1.0, 0x3A4352);
    f1.signal(SR.x - 0.2, 1.2, SR.z - 0.9, 0xE6A23C, 0.08);
    // 장비실 배선 (랙 → 케이블 트레이)
    cable(f1, [[SR.x - 1.2, 1.9, SR.z - 0.3], [SR.x - 1.2, 2.62, SR.z - 0.3], [SR.x - 1.2, 2.62, -1.2], [-3.9, 2.62, -1.2], [-3.9, 1.3, -0.1]], WIRE.lan, 0.022);
cable(f1, [[-3.9, 1.16, -0.2], [-2.4, 1.16, -0.2], [-2.4, 1.3, 0.1]], WIRE.lan, 0.016);
    cable(f1, [[SR.x + 0.8, 1.7, SR.z - 0.3], [SR.x + 0.8, 2.5, SR.z - 0.3], [SR.x + 0.8, 2.5, -1.0], [2.9, 2.5, -1.0], [2.9, 1.7, 2.2]], WIRE.lan, 0.02);
    cable(f1, [[-6.0, 1.1, 4.2], [-6.0, 2.55, 4.2], [-6.0, 2.55, 0.6], [1.4, 2.55, 0.6]], WIRE.fiber, 0.028);

    // 입구 (골드 캐노피 + 발광 사인)
    f1.glass(6.2, 2.3, 0.4, 1.46, D / 2 - 0.05, 0, 3, 1, 0.16, 0xE6A23C);
    f1.box(7.2, 0.14, 2.6, 0.4, 2.9, D / 2 + 0.9, 0x4A5462);
    f1.box(7.24, 0.05, 0.16, 0.4, 2.98, D / 2 + 2.16, 0xE6A23C, { emissive: 0xE6A23C, emissiveIntensity: 0.8 });
    f1.box(6.8, 0.05, 2.2, 0.4, 2.8, D / 2 + 0.9, 0xFFC978, { emissive: 0xFFB05A, emissiveIntensity: 1.15 });
    f1.box(0.16, 2.9, 0.16, -3.1, 1.55, D / 2 + 2.1, 0xB08A50, { metalness: 0.5 });
    f1.box(0.16, 2.9, 0.16, 3.9, 1.55, D / 2 + 2.1, 0xB08A50, { metalness: 0.5 });
    var hs = textSign("H O T E L", 4.6, 0.75, "#2B1C08", "rgba(230,162,60,.96)", { size: 80 });
    hs.position.set(0.4, 2.35, D / 2 + 0.1);
    f1.g.add(hs);
    // 입구 조명
    f1.box(0.5, 0.06, 0.5, -1.6, 2.7, D / 2 + 1.6, 0xFFC978, { emissive: 0xFFC978, emissiveIntensity: 1.2 });
    f1.box(0.5, 0.06, 0.5, 2.4, 2.7, D / 2 + 1.6, 0xFFC978, { emissive: 0xFFC978, emissiveIntensity: 1.2 });

    // 주차장 (건물 앞 왼쪽)
    var PKX = -5.9, PKZ = 6.9;
    f1.box(5.6, 0.06, 3.4, PKX, 0.05, PKZ, 0x2A2F38);
    f1.box(5.4, 0.012, 0.06, PKX, 0.09, PKZ + 1.55, 0xD8C9A8);
    f1.box(5.4, 0.012, 0.06, PKX, 0.09, PKZ - 1.55, 0xD8C9A8);
    [PKX - 1.4, PKX + 1.4].forEach(function (x) {
      f1.box(0.06, 0.012, 3.0, x, 0.09, PKZ, 0xD8C9A8);
    });
    car(f1, PKX - 1.35, PKZ, 0x2F3E52, 0);
    car(f1, PKX + 1.35, PKZ, 0x7A2F36, 0);
    f1.box(0.55, 0.55, 0.05, PKX + 2.5, 2.1, PKZ + 0.2, 0x1C232D, { emissive: 0xE6A23C, emissiveIntensity: 0.35 });
    f1.cyl(0.045, 0.045, 1.85, 8, PKX + 2.5, 1.1, PKZ + 0.25, 0x8B939B);
    cctv(f1, PKX + 2.5, 2.55, PKZ + 0.3, Math.PI * 0.9);
    cable(f1, [[PKX + 2.5, 2.4, PKZ + 0.3], [PKX + 2.5, 2.5, 4.4], [-5.0, 2.5, 4.4], [-5.0, 1.4, 4.1]], WIRE.cctv, 0.018);

    var floors = [{ ctx: f1 }];
    for (var n = 2; n <= 4; n++) {
      var f = new Ctx(root, W, D);
      f.g.position.y = (n - 1) * FHl;
      buildHotelFloor(f, n, W, D);
      floors.push({ ctx: f });
    }

    var roof = new Ctx(root, W, D);
    buildRoofHotel(roof, W, D);
    floors[3].ctx.g.add(roof.g);
    roof.g.position.y = 2.82;

    floors.forEach(function (fl, i) {
      var lab = floorLabel(B.floorNames[i]);
      lab.position.set(-W / 2 - 0.7, 1.5, D / 2 - 0.35);
      fl.ctx.g.add(lab);
      fl.label = lab;
    });
    if (window.innerWidth < 620) {
      floors.forEach(function (fl) { if (fl.label) fl.label.visible = false; });
    }

    return { root: root, floors: floors, W: W, D: D, height: 4 * FHl };
  }

  function buildHotelFloor(f, n, W, D) {
    var P = PAL.hotel;
    // 슬라브 (다크 + 골드 띠)
    f.box(W, 0.28, D, 0, 0.14, 0, 0x39414E);
    f.lineBox(W, 0.28, D, 0, 0.14, 0, 0xE6A23C, 0.45);
    f.box(W, 0.07, 0.16, 0, 0.3, D / 2 - 0.08, P.gold, { emissive: P.gold, emissiveIntensity: 0.35 });
    // 복도 대리석
    f.box(W - 0.6, 0.05, 2.1, 0, 0.31, 0, P.corridor, { roughness: 0.35, metalness: 0.2 });
    f.box(W - 1.4, 0.012, 0.08, 0, 0.34, 0, P.gold, { emissive: P.gold, emissiveIntensity: 0.55 });
    // 객실 카펫
    [[-7.3, -0.25], [0.25, 7.3]].forEach(function (xx) {
      [1, -1].forEach(function (side) {
        f.box(xx[1] - xx[0] - 0.2, 0.05, 3.8, (xx[0] + xx[1]) / 2, 0.315, side * 3.0, P.carpet, { roughness: 0.95 });
      });
    });
    // 외벽: 뒤·왼쪽 다크, 오른쪽 틴티드 유리
    f.box(W, 2.65, 0.26, 0, 1.5, -D / 2 + 0.13, P.wall);
    f.box(W, 0.07, 0.32, 0, 2.72, -D / 2 + 0.2, P.gold);
    f.box(0.26, 2.65, D, -W / 2 + 0.13, 1.5, 0, P.wall);
    f.box(0.32, 0.07, D, -W / 2 + 0.2, 2.72, 0, P.gold);
    f.glass(D - 0.3, 2.55, W / 2 - 0.04, 1.55, 0, Math.PI / 2, 3, 1, 0.16, 0xE6A23C);
    // 앞면: 골드 난간 + 기둥
    f.box(0.34, 2.65, 0.34, -W / 2 + 0.17, 1.5, D / 2 - 0.17, P.wall2);
    f.box(0.34, 2.65, 0.34, W / 2 - 0.17, 1.5, D / 2 - 0.17, P.wall2);
    f.box(W, 0.06, 0.12, 0, 1.02, D / 2 - 0.07, P.gold, { emissive: P.gold, emissiveIntensity: 0.4 });
    f.box(W, 0.06, 0.22, 0, 0.34, D / 2 - 0.1, 0x39414E);
    f.glass(W - 0.7, 2.45, 0, 1.55, D / 2 - 0.03, 0, 6, 1, 0.08, 0xE6A23C);

    // 뒤벽 창문 (앰버 불빛)
    [[-3.8, 3.0], [3.8, 3.0], [-3.8, -3.0], [3.8, -3.0]].forEach(function (c) {
      windowPanel(f, 1.8, 1.1, c[0], 1.85, -D / 2 + 0.28, 0, 0xFFDCA8, P.gold, 0xFFC978, 0.5);
    });

    // 복도 벽 + 객실 문 (골드 프레임)
    [1.0, -1.0].forEach(function (z, si) {
      [[-7.3, -0.25], [0.25, 7.3]].forEach(function (xx) {
        var mid = (xx[0] + xx[1]) / 2;
        f.box(mid - 0.5 - xx[0], 2.5, 0.1, (xx[0] + mid - 0.5) / 2, 1.4, z, P.wall2);
        f.box(xx[1] - (mid + 0.5), 2.5, 0.1, (mid + 0.5 + xx[1]) / 2, 1.4, z, P.wall2);
        f.box(1.0, 2.14, 0.09, mid, 1.36, z, P.door);
        f.box(1.06, 0.06, 0.12, mid, 2.44, z, P.gold);
        f.box(0.05, 0.05, 0.05, mid + 0.36, 1.32, z + (si ? 0.07 : -0.07), P.gold, { emissive: P.gold, emissiveIntensity: 0.8 });
      });
    });
    // 객실 사이 벽
    f.box(0.12, 2.5, 4.0, 0.15, 1.4, 3.0, P.wall2);
    f.box(0.12, 2.5, 4.0, 0.15, 1.4, -3.0, P.wall2);

    // 객실 4개
    [[-3.8, 3.0], [3.8, 3.0], [-3.8, -3.0], [3.8, -3.0]].forEach(function (r, idx) {
      hotelRoom(f, r[0], r[1], r[1] > 0, idx);
    });

    // 복도 조명 · AP
    for (var i = -4; i <= 4; i += 2) {
      f.cyl(0.16, 0.16, 0.05, 14, i, 2.76, 0, 0xFFE2B0, { emissive: 0xFFC978, emissiveIntensity: 1.1 });
    }
    wifiAp(f, 0, 2.86, 0);
    // 복도 배선 + 전면 골드 트렁크
    cable(f, [[-7.6, 2.62, 0], [7.6, 2.62, 0]], WIRE.lan, 0.03);
    var fz2 = D / 2 + 0.05;
    cable(f, [[-7.1, 2.8, fz2], [7.1, 2.8, fz2]], WIRE.lan, 0.085);
    cable(f, [[-7.2, 0.4, fz2], [-7.2, 2.8, fz2]], WIRE.fiber, 0.042);
    cable(f, [[-7.2, 2.8, fz2], [-7.1, 2.8, fz2]], WIRE.fiber, 0.042);
    [-3.8, 3.8].forEach(function (qx) {
      f.box(0.22, 0.19, 0.16, qx, 2.63, fz2 + 0.02, 0x2B3340);
      f.box(0.08, 0.06, 0.02, qx, 2.63, fz2 + 0.11, 0xE6A23C, { emissive: 0xE6A23C, emissiveIntensity: 1.4 });
      cable(f, [[qx, 2.61, fz2], [qx, 2.68, 4.0], [qx, 2.68, 1.4], [qx + 0.4, 1.78, 1.12]], WIRE.tv, 0.03);
    });
    // 층별 다운라이트 (따뜻한 빛)
    [-5.2, -2.4, 2.4, 5.2].forEach(function (qx) {
      [[3.2], [-3.2]].forEach(function (zz) {
        f.cyl(0.13, 0.13, 0.04, 12, qx, 2.8, zz[0], 0xFFE2B0, { emissive: 0xFFC978, emissiveIntensity: 1.1 });
      });
    });
  }

  /* 호텔 객실 */
  function hotelRoom(f, cx, cz, front, idx) {
    var P = PAL.hotel;
    var dir = front ? 1 : -1;
    var innerZ = cz - dir * 2.0;
    var outerZ = cz + dir * 2.0;
    // 킹 침대 (외벽 쪽)
    kingBed(f, cx - 0.5, cz + dir * 0.55, 0, P.linen, idx % 2 ? 0x6B454E : 0x8A5B4A);
    nightstand(f, cx - 1.85, cz + dir * 0.55, 0);
    nightstand(f, cx + 0.85, cz + dir * 0.55, 0);
    // 대형 TV (복도 벽)
    tv(f, cx + 0.4, 1.62, innerZ + dir * 0.12, 1.7, 0.95, front ? 0 : Math.PI);
    f.box(1.2, 0.06, 0.3, cx + 0.4, 1.05, innerZ + dir * 0.2, 0x3A2F28);
    // 미니바
    minibar(f, cx - 2.1, innerZ + dir * 0.55, 0);
    // 티테이블 + 암체어
    teaSet(f, cx - 1.2, cz - dir * 0.9, dir > 0 ? 0 : Math.PI);
    // 욕실 (유리)
    var bx = cx + 2.35, bz = cz + dir * 1.0;
    f.box(2.2, 0.06, 2.0, bx, 0.34, bz, 0x5A6472);
    f.glass(2.2, 2.05, bx, 1.45, bz - dir * 1.0, 0, 2, 1, 0.22, 0xE6A23C);
    f.box(0.72, 0.18, 0.5, bx + 0.55, 0.95, bz + dir * 0.1, 0xF2F7FC);
    f.box(0.72, 0.5, 0.14, bx + 0.55, 1.2, bz + dir * 0.1, 0xE8EEF3);
    f.box(0.45, 0.5, 0.7, bx + 0.7, 0.6, bz + dir * 0.6, 0xF2F7FC);
    f.box(0.1, 0.1, 0.1, bx + 0.6, 2.15, bz + dir * 0.6, 0xC8D8E6);
    // 커튼
    f.box(2.4, 2.1, 0.06, cx - 0.3, 1.45, outerZ - dir * 0.05, 0x5A4136);
    // 옷장
    wardrobe(f, cx + 2.6, innerZ + dir * 0.5, 0, 0x4A3A32, 0.6, 2.0, 1.0);
    // 천장 AP + 배선
    wifiAp(f, cx, 2.85, cz);
    cable(f, [[cx, 2.75, 0], [cx, 2.5, cz - dir * 1.0], [cx + 0.4, 1.7, innerZ + dir * 0.15]], WIRE.tv, 0.016);
    cable(f, [[cx + 0.4, 1.15, innerZ + dir * 0.2], [cx + 0.4, 0.4, innerZ + dir * 0.2]], WIRE.lan, 0.014);
    f.signal(cx + 0.4, 1.62, innerZ + dir * 0.24, 0x63DFFF, 0.055);
  }

  function buildRoofHotel(r, W, D) {
    var P = PAL.hotel;
    r.box(W - 0.2, 0.16, D - 0.2, 0, 0.08, 0, P.roof, { transparent: true, opacity: 0.62, depthWrite: false });
    r.lineBox(W - 0.2, 0.16, D - 0.2, 0, 0.08, 0, 0xE6A23C, 0.5);
    // 난간
    r.box(W - 0.2, 0.5, 0.16, 0, 0.25, D / 2 - 0.15, P.wall);
    r.box(W - 0.2, 0.5, 0.16, 0, 0.25, -D / 2 + 0.15, P.wall);
    r.box(0.16, 0.5, D - 0.2, -W / 2 + 0.15, 0.25, 0, P.wall);
    r.box(0.16, 0.5, D - 0.2, W / 2 - 0.15, 0.25, 0, P.wall);
    // 발광 HOTEL 간판
    r.box(6.0, 0.18, 0.25, 0, 0.72, -D / 2 + 0.9, 0x1C232D);
    r.box(5.8, 1.3, 0.16, 0, 1.45, -D / 2 + 0.9, 0x232B36, { emissive: 0xE6A23C, emissiveIntensity: 0.18 });
    var sign = textSign("HOTEL", 5.2, 1.0, "#FFD79A", null, { size: 108 });
    sign.position.set(0, 1.45, -D / 2 + 1.0);
    r.g.add(sign);
    r.cyl(0.06, 0.06, 0.7, 8, -2.5, 0.35, -D / 2 + 0.9, 0xB08A50);
    r.cyl(0.06, 0.06, 0.7, 8, 2.5, 0.35, -D / 2 + 0.9, 0xB08A50);
    // 실외기
    r.box(1.8, 0.75, 1.0, 4.6, 0.6, -2.6, 0x2F3742);
    r.box(1.8, 0.75, 1.0, 4.6, 0.6, -1.2, 0x2F3742);
    r.box(2.2, 0.08, 1.2, 4.6, 1.0, -1.9, 0x5A6472);
    r.signal(0, 2.2, -D / 2 + 1.0, 0xFFC978, 0.1);
  }

  /* ---------------------------------------------------------
     6. 건물 ③ 사무실·기업 (실버·스카이블루)
     --------------------------------------------------------- */
  function buildOffice(B) {
    var P = PAL.office;
    var W = 16, D = 11, root = new T.Group();
    B.W = W; B.D = D;
    var FHl = B.fh;

    var site = new Ctx(root, W, D);
    site.box(W + 4, 0.16, D + 4, 0, -0.08, 0.6, 0x101A24, { roughness: 0.95 });
    site.lineBox(W + 4, 0.16, D + 4, 0, -0.08, 0.6, 0x4E7C9E, 0.35);

    // ---- 1층 로비 ----
    var f1 = new Ctx(root, W, D);
    f1.box(W, 0.32, D, 0, 0.16, 0, 0xB9C7D4);
    f1.lineBox(W, 0.32, D, 0, 0.16, 0, 0x8FD8FF, 0.5);
    f1.box(W - 0.8, 0.06, D - 0.8, 0, 0.35, 0, 0x8FA3B6, { roughness: 0.4, metalness: 0.12 });
    f1.box(5.2, 0.02, 4.4, 0, 0.38, 0.4, 0x6E8299);
    f1.box(3.2, 0.015, 1.6, 2.4, 0.39, 1.4, 0x51667A);
    // 뒤벽: 다크 블루 패널 + 로고
    f1.box(W, 2.95, 0.26, 0, 1.48, -D / 2 + 0.13, P.frameDark);
    f1.box(W, 0.5, 0.06, 0, 2.92, -D / 2 + 0.28, P.glass, { emissive: P.glass, emissiveIntensity: 0.22 });
    f1.box(6.6, 2.5, 0.14, -2.0, 1.56, -D / 2 + 0.32, 0x1B2B3B);
    var logo = textSign("OFFICE", 4.2, 0.95, "#BFEFFF", null, { size: 96 });
    logo.position.set(-2.0, 1.9, -D / 2 + 0.42);
    f1.g.add(logo);
    // 리셉션
    f1.box(3.6, 1.02, 0.9, 2.4, 0.86, 1.9, P.white);
    f1.box(3.7, 0.08, 1.0, 2.4, 1.4, 1.88, P.frameDark);
    f1.box(3.6, 0.34, 0.05, 2.4, 0.55, 2.35, P.glass, { emissive: P.glass, emissiveIntensity: 0.25 });
    f1.box(0.5, 0.34, 0.05, 1.4, 1.36, 1.8, 0x1B2530);
    f1.box(0.46, 0.3, 0.02, 1.4, 1.36, 1.84, 0x35C4FF, { emissive: 0x35C4FF, emissiveIntensity: 0.8 });
    deskPhone(f1, 3.1, 1.18, 2.0, 0.2);
    f1.box(0.2, 0.14, 0.16, 2.1, 1.5, 2.0, 0x1B2530);
    // 로비 다운라이트
    [[-5.0, 0.5], [-2.0, 0.5], [1.0, 0.5], [4.0, 0.5], [-3.0, 3.2], [1.6, 3.2]].forEach(function (p) {
      f1.cyl(0.22, 0.22, 0.05, 14, p[0], 3.0, p[1], 0xEAF7FF, { emissive: 0xCFEFFF, emissiveIntensity: 1.1 });
    });
    // 출입 게이트 3개
    [-1.6, 0, 1.6].forEach(function (x) {
      speedGate(f1, x, 3.2, 0);
    });
    // 대기 소파
    sofa(f1, 6.3, 1.0, 2.4, Math.PI);
    sofa(f1, 6.3, 3.2, 2.4, 0);
    f1.box(1.3, 0.34, 0.8, 4.6, 0.33, 2.1, 0xC3D2DE);
    plant(f1, -6.6, 3.6, 1.2);
    plant(f1, 7.0, -3.4, 1.2);
    plant(f1, 4.6, 3.9, 1.0);
    // 엘리베이터
    [-1.0, 0.6].forEach(function (x) {
      f1.box(1.2, 2.5, 1.4, x, 1.35, -4.6, 0x3A4C5C);
      f1.box(0.55, 2.3, 0.06, x, 1.3, -3.9, 0xA9BCCB, { metalness: 0.6, roughness: 0.35 });
      f1.box(0.04, 2.3, 0.02, x, 1.3, -3.86, 0x0E1925);
    });
    // 보안 모니터 (CCTV 관제)
    f1.box(2.4, 0.1, 0.5, 5.6, 2.1, -4.3, 0x2A3947);
    for (var si = 0; si < 3; si++) {
      f1.box(0.66, 0.42, 0.04, 4.9 + si * 0.72, 1.86, -4.28, 0x0B1520);
      f1.box(0.6, 0.36, 0.02, 4.9 + si * 0.72, 1.86, -4.25, 0x4CD8C8, { emissive: 0x4CD8C8, emissiveIntensity: 0.7 });
    }
    // 로비 커튼월
    f1.glass(W - 0.3, 2.85, 0, 1.62, D / 2 - 0.05, 0, 8, 1, 0.08, 0xBFD4E2);
    f1.glass(D - 0.3, 2.85, W / 2 - 0.05, 1.62, 0, Math.PI / 2, 6, 1, 0.14, 0xBFD4E2);
    f1.box(0.36, 2.95, 0.36, -W / 2 + 0.18, 1.62, D / 2 - 0.18, P.frame);
    f1.box(0.36, 2.95, 0.36, W / 2 - 0.18, 1.62, D / 2 - 0.18, P.frame);
    // 캐노피
    f1.box(8.4, 0.18, 2.4, 0, 3.05, D / 2 + 0.7, P.frameDark);
    f1.box(8.0, 0.05, 2.0, 0, 2.94, D / 2 + 0.7, P.light, { emissive: P.light, emissiveIntensity: 0.9 });
    f1.box(0.16, 3.1, 0.16, -4.1, 1.55, D / 2 + 1.8, P.frame);
    f1.box(0.16, 3.1, 0.16, 4.1, 1.55, D / 2 + 1.8, P.frame);
    cctv(f1, -7.9, 2.9, 4.9, Math.PI * 0.72);
    // 로비 배선: 게이트 · CCTV · 리셉션
    cable(f1, [[-7.9, 2.8, 4.9], [-7.9, 3.0, 4.2], [-6.6, 3.0, 2.0], [-1.6, 2.95, 2.0], [-1.6, 1.2, 3.0]], WIRE.cctv, 0.02);
    cable(f1, [[0, 3.0, 2.0], [2.4, 2.6, 2.6], [2.4, 1.5, 2.1]], WIRE.lan, 0.02);
    cable(f1, [[-6.8, 3.1, -3.4], [-6.8, 2.9, 0.0], [5.6, 2.9, 0.0], [5.6, 2.2, -4.2]], WIRE.cctv, 0.018);

    var floors = [{ ctx: f1 }];
    var f2 = new Ctx(root, W, D);
    f2.g.position.y = FHl;
    buildOfficeFloor2(f2, W, D);
    floors.push({ ctx: f2 });

    var f3 = new Ctx(root, W, D);
    f3.g.position.y = FHl * 2;
    buildOfficeFloor3(f3, W, D);
    floors.push({ ctx: f3 });

    var roof = new Ctx(root, W, D);
    buildRoofOffice(roof, W, D);
    floors[2].ctx.g.add(roof.g);
    roof.g.position.y = 2.9;

    floors.forEach(function (fl, i) {
      var lab = floorLabel(B.floorNames[i]);
      lab.position.set(-W / 2 - 0.7, 1.5, D / 2 - 0.35);
      fl.ctx.g.add(lab);
      fl.label = lab;
    });
    if (window.innerWidth < 620) {
      floors.forEach(function (fl) { if (fl.label) fl.label.visible = false; });
    }

    return { root: root, floors: floors, W: W, D: D, height: 3 * FHl };
  }

  /* 사무실 층 공통 외피 (커튼월 컷어웨이) */
  function officeShell(f, W, D, fh) {
    var P = PAL.office;
    f.box(W, 0.28, D, 0, 0.14, 0, 0xB9C7D4);
    f.lineBox(W, 0.28, D, 0, 0.14, 0, 0x8FD8FF, 0.45);
    f.box(W - 0.4, 0.05, D - 0.4, 0, 0.315, 0, P.floor, { roughness: 0.45, metalness: 0.08 });
    // 뒤벽: 다크 블루 패널 + 가로 유리 밴드
    f.box(W, fh, 0.26, 0, fh / 2 + 0.16, -D / 2 + 0.13, P.frameDark);
    f.box(W - 0.4, 0.72, 0.06, 0, 2.25, -D / 2 + 0.28, P.glass, { emissive: P.glass, emissiveIntensity: 0.2 });
    f.box(W - 0.4, 0.72, 0.06, 0, 1.2, -D / 2 + 0.28, P.glass, { emissive: P.glass, emissiveIntensity: 0.2 });
    // 왼벽: 실버 프레임
    f.box(0.26, fh, D, -W / 2 + 0.13, fh / 2 + 0.16, 0, P.frame);
    f.box(0.06, 0.5, D - 0.3, -W / 2 + 0.28, 2.4, 0, P.glass, { emissive: P.glass, emissiveIntensity: 0.18 });
    // 오른벽 · 앞면: 커튼월 유리
    f.glass(D - 0.3, fh - 0.15, W / 2 - 0.05, fh / 2 + 0.18, 0, Math.PI / 2, 6, 1, 0.15, 0xBFD4E2);
    f.glass(W - 0.4, fh - 0.15, 0, fh / 2 + 0.18, D / 2 - 0.05, 0, 8, 1, 0.08, 0xBFD4E2);
    // 코너 기둥 + 바닥 엣지
    f.box(0.36, fh, 0.36, -W / 2 + 0.18, fh / 2 + 0.16, D / 2 - 0.18, P.frame);
    f.box(0.36, fh, 0.36, W / 2 - 0.18, fh / 2 + 0.16, D / 2 - 0.18, P.frame);
    f.box(W, 0.08, 0.14, 0, 0.3, D / 2 - 0.07, P.frame);
    // 코어
    f.box(3.2, fh, 3.4, -6.4, fh / 2 + 0.16, -3.4, P.wall);
    f.box(3.2, fh, 0.2, -6.4, fh / 2 + 0.16, -1.6, P.frame);
    f.box(0.9, 2.1, 0.08, -6.4, 1.2, -1.52, 0x5D6F80);
    // 천장 조명
    f.box(W - 1.2, 0.05, 0.16, 0, fh + 0.05, 0, P.light, { emissive: P.light, emissiveIntensity: 1.0 });
  }

  function buildOfficeFloor2(f, W, D) {
    var P = PAL.office;
    officeShell(f, W, D, 2.9);
    // 오픈 오피스 카펫
    f.box(9.8, 0.05, 8.4, 2.2, 0.315, 0.2, 0xA7B9C9, { roughness: 0.95 });
    f.box(9.6, 0.012, 2.2, 2.2, 0.345, -1.7, 0x8FA5B8);
    f.box(9.6, 0.012, 0.08, 2.2, 0.35, 0.0, 0x6E8299);
    // 워크스테이션 10석
    [-1.7, 1.7].forEach(function (z, r) {
      for (var i = 0; i < 5; i++) {
        var x = 0.4 + i * 1.95;
        workstation(f, x, z, r === 0 ? 0 : Math.PI, {});
      }
    });
    // 파티션
    f.box(9.6, 1.15, 0.08, 4.3, 0.9, 0.02, 0xBFD0DC);
    // 공용 복합기 · 팩스 코너 (뒤쪽)
    printerMF(f, 6.9, -4.0, -Math.PI / 2);
    f.box(1.3, 0.72, 0.7, 6.9, 0.68, -2.6, 0xE3EBF2);
    f.box(0.4, 0.3, 0.3, 6.9, 1.18, -2.6, 0xF6F1E7);
    f.box(0.24, 0.05, 0.3, 6.9, 1.0, -2.86, 0x8C9AA8);
    // 유리 회의실 (앞쪽 왼쪽 · 청록)
    var MX = -4.4, MZ = 2.5;
    f.box(4.8, 0.05, 4.2, MX, 0.33, MZ, 0x9FB2C2);
    f.glass(4.8, 2.5, MX, 1.44, MZ + 2.1, 0, 3, 1, 0.3, P.teal);
    f.glass(4.2, 2.5, MX + 2.4, 1.44, MZ, Math.PI / 2, 2, 1, 0.3, P.teal);
    f.box(4.8, 2.5, 0.1, MX, 1.44, MZ - 2.1, P.wall);
    // 회의 테이블 + 의자
    f.box(3.2, 0.09, 1.25, MX, 0.78, MZ, 0xE9E2D4);
    f.box(0.5, 0.72, 0.26, MX - 1.2, 0.4, MZ, P.metal);
    f.box(0.5, 0.72, 0.26, MX + 1.2, 0.4, MZ, P.metal);
    [[-1.05, -0.95], [0, -1.0], [1.05, -0.95], [-1.05, 0.95], [0, 1.0], [1.05, 0.95]].forEach(function (p) {
      chair(f, MX + p[0], MZ + p[1], p[1] > 0 ? Math.PI : 0, 0x2C3E50);
    });
    // 회의실 대형 모니터 (벽면)
    f.box(2.1, 1.2, 0.06, MX, 1.85, MZ - 1.94, 0x0B1520);
    f.box(2.0, 1.1, 0.02, MX, 1.85, MZ + 1.99, 0x35C4FF, { emissive: 0x35C4FF, emissiveIntensity: 0.85 });
    // 컨퍼런스 폰 + 노트북
    confPhone(f, MX, 0.84, MZ + 0.1);
    f.box(0.44, 0.03, 0.3, MX + 0.7, 0.84, MZ - 0.15, 0x2A3947);
    f.box(0.42, 0.28, 0.02, MX + 0.7, 0.98, MZ - 0.29, 0x35C4FF, { emissive: 0x35C4FF, emissiveIntensity: 0.6 });
    // 화이트보드
    f.box(1.8, 1.05, 0.04, MX + 4.0, 1.7, MZ - 0.6, 0xF6FAFD);
    // 회의실 AP
    wifiAp(f, MX, 2.95, MZ);
    // 탕비실
    f.box(2.4, 0.9, 0.8, -5.6, 0.76, 3.6, 0xE4EDF5);
    f.box(0.5, 0.55, 0.45, -6.1, 1.5, 3.6, 0x2A3947);
    f.cyl(0.16, 0.16, 0.9, 12, -5.0, 1.4, 3.6, 0xCFE6F5);
    plant(f, -6.9, 3.4, 1.2);
    plant(f, 7.2, 3.6, 1.2);
    // 배선: 회의실 · 복합기 · 자리
    // 전면 케이블 트레이 + 각 자리 드롭
    f.box(W - 1.2, 0.12, 0.26, 0, 2.8, 5.3, P.metal);
    cable(f, [[-6.8, 2.9, 5.42], [6.8, 2.9, 5.42]], WIRE.lan, 0.07);
    [-1.0, 0.95, 2.9, 4.85].forEach(function (qx) {
      f.box(0.22, 0.17, 0.15, qx, 2.76, 5.34, P.frameDark);
      f.box(0.08, 0.06, 0.02, qx, 2.76, 5.43, 0x63DFFF, { emissive: 0x63DFFF, emissiveIntensity: 1.3 });
      cable(f, [[qx, 2.74, 5.38], [qx, 2.84, 4.2], [qx, 2.84, 1.8], [qx, 1.2, 1.76]], WIRE.lan, 0.03);
    });
    cable(f, [[-6.4, 2.8, -1.4], [-6.4, 2.8, MZ], [MX, 2.7, MZ], [MX, 1.95, MZ + 1.8]], WIRE.lan, 0.018);
    cable(f, [[MX - 2.0, 2.8, MZ + 1.9], [-1.0, 2.85, 1.0], [6.9, 2.8, -3.2], [6.9, 1.5, -3.7]], WIRE.lan, 0.018);
    cable(f, [[-1.7, 2.85, 1.7], [4.3, 2.85, 1.7], [4.3, 0.85, 1.7]], WIRE.lan, 0.016);
  }

  function buildOfficeFloor3(f, W, D) {
    var P = PAL.office;
    officeShell(f, W, D, 2.9);
    f.box(8.2, 0.05, 8.4, 1.6, 0.315, 0.2, 0xA7B9C9, { roughness: 0.95 });
    f.box(8.0, 0.012, 2.2, 1.6, 0.345, -1.6, 0x8FA5B8);
    // 6석
    [-1.4, 1.6, 4.6].forEach(function (x) {
      [-1.6, 1.6].forEach(function (z) {
        workstation(f, x, z, z < 0 ? 0 : Math.PI, {});
      });
    });
    // 전산실 (유리)
    var SX = 5.6, SZ = -3.1;
    f.box(4.4, 0.06, 3.6, SX, 0.34, SZ, 0x1B2C3D);
    f.glass(4.4, 2.4, SX, 1.4, SZ + 1.8, 0, 3, 1, 0.2, P.teal);
    f.glass(3.6, 2.4, SX - 2.2, 1.4, SZ, Math.PI / 2, 2, 1, 0.2, P.teal);
    f.box(4.4, 2.4, 0.1, SX, 1.4, SZ - 1.8, P.wall);
    serverRack(f, SX - 0.9, SZ - 0.6, 0, 2.0);
    serverRack(f, SX + 0.1, SZ - 0.6, 0, 2.0);
    serverRack(f, SX + 1.1, SZ - 0.6, 0, 2.0);
    // 방화벽 · 냉각
    f.box(0.7, 1.2, 0.6, SX - 1.3, 0.92, SZ + 1.1, 0x1D3145, { metalness: 0.4 });
    f.box(0.9, 0.9, 0.7, SX + 1.5, 0.94, SZ + 1.1, 0xE3EDF6);
    f.box(0.24, 0.06, 0.02, SX - 1.3, 1.15, SZ + 1.41, 0x63F2A8, { emissive: 0x63F2A8, emissiveIntensity: 1 });
    // 케이블 트레이
    f.box(0.3, 0.1, 3.4, SX, 2.7, SZ, P.metal);
    f.box(3.6, 0.1, 0.3, SX - 1.7, 2.7, SZ + 1.6, P.metal);
    cable(f, [[SX - 0.9, 2.0, SZ - 0.6], [SX - 0.9, 2.7, SZ - 0.6], [SX - 3.4, 2.7, SZ + 1.6], [-6.4, 2.7, 1.0]], WIRE.fiber, 0.022);
    cable(f, [[SX + 1.1, 2.0, SZ - 0.6], [SX + 1.1, 2.7, SZ - 0.6], [SX, 2.7, SZ + 1.6], [4.6, 2.7, 1.65], [4.6, 0.85, 1.65]], WIRE.lan, 0.018);
    f.signal(SX, 1.55, SZ - 0.2, 0x6FE6FF, 0.09);
    // 대표실 (유리)
    f.box(4.2, 0.05, 3.2, -3.4, 0.335, 3.3, 0xB4C2CE);
    f.glass(4.2, 2.3, -3.4, 1.4, 1.68, 0, 3, 1, 0.18, P.teal);
    f.box(4.2, 2.3, 0.1, -3.4, 1.4, -1.65, P.wall);
    f.box(1.9, 0.08, 0.85, -3.4, 0.78, 3.4, 0xE2D6C4);
    chair(f, -3.4, 2.5, Math.PI, 0x3B2C24);
    f.box(0.7, 1.5, 0.5, -5.2, 1.0, 4.3, 0x8B6A49);
    plant(f, -1.0, 3.8, 1.1);
    plant(f, 8.2, 3.5, 1.2);
    // 층 배선 트레이
    f.box(W - 1.0, 0.08, 0.22, 0, 2.86, 0, P.metal);
    f.box(W - 1.2, 0.12, 0.26, 0, 2.8, 5.3, P.metal);
    cable(f, [[-6.8, 2.9, 5.42], [6.8, 2.9, 5.42]], WIRE.lan, 0.07);
    [-1.4, 0.6, 2.6, 4.6].forEach(function (qx) {
      f.box(0.22, 0.17, 0.15, qx, 2.76, 5.34, P.frameDark);
      f.box(0.08, 0.06, 0.02, qx, 2.76, 5.43, 0x63DFFF, { emissive: 0x63DFFF, emissiveIntensity: 1.3 });
      cable(f, [[qx, 2.74, 5.38], [qx, 2.84, 4.2], [qx, 2.84, 1.65], [qx, 1.2, 1.62]], WIRE.lan, 0.03);
    });
  }

  function buildRoofOffice(r, W, D) {
    var P = PAL.office;
    r.box(W - 0.2, 0.16, D - 0.2, 0, 0.08, 0, 0x9FB0BF, { transparent: true, opacity: 0.6, depthWrite: false });
    r.lineBox(W - 0.2, 0.16, D - 0.2, 0, 0.08, 0, 0x8FD8FF, 0.5);
    r.box(W - 0.2, 0.5, 0.16, 0, 0.25, D / 2 - 0.15, P.frame);
    r.box(W - 0.2, 0.5, 0.16, 0, 0.25, -D / 2 + 0.15, P.frame);
    r.box(0.16, 0.5, D - 0.2, -W / 2 + 0.15, 0.25, 0, P.frame);
    r.box(0.16, 0.5, D - 0.2, W / 2 - 0.15, 0.25, 0, P.frame);
    // 옥상 사인
    r.box(4.4, 0.18, 0.3, 0, 0.6, -D / 2 + 1.0, P.frameDark);
    r.box(4.2, 0.9, 0.14, 0, 1.15, -D / 2 + 1.0, 0x2A3947);
    var sign = textSign("OFFICE", 3.8, 0.7, "#CDEFFF", null, { size: 104 });
    sign.position.set(0, 1.15, -D / 2 + 1.08);
    r.g.add(sign);
    r.cyl(0.06, 0.06, 0.5, 8, -1.8, 0.28, -D / 2 + 1.0, P.frame);
    r.cyl(0.06, 0.06, 0.5, 8, 1.8, 0.28, -D / 2 + 1.0, P.frame);
    // 실외기 · 안테나
    r.box(1.9, 0.75, 1.0, 5.6, 0.6, -3.0, 0xBFCDD8);
    r.box(1.9, 0.75, 1.0, 5.6, 0.6, -1.6, 0xBFCDD8);
    r.cyl(0.05, 0.05, 2.6, 8, -6.4, 1.5, -3.6, P.metal);
    r.box(1.0, 0.04, 0.04, -6.4, 2.5, -3.6, P.metal);
    r.signal(-6.4, 2.8, -3.6, 0x8FD8FF, 0.1);
  }

  /* 케이블 위를 흐르는 데이터 점 */
  var flowDots = [];
  function buildFlowDots(built) {
    flowDots = [];
    built.floors.forEach(function (fl, fi) {
      var flows = fl.ctx._flows;
      if (!flows) return;
      flows.forEach(function (flw, k) {
        var geo = new T.SphereGeometry(0.11, 10, 8);
        var mat = new T.MeshBasicMaterial({ color: flw.color, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false });
        var mesh = new T.Mesh(geo, mat);
        mesh.userData.keep = true;
        fl.ctx.g.add(mesh);
        flowDots.push({ mesh: mesh, curve: flw.curve, t: (k * 0.37) % 1, speed: 0.22 + 0.05 * k, mat: mat });
      });
    });
  }
  function clearFlowDots() {
    flowDots.forEach(function (d) { if (d.mesh.parent) d.mesh.parent.remove(d.mesh); d.mesh.geometry.dispose(); d.mat.dispose(); });
    flowDots = [];
  }

  /* ---------------------------------------------------------
     6. 장면 관리
     --------------------------------------------------------- */
  var state = {
    ind: "oneroom",
    B: null,
    building: null,
    floorSel: 0,
    explode: false,
    selected: null,
    autoRotate: true,
    basket: []
  };

  var pinEls = [];
  var marker = null;
  var suppressFrame = false;

  function buildMarker() {
    var g = new T.Group();
    var ringMat = new T.MeshBasicMaterial({ color: 0xFF8A3D, transparent: true, opacity: 0.95, side: T.DoubleSide, depthWrite: false });
    var ring = new T.Mesh(new T.RingGeometry(0.5, 0.58, 48), ringMat);
    ring.rotation.x = -Math.PI / 2;
    g.add(ring);
    var ring2 = new T.Mesh(new T.RingGeometry(0.66, 0.69, 48), new T.MeshBasicMaterial({ color: 0xFFC09A, transparent: true, opacity: 0.5, side: T.DoubleSide, depthWrite: false }));
    ring2.rotation.x = -Math.PI / 2;
    g.add(ring2);
    var standGeo = new T.CylinderGeometry(0.012, 0.012, 1, 6);
    var standMat = new T.MeshBasicMaterial({ color: 0xFFB08A, transparent: true, opacity: 0.45, depthWrite: false });
    var stand = new T.Mesh(standGeo, standMat);
    stand.name = "stand";
    g.add(stand);
    g.visible = false;
    scene.add(g);
    return { g: g, ring: ring, ring2: ring2, stand: stand };
  }

  function disposeRoot(root) {
    var mats = new Set(), geos = new Set(), texs = new Set();
    root.traverse(function (o) {
      if (o.geometry) geos.add(o.geometry);
      if (o.material) {
        (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) { mats.add(m); if (m.map && m.map !== shadowTex) texs.add(m.map); });
      }
      if (o.userData && o.userData.dispose) o.userData.dispose();
    });
    geos.forEach(function (g) { g.dispose(); });
    mats.forEach(function (m) { m.dispose(); });
    texs.forEach(function (t) { t.dispose(); });
  }

  function setIndustry(key, opts) {
    opts = opts || {};
    if (state.building) {
      scene.remove(state.building.root);
      disposeRoot(state.building.root);
      state.building = null;
    }
    clearPulses();
    clearFlowDots();
    pinEls.forEach(function (p) { p.el.remove(); });
    pinEls = [];
    state.ind = key;
    state.B = BUILDINGS[key];
    var B = state.B;
    var built = B.build(B);
    B = state.B;
    state.building = built;
    scene.add(built.root);
    built.root.updateMatrixWorld(true);
    buildFlowDots(built);
    built.floors.forEach(function (fl) { mergeCtx(fl.ctx); });
    built.box = new T.Box3();
    built.floors.forEach(function (fl) { built.box.expandByObject(fl.ctx.g); });
    built.root.children.forEach(function (ch) {
      if (ch.isGroup && !built.floors.some(function (fl) { return fl.ctx.g === ch; })) {
        var tmp = new Ctx(null, 0, 0);
        tmp.g = ch;
        tmp.mats = [];
        mergeCtx(tmp);
      }
    });

    // 바닥 그림자
    if (!built.root.userData.shadow) {
      var sh = new T.Mesh(new T.PlaneGeometry(B.W * 1.5, B.D * 1.7),
        new T.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.75, depthWrite: false }));
      sh.rotation.x = -Math.PI / 2;
      sh.position.set(0, 0.005, 0.2);
      built.root.add(sh);
      built.root.userData.shadow = sh;
    }

    // 핀 DOM
    B.pins.forEach(function (pin) {
      var el = document.createElement("button");
      el.className = "pin";
      el.type = "button";
      el.dataset.side = pin.side;
      el.dataset.id = pin.id;
      el.setAttribute("aria-label", B.floorNames[pin.floor - 1] + " " + pin.title);
      el.innerHTML = '<span class="pulse"></span><span class="dot">' + iconSvg(pin.icon) + '</span><span class="lbl">' + pin.title + "</span>";
      el.addEventListener("click", function (ev) {
        ev.stopPropagation();
        selectPin(pin);
      });
      pinsEl.appendChild(el);
      pinEls.push({ pin: pin, el: el });
    });

    // 층 버튼
    buildFloorButtons(built.floors.length);
    state.floorSel = 0;
    state.explode = false;
    state.selected = null;
    if (marker) marker.g.visible = false;

    // 헤더
    $("#bName").childNodes[0].nodeValue = B.name + " ";
    $("#bNameSub").textContent = B.nameSub;
    $("#bMeta").innerHTML = B.meta.map(function (m) { return "<em>" + m + "</em>"; }).join("");

    // 카드 기본값
    showInfoCard(B.info);
    document.querySelectorAll(".tab").forEach(function (t) {
      t.setAttribute("aria-selected", String(t.dataset.ind === key));
    });

    // 조명 · 카메라
    applyBuildingLight(key);
    pinsDirty = true;
    applyDefaultView(!!opts.instant);
    setTimeout(function () {
      loadingEl.classList.add("hide");
      loadingEl.style.display = "none";
    }, 2500);
    hideHintSoon();
  }

  function buildFloorButtons(n) {
    var bar = $("#floorbar");
    bar.innerHTML = '<button class="fbtn" data-floor="0" aria-pressed="true">전체</button>';
    for (var i = 1; i <= n; i++) {
      var b = document.createElement("button");
      b.className = "fbtn";
      b.dataset.floor = String(i);
      b.setAttribute("aria-pressed", "false");
      b.textContent = i + "층";
      bar.appendChild(b);
    }
    var sp = document.createElement("button");
    sp.className = "fbtn sep";
    sp.id = "btnExplode";
    sp.setAttribute("aria-pressed", "false");
    sp.title = "층을 위로 펼쳐 보기";
    sp.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" style="width:12px;height:12px;vertical-align:-2px"><path d="M12 3v18M7 7l5-4 5 4M7 17l5 4 5-4"/></svg> 펼치기';
    bar.appendChild(sp);

    $$(".fbtn", bar).forEach(function (b) {
      b.addEventListener("click", function () {
        if (b.id === "btnExplode") {
          state.explode = !state.explode;
          if (state.explode) state.floorSel = 0;
          b.setAttribute("aria-pressed", String(state.explode));
          syncFloorButtons();
          if (!suppressFrame) frameView({});
          return;
        }
        var f = parseInt(b.dataset.floor, 10);
        state.floorSel = f;
        state.explode = false;
        syncFloorButtons();
        if (!suppressFrame) frameView({ floor: f || null });
      });
    });
  }

  function syncFloorButtons() {
    $$(".fbtn").forEach(function (b) {
      if (b.id === "btnExplode") { b.setAttribute("aria-pressed", String(state.explode)); return; }
      var f = parseInt(b.dataset.floor, 10);
      b.setAttribute("aria-pressed", String(!state.explode && state.floorSel === f));
    });
  }

  /* 층 펼침/투명 애니메이션 대상 계산 */
  function floorTarget(i) {
    var n = i + 1;
    if (state.explode) return { y: i * 1.45, fade: 1 };
    if (state.floorSel > 0) {
      if (n === state.floorSel) return { y: 0, fade: 1 };
      if (n > state.floorSel) return { y: (n - state.floorSel) * 1.75, fade: 0.14 };
      return { y: 0, fade: 0.34 };
    }
    return { y: 0, fade: 1 };
  }

  function applyFade(fl, fade) {
    fl.ctx.mats.forEach(function (m) {
      var base = m.userData.baseOpacity == null ? 1 : m.userData.baseOpacity;
      var op = base * fade;
      if (op < 0.995) {
        m.transparent = true;
        m.opacity = op;
        m.depthWrite = false;
      } else {
        m.opacity = base;
        m.transparent = m.userData.baseTransparent;
        m.depthWrite = m.userData.baseDepthWrite;
      }
    });
    if (fl.label) {
      fl.label.material.opacity = Math.min(1, fade * 1.15);
    }
  }

  /* ---------------------------------------------------------
     7. 핀 / 카드 / 카메라
     --------------------------------------------------------- */
  var ICON_TITLES = {
    plug: "통신 단자", wifi: "와이파이", tv: "TV", cable: "배선", camera: "CCTV",
    server: "서버", desk: "오피스", phone: "전화", bed: "객실", meeting: "회의실", gate: "출입"
  };

  function showInfoCard(info) {
    $("#pinFloor").textContent = "건물 안내";
    $("#pinKicker").textContent = info.kicker || "눌러서 확인";
    $("#pinIc").innerHTML = iconSvg("server");
    $("#pinTitle").textContent = info.title;
    $("#pinSub").textContent = info.sub;
    $("#pinPts").innerHTML = info.pts.map(function (p) { return "<li>" + p + "</li>"; }).join("");
    $("#pinTags").innerHTML = info.tags.map(function (t) { return "<span>" + t + "</span>"; }).join("");
    $("#btnAdd").dataset.key = "";
    $("#btnAdd").dataset.title = info.title;
    $("#btnAdd").dataset.floor = "";
    $("#btnAdd").innerHTML = "<span>+</span> 이 건물 상담에 담기";
  }

  function showPinCard(B, pin) {
    $("#pinFloor").textContent = B.floorNames[pin.floor - 1];
    $("#pinKicker").textContent = pin.kicker;
    $("#pinIc").innerHTML = iconSvg(pin.icon);
    $("#pinTitle").textContent = pin.title;
    $("#pinSub").textContent = pin.sub;
    $("#pinPts").innerHTML = pin.pts.map(function (p) { return "<li>" + p + "</li>"; }).join("");
    $("#pinTags").innerHTML = pin.tags.map(function (t) { return "<span>" + t + "</span>"; }).join("");
    $("#btnAdd").dataset.key = state.ind + ":" + pin.id;
    $("#btnAdd").dataset.title = pin.title;
    $("#btnAdd").dataset.floor = String(pin.floor);
    $("#btnAdd").innerHTML = "<span>+</span> 견적 상담에 담기";
  }

  function pinWorld(pin) {
    var fl = state.building.floors[pin.floor - 1];
    var y = fl.ctx.g.position.y + pin.at[1];
    return new T.Vector3(pin.at[0], y, pin.at[2]);
  }

  function selectPin(pin) {
    var B = state.B;
    state.selected = pin;
    pinEls.forEach(function (pe) {
      pe.el.classList.toggle("sel", pe.pin === pin);
    });
    showPinCard(B, pin);

    // 해당 층을 열어서 안이 보이게
    if (pin.floor > 0) {
      state.explode = false;
      state.floorSel = pin.floor;
      suppressFrame = true;
      syncFloorButtons();
      suppressFrame = false;
    }

    // 자동 회전 정지
    if (state.autoRotate) setAutoRotate(false);
    document.getElementById("hintBar").classList.add("fade");

    pinsDirty = true;
    var p = pinWorld(pin);
    frameView({ floor: pin.floor, focusX: pin.at[0] * 0.45, focusZ: pin.at[2] * 0.25 });
    spawnPulse(p, pin.icon === "wifi" ? 0x6FE6FF : 0xFF9A62, pin.icon === "server" || pin.icon === "plug");
    updateMarker();
  }

  function updateMarker() {
    if (!marker) return;
    if (!state.selected) { marker.g.visible = false; return; }
    var pin = state.selected;
    var fl = state.building.floors[pin.floor - 1];
    var baseY = fl.ctx.g.position.y + 0.32;
    var p = pinWorld(pin);
    marker.g.visible = true;
    marker.g.position.set(p.x, p.y, p.z);
    var h = Math.max(0.35, p.y - baseY);
    marker.stand.position.y = -h / 2;
    marker.stand.scale.y = h;
  }

  /* --- 카메라 이동 --- */
  var camAnim = null;
  function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function focusOn(worldPos, dist) {
    dist = dist || 20;
    var dir = new T.Vector3().subVectors(camera.position, controls.target);
    dir.y = 0;
    if (dir.lengthSq() < 0.001) dir.set(1, 0, 1);
    dir.normalize();
    var to = worldPos.clone().addScaledVector(dir, dist * 0.92).add(new T.Vector3(0, dist * 0.8, 0));
    flyTo(to, worldPos.clone().add(new T.Vector3(0, 0.2, 0)), 950);
  }

  /* 건물 전체 / 한 층에 맞춰 카메라 잡기 */
  function frameView(opts) {
    opts = opts || {};
    var b = state.building;
    if (!b || !b.box) { applyDefaultView(opts.instant); return; }
    var box = b.box;
    var c = box.getCenter(new T.Vector3());
    var sz = box.getSize(new T.Vector3());
    var vfov = camera.fov * Math.PI / 180;
    var aspect = viewAspect();
    var hfov = 2 * Math.atan(Math.tan(vfov / 2) * aspect);
    var halfMin = Math.min(vfov, hfov) / 2;
    var azim = opts.azim == null ? 0.72 : opts.azim;
    var elev = opts.elev == null ? 0.46 : opts.elev;
    var dist, tgt;

    if (opts.floor) {
      tgt = new T.Vector3(opts.focusX || 0, (opts.floor - 1) * state.B.fh + 1.25, opts.focusZ || 0);
      var w = Math.max(sz.x, sz.z * 1.3) * 0.5;
      dist = w / Math.tan(halfMin) * 1.02;
      if (aspect < 0.95) dist *= 1.12;
    } else {
      var R = 0.5 * Math.max(sz.x, sz.y * 1.3, sz.z * 1.55);
      if (state.explode) R += 2.0;
      dist = R / Math.sin(halfMin) * 1.0;
      tgt = new T.Vector3(0, c.y * (state.explode ? 1.04 : 0.9), 0);
    }
    var dir = new T.Vector3(Math.sin(azim) * Math.cos(elev), Math.sin(elev), Math.cos(azim) * Math.cos(elev));
    var pos = tgt.clone().addScaledVector(dir, dist);
    if (opts.instant) {
      camera.position.copy(pos);
      controls.target.copy(tgt);
      camera.lookAt(tgt);
      controls.update();
    } else {
      flyTo(pos, tgt, 820);
    }
  }

  function flyTo(pos, target, dur) {
    camAnim = {
      from: camera.position.clone(),
      fromT: controls.target.clone(),
      to: pos.clone(),
      toT: target.clone(),
      t: 0,
      dur: dur || 900,
      start: (window.performance && performance.now) ? performance.now() : Date.now()
    };
    controls.enabled = false;
  }

  function stepCamAnim() {
    if (!camAnim) return;
    var now = (window.performance && performance.now) ? performance.now() : Date.now();
    camAnim.t = (now - camAnim.start) / camAnim.dur;
    var k = easeInOut(Math.min(1, camAnim.t));
    camera.position.lerpVectors(camAnim.from, camAnim.to, k);
    controls.target.lerpVectors(camAnim.fromT, camAnim.toT, k);
    camera.lookAt(controls.target);
    if (camAnim.t >= 1) {
      camAnim = null;
      controls.enabled = true;
      controls.update();
    }
  }

  function applyDefaultView(instant) {
    var B = state.B;
    var v = B.view;
    var azim = Math.atan2(v.pos[0] - v.target[0], v.pos[2] - v.target[2]);
    var horiz = Math.sqrt(Math.pow(v.pos[0] - v.target[0], 2) + Math.pow(v.pos[2] - v.target[2], 2));
    var elev = Math.atan2(v.pos[1] - v.target[1], horiz);
    frameView({ azim: azim, elev: elev, instant: instant });
  }

  function viewAspect() {
    var w = viewW || stageEl.clientWidth || 1200, h = viewH || stageEl.clientHeight || 700;
    return w / h;
  }

  function setAutoRotate(on) {
    state.autoRotate = on;
    controls.autoRotate = on;
    var b = $("#btnAuto");
    if (b) b.setAttribute("aria-pressed", String(on));
  }

  /* ---------------------------------------------------------
     8. 신호 펄스
     --------------------------------------------------------- */
  var pulses = [];
  function spawnPulse(pos, color, beam) {
    var grp = new T.Group();
    grp.position.copy(pos);
    scene.add(grp);
    var rings = [];
    for (var i = 0; i < 3; i++) {
      var geo = new T.RingGeometry(0.42, 0.5, 56);
      var m = new T.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.9, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false });
      var mesh = new T.Mesh(geo, m);
      mesh.rotation.x = -Math.PI / 2;
      grp.add(mesh);
      rings.push({ mesh: mesh, mat: m, geo: geo, delay: i * 0.2 });
    }
    var beamMesh = null, beamMat = null, beamGeo = null;
    if (beam) {
      beamGeo = new T.CylinderGeometry(0.045, 0.045, 2.6, 10, 1, true);
      beamMat = new T.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.5, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
      beamMesh = new T.Mesh(beamGeo, beamMat);
      beamMesh.position.y = 1.1;
      grp.add(beamMesh);
    }
    pulses.push({ grp: grp, rings: rings, t: 0, dur: 2.0, beam: beamMesh, beamMat: beamMat, beamGeo: beamGeo, srcGeo: null });
  }

  function clearPulses() {
    pulses.forEach(function (p) {
      scene.remove(p.grp);
      p.rings.forEach(function (r) { r.geo.dispose(); r.mat.dispose(); });
      if (p.beamGeo) p.beamGeo.dispose();
      if (p.beamMat) p.beamMat.dispose();
    });
    pulses = [];
  }

  function updatePulses(dt) {
    for (var i = pulses.length - 1; i >= 0; i--) {
      var p = pulses[i];
      p.t += dt;
      p.rings.forEach(function (r) {
        var k = Math.max(0, Math.min(1, (p.t - r.delay) / (p.dur * 0.75)));
        var s = 0.5 + k * 4.2;
        r.mesh.scale.set(s, s, s);
        r.mat.opacity = 0.85 * (1 - k);
        r.mesh.rotation.z += dt * 0.3;
      });
      if (p.beamMesh) {
        p.beamMat.opacity = 0.6 * (1 - Math.min(1, p.t / p.dur));
        p.beamMesh.scale.x = p.beamMesh.scale.z = 1 + Math.sin(p.t * 8) * 0.25;
      }
      if (p.t > p.dur) {
        scene.remove(p.grp);
        p.rings.forEach(function (r) { r.geo.dispose(); r.mat.dispose(); });
        if (p.beamGeo) p.beamGeo.dispose();
        if (p.beamMat) p.beamMat.dispose();
        pulses.splice(i, 1);
      }
    }
  }

  /* ---------------------------------------------------------
     9. 매 프레임 업데이트
     --------------------------------------------------------- */
  var clock = new T.Clock();
  var tmpV = new T.Vector3();
  var firstFrame = true;
  var viewW = 0, viewH = 0;
  var pinsDirty = true;
  var lastCam = { x: NaN, y: NaN, z: NaN, qx: NaN, qy: NaN, qz: NaN, qw: NaN };
  var lastRenderAt = 0;
  var lastInteract = -1e9;
  var IDLE_FRAME_MS = 42;             // 카메라 정지(자동회전 꺼짐) 시 약 24fps로만 렌더
  var AUTO_MOBILE_FRAME_MS = 33;      // 모바일 자동회전 시 약 30fps로만 렌더
  var rafId = 0, loopRunning = false;

  function nowMs() {
    return (window.performance && performance.now) ? performance.now() : Date.now();
  }
  function markInteract() { lastInteract = nowMs(); }
  canvasEl.addEventListener("pointerdown", markInteract, { passive: true });
  canvasEl.addEventListener("pointermove", function (e) { if (e.buttons || e.pointerType === "touch") lastInteract = nowMs(); }, { passive: true });
  canvasEl.addEventListener("wheel", markInteract, { passive: true });

  function scheduleFrame() {
    if (loopRunning) return;
    loopRunning = true;
    rafId = requestAnimationFrame(animate);
  }
  function stopFrame() {
    loopRunning = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
  }
  function onVisibility() {
    if (document.hidden) {
      stopFrame();
    } else {
      if (clock.running) clock.getDelta(); // 숨겨진 동안의 시간 점프 제거
      pinsDirty = true;
      scheduleFrame();
    }
  }
  document.addEventListener("visibilitychange", onVisibility);

  /* 카메라 행렬·층 이동이 바뀐 프레임에만 핀 DOM 좌표를 갱신한다 */
  function updatePinDom() {
    if (!state.building) return;
    var W = viewW, H = viewH;
    for (var i = 0; i < pinEls.length; i++) {
      var pe = pinEls[i];
      var pin = pe.pin;
      var fl = state.building.floors[pin.floor - 1];
      tmpV.set(pin.at[0], fl.ctx.g.position.y + pin.at[1], pin.at[2]).project(camera);
      var behind = tmpV.z > 1 || tmpV.z < -1;
      if (behind) {
        if (pe._shown !== 0) { pe.el.style.display = "none"; pe._shown = 0; }
        continue;
      }
      var x = (tmpV.x * 0.5 + 0.5) * W;
      var y = (-tmpV.y * 0.5 + 0.5) * H;
      if (pe._shown !== 1) { pe.el.style.display = ""; pe._shown = 1; }
      if (pe._x == null || Math.abs(pe._x - x) > 0.05 || Math.abs(pe._y - y) > 0.05) {
        pe._x = x; pe._y = y;
        pe.el.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)";
      }
      var flips = (x < 78 ? 1 : 0) | (x > W - 78 ? 2 : 0);
      if (pe._flip !== flips) {
        pe._flip = flips;
        pe.el.classList.toggle("flipL", (flips & 1) !== 0);
        pe.el.classList.toggle("flipR", (flips & 2) !== 0);
      }
      var fade = fl.fade == null ? 1 : fl.fade;
      var dim = (state.floorSel > 0 && pin.floor !== state.floorSel) || fade < 0.55;
      if (pe._dim !== dim) { pe._dim = dim; pe.el.classList.toggle("dim", dim); }
    }
  }

  function animate() {
    rafId = 0; loopRunning = false;
    var now = nowMs();
    var dt = Math.min(0.05, clock.getDelta());
    var t = clock.elapsedTime;
    var floorAnim = false;

    if (state.building) {
      var floors = state.building.floors;
      for (var i = 0; i < floors.length; i++) {
        var fl = floors[i];
        var tgY, tgFade;
        if (state.explode) { tgY = i * 1.45; tgFade = 1; }
        else if (state.floorSel > 0) {
          var n = i + 1;
          if (n === state.floorSel) { tgY = 0; tgFade = 1; }
          else if (n > state.floorSel) { tgY = (n - state.floorSel) * 1.75; tgFade = 0.14; }
          else { tgY = 0; tgFade = 0.34; }
        } else { tgY = 0; tgFade = 1; }
        var baseY = i * state.B.fh;
        var cur = fl.ctx.g.position.y - baseY;
        if (Math.abs(tgY - cur) > 0.0008) {
          cur += (tgY - cur) * Math.min(1, dt * 7.5);
          fl.ctx.g.position.y = baseY + cur;
          floorAnim = true; pinsDirty = true;
        }
        var f = fl.fade == null ? 1 : fl.fade;
        if (Math.abs(tgFade - f) > 0.0008) {
          f += (tgFade - f) * Math.min(1, dt * 7.5);
          fl.fade = f;
          floorAnim = true; pinsDirty = true;
        }
        if (Math.abs(f - (fl._lastFade == null ? -1 : fl._lastFade)) > 0.004) {
          applyFade(fl, f);
          fl._lastFade = f;
        }
        if (fl.label) {
          var showLab = state.explode || state.floorSel > 0;
          var labOp = showLab ? Math.min(1, f * 1.15) : 0;
          if (fl._lastLab !== labOp) { fl.label.material.opacity = labOp; fl._lastLab = labOp; }
        }
      }
    }

    if (!camAnim) controls.update();
    stepCamAnim();

    // 카메라가 실제로 움직인 프레임만 핀 좌표를 다시 계산(dirty-check)
    var cp = camera.position, cq = camera.quaternion;
    var camMoved = cp.x !== lastCam.x || cp.y !== lastCam.y || cp.z !== lastCam.z ||
      cq.x !== lastCam.qx || cq.y !== lastCam.qy || cq.z !== lastCam.qz || cq.w !== lastCam.qw;
    if (camMoved) {
      lastCam.x = cp.x; lastCam.y = cp.y; lastCam.z = cp.z;
      lastCam.qx = cq.x; lastCam.qy = cq.y; lastCam.qz = cq.z; lastCam.qw = cq.w;
      pinsDirty = true;
    }

    // 마커 회전 + 신호
    if (marker && marker.g.visible) {
      marker.ring.rotation.z = t * 0.9;
      marker.ring2.rotation.z = -t * 0.55;
      marker.ring.scale.setScalar(1 + Math.sin(t * 3) * 0.06);
      if (state.selected) {
        var sfl = state.building.floors[state.selected.floor - 1];
        marker.g.position.y = sfl.ctx.g.position.y + state.selected.at[1];
        var baseY2 = sfl.ctx.g.position.y + 0.32;
        var h = Math.max(0.35, marker.g.position.y - baseY2);
        marker.stand.position.y = -h / 2;
        marker.stand.scale.y = h;
      }
    }

    // AP 신호 깜빡임
    if (state.building) {
      var f2 = state.building.floors;
      for (var si = 0; si < f2.length; si++) {
        var sigs = f2[si].ctx._signals;
        if (!sigs) continue;
        for (var sj = 0; sj < sigs.length; sj++) {
          var s = sigs[sj];
          var k = 0.6 + Math.sin(t * 2.4 + s.phase) * 0.4;
          s.mesh.scale.setScalar(0.8 + k * 0.5);
          s.mesh.material.opacity = 0.4 + k * 0.55;
        }
      }
    }

    updatePulses(dt);
    for (var fi = 0; fi < flowDots.length; fi++) {
      var fd = flowDots[fi];
      fd.t += dt * fd.speed;
      if (fd.t > 1) fd.t -= 1;
      fd.curve.getPoint(fd.t, tmpV);
      fd.mesh.position.copy(tmpV);
      var sc = 0.85 + Math.sin(t * 6 + fi) * 0.25;
      fd.mesh.scale.setScalar(sc);
    }

    // 렌더 빈도: 상호작용·카메라 이동·층 애니메이션·펄스 중엔 매 프레임,
    // 자동회전만 남으면 모바일 30fps, 완전 정지 상태면 약 24fps로 낮춰 GPU 부하를 줄인다
    var fullRate = floorAnim || !!camAnim || pulses.length > 0 || (now - lastInteract) < 600 || (!state.autoRotate && camMoved);
    var interval = fullRate ? 0 : (state.autoRotate ? (MOBILE_VIEW ? AUTO_MOBILE_FRAME_MS : 0) : IDLE_FRAME_MS);
    if (firstFrame || (now - lastRenderAt) >= interval) {
      lastRenderAt = now;
      if (pinsDirty && state.building) { updatePinDom(); pinsDirty = false; }
      renderer.render(scene, camera);
    }

    if (firstFrame) {
      firstFrame = false;
      setTimeout(function () {
        loadingEl.classList.add("hide");
        setTimeout(function () { loadingEl.style.display = "none"; }, 700);
      }, 180);
    }
    scheduleFrame();
  }

  /* ---------------------------------------------------------
     10. 리사이즈 / UI
     --------------------------------------------------------- */
  function resize() {
    var w = stageEl.clientWidth, h = stageEl.clientHeight;
    if (!w || !h) return;
    viewW = w; viewH = h;
    var compact = window.innerWidth < 620;
    if (pinsEl.classList.contains("compact") !== compact) pinsEl.classList.toggle("compact", compact);
    var pr = targetPixelRatio();
    if (renderer.getPixelRatio() !== pr) renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    pinsDirty = true;
  }

  if (window.ResizeObserver) {
    new ResizeObserver(function () { resize(); }).observe(stageEl);
  }
  window.addEventListener("resize", resize);

  /* 탭 */
  $$(".tab").forEach(function (t) {
    t.addEventListener("click", function () {
      if (t.dataset.ind === state.ind) return;
      setIndustry(t.dataset.ind);
    });
  });

  /* 층 버튼은 setIndustry에서 새로 생성됨 (이벤트 포함) */

  /* 시점 버튼 */
  $("#btnAuto").addEventListener("click", function () {
    setAutoRotate(!state.autoRotate);
  });
  $("#btnFront").addEventListener("click", function () {
    setAutoRotate(false);
    frameView({ azim: 0.0, elev: 0.17 });
  });
  $("#btnTop").addEventListener("click", function () {
    setAutoRotate(false);
    var b = state.building;
    var sz = b.box.getSize(new T.Vector3());
    frameView({ azim: 0.0, elev: 1.32 });
  });
  $("#btnReset").addEventListener("click", function () {
    setAutoRotate(true);
    applyDefaultView(false);
  });

  /* 담기 */
  $("#btnAdd").addEventListener("click", function () {
    var btn = $("#btnAdd");
    var key = btn.dataset.key;
    var title = btn.dataset.title;
    var floor = btn.dataset.floor;
    if (!key) {
      toast("건물 핀을 눌러 항목을 골라보세요");
      return;
    }
    if (state.basket.some(function (b) { return b.key === key; })) {
      toast("이미 담겨 있어요 · " + title);
      return;
    }
    state.basket.push({ key: key, title: title, floor: floor });
    renderBasket();
    toast("상담 구성에 담았어요 · " + title);
  });

  function renderBasket() {
    var list = $("#bList");
    list.innerHTML = "";
    state.basket.forEach(function (b) {
      var li = document.createElement("li");
      li.innerHTML = '<span class="fl">' + (b.floor ? b.floor + "F" : "건물") + '</span><span class="nm">' + b.title + '</span>' +
        '<button type="button" aria-label="빼기">×</button>';
      li.querySelector("button").addEventListener("click", function () {
        state.basket = state.basket.filter(function (x) { return x.key !== b.key; });
        renderBasket();
      });
      list.appendChild(li);
    });
    $("#bCount").textContent = String(state.basket.length);
    $("#bEmpty").hidden = state.basket.length > 0;
    $("#bSum").hidden = state.basket.length === 0;
    $("#bSumN").textContent = String(state.basket.length);
  }

  /* 상담 신청 — 담은 건물·핀 구성을 메인(https://18338859.co.kr/) 상담 창까지 들고 갑니다.
     메인 index.html 은 ?consult=1&building=...&items=... 를 읽어 상담 내용 칸을 채웁니다. */
  $("#btnConsult").addEventListener("click", function () {
    var ind = state.ind;
    var items = state.basket.map(function (b) {
      return b.title + (b.floor ? " " + b.floor + "층" : "");
    });
    var q = "consult=1&building=" + encodeURIComponent(ind);
    if (items.length) q += "&items=" + encodeURIComponent(items.join("|"));
    var base = "https://18338859.co.kr/";
    try {
      if (location.protocol === "http:" || location.protocol === "https:") {
        base = location.origin + "/";
      }
    } catch (e) {}
    var href = base + "?" + q + "#sec-consult";
    toast(items.length ? "상담 창으로 이동합니다 · 담은 항목 " + items.length + "개" : "상담 창으로 이동합니다");
    setTimeout(function () { location.href = href; }, 420);
  });

  /* 토스트 */
  var toastTimer = null;
  function toast(msg) {
    var el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2600);
  }

  /* 힌트 */
  var hintTimer = null;
  function hideHintSoon() {
    clearTimeout(hintTimer);
    var h = document.getElementById("hintBar");
    h.classList.remove("fade");
    hintTimer = setTimeout(function () { h.classList.add("fade"); }, 7000);
  }

  /* 빈 곳 클릭 → 선택 해제 */
  canvasEl.addEventListener("pointerdown", function () {
    if (state.selected) {
      // 살짝 돌리기 시작하면 선택은 유지하되 카드/마커는 그대로 둔다 (핀 재선택 가능)
    }
  });
  canvasEl.addEventListener("dblclick", function () {
    applyDefaultView(false);
  });

  /* 키보드: 1~4층 */
  document.addEventListener("keydown", function (e) {
    if (e.target && /input|textarea/i.test(e.target.tagName)) return;
    if (e.key >= "1" && e.key <= "9") {
      var n = parseInt(e.key, 10);
      if (n <= state.building.floors.length) {
        state.floorSel = n; state.explode = false; syncFloorButtons(); frameView({ floor: n });
      }
    } else if (e.key === "0" || e.key === "Escape") {
      state.floorSel = 0; state.explode = false; syncFloorButtons(); frameView({});
    }
  });

  /* ---------------------------------------------------------
     11. 시작
     --------------------------------------------------------- */
  function boot() {
    resize();
    marker = buildMarker();
    setIndustry("oneroom", { instant: true });
    renderBasket();
    clock.start();
    if (!document.hidden) scheduleFrame();
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { setTimeout(boot, 30); });
    setTimeout(function () { if (!state.B) boot(); }, 1200);
  } else {
    boot();
  }

  /* QA용 */
  window.APP = {
    state: state,
    setIndustry: setIndustry,
    selectPin: function (id) {
      var pin = state.B.pins.filter(function (p) { return p.id === id; })[0];
      if (pin) selectPin(pin);
    },
    setFloor: function (n) { state.floorSel = n; state.explode = false; syncFloorButtons(); },
    setExplode: function (v) { state.explode = !!v; if (v) state.floorSel = 0; syncFloorButtons(); },
    setAutoRotate: setAutoRotate,
    camera: camera,
    controls: controls,
    renderer: renderer
  };
})();
