/* =========================================================================
 * 液态玻璃 · WebGL2 实时渲染（镜头着色器移植版）
 *
 * 玻璃镜头着色器的核心思路移植自 bilalgursen/liquid-glass（MIT）：
 *   - bevel 高度场法线、镜片放大 + 边缘折射
 *   - 沿折射方向的 7 次色散采样
 *   - 菲涅耳边缘光、内阴影、顶部反射、底部焦散
 *   - 磨砂使用纹理 mipmap（textureLod），比逐像素多采样更平滑
 * 原实现基于页面 DOM 快照；这里改为直接采样背景视频纹理，并保留搜索框/菜单的接口。
 *
 * 参考项目：https://github.com/bilalgursen/liquid-glass （MIT License，
 * Copyright (c) 2026 Bilal Abdullah Gürşen）
 * ========================================================================= */
(() => {
  'use strict';

  const VERT = `#version 300 es
    in vec2 aPos;
    void main() {
      gl_Position = vec4(aPos, 0.0, 1.0);
    }
  `;

  const FRAG = `#version 300 es
    precision highp float;

    uniform sampler2D uVideo;
    uniform vec2 uCanvasPx;      // 画布内部像素尺寸
    uniform float uDpr;
    uniform vec2 uBoxOrigin;     // 搜索框左上角（CSS px，视口坐标）
    uniform vec2 uViewport;      // 视口 CSS 尺寸
    uniform vec2 uVideoSize;     // 视频纹理尺寸
    uniform float uVideoScale;   // 视频 CSS transform: scale
    uniform int uFit;            // 0=cover 1=contain 2=fill
    uniform float uBlur;         // 磨砂半径（CSS px）
    uniform float uTint;         // 玻璃底色不透明度 0..0.2
    uniform float uRefract;      // 边缘折射位移（CSS px）
    uniform float uBrightness;
    uniform float uDim;
    uniform float uSat;
    uniform float uEdgeWidth;    // 镜片厚度（折射环带宽度，CSS px）
    uniform float uDispersion;   // 色散强度 0..0.12
    uniform float uRadius;       // 圆角半径（0 = 自动取高度一半）

    out vec4 fragColor;

    vec2 screenToVideoUV(vec2 screenPos) {
      vec2 disp;
      if (uFit == 2) {
        disp = uViewport;
      } else if (uFit == 1) {
        float s = min(uViewport.x / max(uVideoSize.x, 1.0), uViewport.y / max(uVideoSize.y, 1.0));
        disp = uVideoSize * s;
      } else {
        float s = max(uViewport.x / max(uVideoSize.x, 1.0), uViewport.y / max(uVideoSize.y, 1.0));
        disp = uVideoSize * s;
      }
      disp *= uVideoScale;
      vec2 off = (uViewport - disp) * 0.5;
      vec2 uv = (screenPos - off) / max(disp, vec2(1.0));
      return clamp(uv, vec2(0.0), vec2(1.0));
    }

    vec3 backdrop(vec2 screenPos, float lod) {
      vec2 uv = screenToVideoUV(screenPos);
      return textureLod(uVideo, uv, max(lod, 0.0)).rgb;
    }

    float sdPill(vec2 p, vec2 halfSize, float r) {
      vec2 q = abs(p) - halfSize + r;
      return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
    }

    // 参考实现的 bevel 高度场：边缘陡、内侧柔和
    float heightField(vec2 p, vec2 halfSize, float corner, float bevel) {
      float d = sdPill(p, halfSize, corner);
      float t = pow(clamp(-d / max(bevel, 0.001), 0.0, 1.0), 1.0 / 1.4);
      return sqrt(1.0 - (1.0 - t) * (1.0 - t));
    }

    void main() {
      vec2 canvasCss = uCanvasPx / uDpr;
      vec2 local = vec2(gl_FragCoord.x / uDpr, canvasCss.y - gl_FragCoord.y / uDpr);
      vec2 halfSize = canvasCss * 0.5;
      vec2 p = local - halfSize;

      float corner = min(halfSize.x, halfSize.y);
      if (uRadius > 0.5) {
        corner = min(uRadius, min(halfSize.x, halfSize.y));
      }
      float dist = sdPill(p, halfSize, corner);
      float inside = -dist;
      float bevel = clamp(uEdgeWidth, 4.0, halfSize.y * 0.9);

      // 高度场、法线、深度
      float h = heightField(p, halfSize, corner, bevel);
      float e = 1.25;
      vec2 grad = vec2(
        heightField(p + vec2(e, 0.0), halfSize, corner, bevel) - h,
        heightField(p + vec2(0.0, e), halfSize, corner, bevel) - h) / e;
      vec3 normal = normalize(vec3(-grad * 40.0, 1.0));
      float depth = clamp(1.0 - h, 0.0, 1.0);

      float edge = clamp(inside / bevel, 0.0, 1.0);
      float edgePow = pow(edge, 1.55);

      // SDF 梯度：指向玻璃内部的反方向
      vec2 gradSd = vec2(
        sdPill(p + vec2(e, 0.0), halfSize, corner) - dist,
        sdPill(p + vec2(0.0, e), halfSize, corner) - dist) / e;
      vec2 nDir = normalize(gradSd + vec2(1e-6));   // 向外
      vec2 dirIn = -nDir;                           // 向内

      // 磨砂：mipmap LOD（参考 frosted() 的做法）
      float sigma = uBlur * mix(0.08, 1.0, smoothstep(0.0, bevel * 2.2, inside));
      float texelsPerCss = max(uVideoSize.x / max(uViewport.x, 1.0), 1e-4);
      float lod = max(log2(max(sigma * texelsPerCss * 0.8, 1.0)) - 0.5, 0.0);

      // 镜片：中心轻微放大，边缘向内折射
      float mag = uRefract * 0.018;
      vec2 magnified = p / (1.0 + mag * h);
      vec2 bend = dirIn * (uRefract * 0.62 * edgePow);
      vec2 at = halfSize + magnified + bend;

      // 色散：沿折射方向做 7 个读数
      vec2 spread = dirIn * (uRefract * uDispersion * 1.15 * edgePow);
      bool split = dot(spread, spread) > 0.20;

      vec3 col;
      if (sigma > 1.2) {
        float radius = sigma * 0.9;
        vec3 acc = backdrop(uBoxOrigin + at, lod);
        float wsum = 1.0;
        for (int i = 0; i < 8; i++) {
          float fi = float(i) + 0.5;
          float a = fi * 2.39996323;
          float rr = sqrt(fi / 8.0) * radius;
          acc += backdrop(uBoxOrigin + at + vec2(cos(a), sin(a)) * rr, lod);
          wsum += 1.0;
        }
        col = acc / wsum;
      } else {
        col = backdrop(uBoxOrigin + at, 0.0);
      }

      if (split) {
        float wl = max(lod - 1.0, 0.0);
        vec3 s0 = backdrop(uBoxOrigin + at + spread, wl);
        vec3 s1 = backdrop(uBoxOrigin + at + spread * 0.6667, wl);
        vec3 s2 = backdrop(uBoxOrigin + at + spread * 0.3333, wl);
        vec3 s3 = backdrop(uBoxOrigin + at, wl);
        vec3 s4 = backdrop(uBoxOrigin + at - spread * 0.3333, wl);
        vec3 s5 = backdrop(uBoxOrigin + at - spread * 0.6667, wl);
        vec3 s6 = backdrop(uBoxOrigin + at - spread, wl);
        col = vec3(
          (s0.r + s1.r * 0.6667 + s2.r * 0.3333) * 0.5,
          (s1.g * 0.3333 + s2.g * 0.6667 + s3.g + s4.g * 0.6667 + s5.g * 0.3333) / 3.0,
          (s4.b * 0.3333 + s5.b * 0.6667 + s6.b) * 0.5);
      }

      // 顶部反射
      float ny = p.y / max(halfSize.y, 1.0);
      float nx = p.x / max(halfSize.x, 1.0);
      float top = (1.0 - smoothstep(-0.1, 0.9, ny)) * (1.0 - nx * 0.10) * 0.10;
      col *= 1.0 - top;

      // 颜色处理（与页面视频层一致）
      col *= uBrightness;
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = max(mix(vec3(luma), col, uSat), 0.0);
      col = mix(col, vec3(0.008, 0.016, 0.04), uDim);
      col = mix(col, vec3(0.055, 0.071, 0.11), uTint);

      // 内阴影带
      float up = clamp(-nDir.y, 0.0, 1.0);
      float down = clamp(nDir.y, 0.0, 1.0);
      float right = clamp(nDir.x, 0.0, 1.0);
      float left = clamp(-nDir.x, 0.0, 1.0);
      float rimBand = 1.0 - smoothstep(0.0, bevel * 0.9, inside);
      col *= 1.0 - rimBand * (up + left * 0.6 + right * 0.3 + down * 0.15) * 0.10;

      // 菲涅耳边缘光 + 边框高光；镜面反射取玻璃外侧的视频颜色
      float fresnel = pow(clamp(1.0 - normal.z, 0.0, 1.0), 6.0);
      float rimLine = 1.0 - smoothstep(0.0, 1.8, abs(dist + 1.4));
      vec3 mirror = backdrop(uBoxOrigin + halfSize + p + nDir * (bevel * 0.55), 0.0);
      vec3 edgeCol = mix(vec3(1.0), mirror, 0.35);
      float studio = right * right + left * left * 0.55 + up * up * 0.22;
      col += edgeCol * rimLine * (0.16 + 0.10 * studio);
      col += vec3(1.0, 0.95, 0.90) * fresnel * 0.10 * (0.4 + right * 0.6);

      // 底部焦散暖光
      col += vec3(1.0, 0.90, 0.80) * smoothstep(0.65, 0.98, depth) * down * 0.12;

      // 画布顶部微高光
      col += vec3(0.03, 0.035, 0.04) * (1.0 - smoothstep(0.0, 0.35, local.y / max(canvasCss.y, 1.0)));

      // 外轮廓抗锯齿（画布本身还会被 CSS 圆角裁切）
      float alpha = smoothstep(-0.75, 0.75, inside);
      fragColor = vec4(clamp(col, 0.0, 1.0), alpha);
    }
  `;

  function compile(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error('shader compile failed: ' + log);
    }
    return shader;
  }

  const shared = {
    canvas: null,
    ctx: null,
    width: 0,
    height: 0,
    lastTime: -1,
    lastVideo: null,
    maxWidth: 1600,
    changed: false,
  };

  function getSharedFrame(video) {
    const maxW = shared.maxWidth || 1600;
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    const scale = Math.min(1, maxW / vw);
    const sw = Math.max(2, Math.round(vw * scale));
    const sh = Math.max(2, Math.round(vh / vw * sw));
    if (!shared.canvas) {
      shared.canvas = document.createElement('canvas');
      shared.ctx = shared.canvas.getContext('2d', { alpha: false });
    }
    const changed = video.currentTime !== shared.lastTime
      || video !== shared.lastVideo
      || shared.canvas.width !== sw
      || shared.canvas.height !== sh;
    if (changed) {
      if (shared.canvas.width !== sw || shared.canvas.height !== sh) {
        shared.canvas.width = sw;
        shared.canvas.height = sh;
      }
      shared.ctx.drawImage(video, 0, 0, sw, sh);
      shared.lastTime = video.currentTime;
      shared.lastVideo = video;
    }
    shared.width = sw;
    shared.height = sh;
    shared.changed = changed;
    return shared;
  }

  function create(canvas, video, options = {}) {
    let gl = null;
    try {
      gl = canvas.getContext('webgl2', {
        alpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        premultipliedAlpha: false,
        preserveDrawingBuffer: false,
      });
    } catch (err) {
      gl = null;
    }
    if (!gl) return null;

    let program;
    try {
      const vs = compile(gl, gl.VERTEX_SHADER, VERT);
      const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
      program = gl.createProgram();
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error('program link failed: ' + gl.getProgramInfoLog(program));
      }
    } catch (err) {
      try { gl.getExtension('WEBGL_lose_context').loseContext(); } catch (e) { /* ignore */ }
      return null;
    }

    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    const u = (name) => gl.getUniformLocation(program, name);
    const uniforms = {
      uVideo: u('uVideo'),
      uCanvasPx: u('uCanvasPx'),
      uDpr: u('uDpr'),
      uBoxOrigin: u('uBoxOrigin'),
      uViewport: u('uViewport'),
      uVideoSize: u('uVideoSize'),
      uVideoScale: u('uVideoScale'),
      uFit: u('uFit'),
      uBlur: u('uBlur'),
      uTint: u('uTint'),
      uRefract: u('uRefract'),
      uBrightness: u('uBrightness'),
      uDim: u('uDim'),
      uSat: u('uSat'),
      uEdgeWidth: u('uEdgeWidth'),
      uDispersion: u('uDispersion'),
      uRadius: u('uRadius'),
    };

    const state = {
      blur: 40,
      tint: 0.036,
      refract: 10,
      brightness: 1,
      dim: 0.25,
      fit: 'cover',
      videoScale: 1,
      sat: 1.8,
      edgeWidth: 15,
      dispersion: 0.04,
      radius: typeof options.radius === 'number' ? options.radius : 0,
      videoSize: null,
      quality: options.quality === 'smooth' ? 'smooth' : 'high',
    };

    let active = false;
    let running = false;
    let wanted = false;
    let rafId = 0;
    let pausedSkip = false;
    let lastFrame = 0;
    let textureReady = false;
    let box = { left: 0, top: 0, width: 0, height: 0 };
    let dpr = Math.min(window.devicePixelRatio || 1, 2.5);

    function applyQuality() {
      const dprCap = Math.min(window.devicePixelRatio || 1, 2);
      shared.maxWidth = state.quality === 'smooth'
        ? 1280
        : Math.min(2048, Math.max(1280, Math.round((window.innerWidth || 1920) * dprCap)));
    }
    applyQuality();

    function updateActive(next) {
      if (next === active) return;
      active = next;
      if (typeof options.onActiveChange === 'function') {
        try { options.onActiveChange(active); } catch (e) { /* ignore */ }
      }
    }

    function measure() {
      const host = canvas.parentElement;
      if (!host) return;
      const rect = host.getBoundingClientRect();
      box = { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
      dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const w = Math.max(2, Math.round(rect.width * dpr));
      const h = Math.max(2, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      applyQuality();
    }

    function fitToInt() {
      return state.fit === 'contain' ? 1 : state.fit === 'fill' ? 2 : 0;
    }

    function draw(now) {
      if (!running) return;
      rafId = requestAnimationFrame(draw);
      if (document.hidden) return;
      if (now - lastFrame < (state.quality === 'smooth' ? 30 : 16)) return; // 流畅约 30fps / 高清约 60fps
      lastFrame = now;

      if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
        updateActive(false);
        return;
      }

      // 视频暂停时不需要每帧上传/重绘（画布保留最后一帧）
      if (video.paused) {
        if (pausedSkip) return;
        pausedSkip = true;
      } else {
        pausedSkip = false;
      }

      measure();
      if (box.width < 4 || box.height < 6) {
        updateActive(false);
        return;
      }

      try {
        const frame = getSharedFrame(video);
        state.videoSize = { w: frame.width, h: frame.height };
        gl.bindTexture(gl.TEXTURE_2D, texture);
        if (!textureReady || frame.changed) {
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, frame.canvas);
          gl.generateMipmap(gl.TEXTURE_2D);
          textureReady = true;
        }
      } catch (err) {
        // 跨域视频会污染纹理，退回 CSS 玻璃
        textureReady = false;
        updateActive(false);
        return;
      }

      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(uniforms.uVideo, 0);
      gl.uniform2f(uniforms.uCanvasPx, canvas.width, canvas.height);
      gl.uniform1f(uniforms.uDpr, dpr);
      gl.uniform2f(uniforms.uBoxOrigin, box.left, box.top);
      gl.uniform2f(uniforms.uViewport, window.innerWidth, window.innerHeight);
      gl.uniform2f(uniforms.uVideoSize, state.videoSize ? state.videoSize.w : video.videoWidth, state.videoSize ? state.videoSize.h : video.videoHeight);
      gl.uniform1f(uniforms.uVideoScale, state.videoScale || 1);
      gl.uniform1i(uniforms.uFit, fitToInt());
      gl.uniform1f(uniforms.uBlur, state.blur);
      gl.uniform1f(uniforms.uTint, state.tint);
      gl.uniform1f(uniforms.uRefract, state.refract);
      gl.uniform1f(uniforms.uBrightness, state.brightness);
      gl.uniform1f(uniforms.uDim, state.dim);
      gl.uniform1f(uniforms.uSat, state.sat);
      gl.uniform1f(uniforms.uEdgeWidth, state.edgeWidth);
      gl.uniform1f(uniforms.uDispersion, state.dispersion);
      gl.uniform1f(uniforms.uRadius, state.radius);

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      updateActive(textureReady);
    }

    function schedule() {
      if (wanted && !running) {
        running = true;
        lastFrame = 0;
        rafId = requestAnimationFrame(draw);
      }
    }

    function start() {
      wanted = true;
      measure();
      schedule();
    }

    function stop() {
      wanted = false;
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
      updateActive(false);
    }

    function onVisibilityChange() {
      if (document.hidden) {
        running = false;
        if (rafId) cancelAnimationFrame(rafId);
        rafId = 0;
      } else {
        schedule();
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange);

    return {
      get active() { return active; },
      get supported() { return true; },
      setState(next) {
        if (!next) return;
        if (typeof next.blur === 'number') state.blur = Math.max(0, next.blur);
        if (typeof next.tint === 'number') state.tint = Math.max(0, Math.min(0.2, next.tint));
        if (typeof next.refract === 'number') state.refract = Math.max(0, next.refract);
        if (typeof next.brightness === 'number') state.brightness = Math.max(0.2, Math.min(1.2, next.brightness));
        if (typeof next.dim === 'number') state.dim = Math.max(0, Math.min(0.8, next.dim));
        if (typeof next.sat === 'number') state.sat = Math.max(1, Math.min(2.2, next.sat));
        if (typeof next.videoScale === 'number') state.videoScale = Math.max(1, next.videoScale);
        if (typeof next.fit === 'string') state.fit = next.fit;
        if (typeof next.edgeWidth === 'number') state.edgeWidth = Math.max(4, Math.min(30, next.edgeWidth));
        if (typeof next.dispersion === 'number') state.dispersion = Math.max(0, Math.min(0.15, next.dispersion));
        if (typeof next.radius === 'number') state.radius = Math.max(0, next.radius);
        if (typeof next.quality === 'string') {
          const q = next.quality === 'smooth' ? 'smooth' : 'high';
          if (q !== state.quality) {
            state.quality = q;
            applyQuality();
            lastFrame = 0;
          }
        }
      },
      start,
      stop,
      resize: measure,
      destroy() {
        stop();
        try { gl.deleteTexture(texture); } catch (e) { /* ignore */ }
        try { gl.deleteBuffer(buffer); } catch (e) { /* ignore */ }
        try { gl.getExtension('WEBGL_lose_context').loseContext(); } catch (e) { /* ignore */ }
      },
    };
  }

  window.LiquidGlass = { create };
})();
