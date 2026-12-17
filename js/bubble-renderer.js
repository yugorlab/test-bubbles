window.BubbleRenderer = (() => {
  function drawNineSlice(ctx, image, width, height, centerX, centerY) {
    const sw = image.naturalWidth || image.width;
    const sh = image.naturalHeight || image.height;
    const sx = Math.max(1, Math.min(sw - 2, centerX));
    const sy = Math.max(1, Math.min(sh - 2, centerY));
    const left = sx, right = sw - sx, top = sy, bottom = sh - sy;

    // Destination corner sizes remain fixed; if the target is smaller, scale them proportionally.
    let dl = left, dr = right, dt = top, db = bottom;
    if (dl + dr > width) { const f = width / (dl + dr); dl *= f; dr *= f; }
    if (dt + db > height) { const f = height / (dt + db); dt *= f; db *= f; }

    const xs = [0, sx, sw], ys = [0, sy, sh];
    const dx = [0, dl, width - dr, width], dy = [0, dt, height - db, height];
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        const sourceW = xs[col + 1] - xs[col];
        const sourceH = ys[row + 1] - ys[row];
        const destW = dx[col + 1] - dx[col];
        const destH = dy[row + 1] - dy[row];
        if (sourceW > 0 && sourceH > 0 && destW > 0 && destH > 0) {
          ctx.drawImage(image, xs[col], ys[row], sourceW, sourceH,
            dx[col], dy[row], destW, destH);
        }
      }
    }
  }

  function drawText(ctx, text, width, height, cfg) {
    const padding = cfg.insets;
    const maxWidth = Math.max(20, width - padding.left - padding.right);
    const fontSize = cfg.fontSize || 14;
    const lineHeight = fontSize * 1.35;
    ctx.font = `${fontSize}px Arial, sans-serif`;
    ctx.textBaseline = "top";
    const lines = [];
    String(text || "").split("\n").forEach(paragraph => {
      const words = paragraph.split(/\s+/);
      let line = "";
      words.forEach(word => {
        const test = line ? line + " " + word : word;
        if (line && ctx.measureText(test).width > maxWidth) {
          lines.push(line); line = word;
        } else line = test;
      });
      lines.push(line);
    });

    let y = padding.top;
    lines.forEach(line => {
      if (y + lineHeight > height - padding.bottom + 1) return;
      drawColoredLine(ctx, line, padding.left, y, cfg.colors);
      y += lineHeight;
    });
  }

  function drawColoredLine(ctx, line, x, y, colors) {
    const parts = line.split(/(@[\w.-]+|https?:\/\/\S+)/g).filter(Boolean);
    let cursor = x;
    parts.forEach(part => {
      const isMention = part.startsWith("@");
      const isLink = /^https?:\/\//.test(part);
      ctx.fillStyle = isMention ? colors.mention : isLink ? colors.link : colors.text;
      ctx.fillText(part, cursor, y);
      cursor += ctx.measureText(part).width;
    });
  }

  function render(canvas, image, text, cfg, widthOverride) {
    const ctx = canvas.getContext("2d");
    const naturalW = image.naturalWidth || image.width;
    const naturalH = image.naturalHeight || image.height;
    const scale = cfg.zoom / 100;
    const fontSize = 14 * scale;
    const innerWidth = Math.max(80, widthOverride || Math.min(320, naturalW * 2.1));
    const availableTextWidth = Math.max(40, innerWidth - cfg.insets.left - cfg.insets.right);
    ctx.font = `${fontSize}px Arial, sans-serif`;
    const roughLines = String(text || "").split("\n").reduce((sum, p) => {
      const words = p.split(/\s+/); let line = "", count = 0;
      words.forEach(word => {
        const next = line ? line + " " + word : word;
        if (line && ctx.measureText(next).width > availableTextWidth) { count++; line = word; }
        else line = next;
      });
      return count + 1;
    }, 0);
    const textHeight = roughLines * fontSize * 1.35;
    const targetW = Math.max(100, innerWidth * scale);
    const targetH = Math.max(66, (cfg.insets.top + cfg.insets.bottom + textHeight + 8) * scale);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(targetW * dpr);
    canvas.height = Math.round(targetH * dpr);
    canvas.style.width = `${targetW}px`;
    canvas.style.height = `${targetH}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, targetW, targetH);
    drawNineSlice(ctx, image, targetW, targetH, cfg.stretchX * scale, cfg.stretchY * scale);
    drawText(ctx, text, targetW, targetH, {
      insets: {
        left: cfg.insets.left * scale, right: cfg.insets.right * scale,
        top: cfg.insets.top * scale, bottom: cfg.insets.bottom * scale
      },
      fontSize, colors: cfg.colors
    });
  }

  return { render, drawNineSlice };
})();
