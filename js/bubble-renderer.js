window.BubbleRenderer = (() => {
  // Геометрия исходного шаблона Kyodo.
  const TEMPLATE = {
    width: 128,
    height: 128,
    bubbleWidth: 105,
    bubbleHeight: 105,
    textWidth: 54,
    textHeight: 77
  };

  // Вычисляем границы центральной области.
  function getSliceBounds(image, centerX = 64, centerY = 64) {
    const sw = image.naturalWidth || image.width;
    const sh = image.naturalHeight || image.height;

    const marginX = (TEMPLATE.width - TEMPLATE.bubbleWidth) / 2;
    const marginY = (TEMPLATE.height - TEMPLATE.bubbleHeight) / 2;

    const halfTextW = TEMPLATE.textWidth / 2;
    const halfTextH = TEMPLATE.textHeight / 2;

    // Ограничиваем центр, чтобы все девять областей оставались корректными.
    centerX = Math.max(
      marginX + halfTextW,
      Math.min(sw - marginX - halfTextW, centerX)
    );

    centerY = Math.max(
      marginY + halfTextH,
      Math.min(sh - marginY - halfTextH, centerY)
    );

    return {
      x: [
        0,
        centerX - halfTextW,
        centerX + halfTextW,
        sw
      ],
      y: [
        0,
        centerY - halfTextH,
        centerY + halfTextH,
        sh
      ]
    };
  }

  // Девятичастное растяжение.
  function drawNineSlice(
    ctx,
    image,
    width,
    height,
    centerX = 64,
    centerY = 64,
    scale = 1
  ) {
    const sw = image.naturalWidth || image.width;
    const sh = image.naturalHeight || image.height;

    const bounds = getSliceBounds(image, centerX, centerY);
    const xs = bounds.x;
    const ys = bounds.y;

    // Размеры краёв сохраняются с учётом масштаба.
    let left = (xs[1] - xs[0]) * scale;
    let right = (xs[3] - xs[2]) * scale;
    let top = (ys[1] - ys[0]) * scale;
    let bottom = (ys[3] - ys[2]) * scale;

    // Если места недостаточно, пропорционально уменьшаем края.
    if (left + right > width) {
      const factor = width / (left + right);
      left *= factor;
      right *= factor;
    }

    if (top + bottom > height) {
      const factor = height / (top + bottom);
      top *= factor;
      bottom *= factor;
    }

    const dx = [0, left, width - right, width];
    const dy = [0, top, height - bottom, height];

    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        const sourceX = xs[col];
        const sourceY = ys[row];

        const sourceW = xs[col + 1] - sourceX;
        const sourceH = ys[row + 1] - sourceY;

        const destX = dx[col];
        const destY = dy[row];

        const destW = dx[col + 1] - destX;
        const destH = dy[row + 1] - destY;

        if (
          sourceW <= 0 ||
          sourceH <= 0 ||
          destW <= 0 ||
          destH <= 0
        ) {
          continue;
        }

        ctx.drawImage(
          image,
          sourceX,
          sourceY,
          sourceW,
          sourceH,
          destX,
          destY,
          destW,
          destH
        );
      }
    }
  }

  function drawText(ctx, text, width, height, cfg) {
    const padding = cfg.insets;

    const maxWidth = Math.max(
      20,
      width - padding.left - padding.right
    );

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
          lines.push(line);
          line = word;
        } else {
          line = test;
        }
      });

      lines.push(line);
    });

    let y = padding.top;

    lines.forEach(line => {
      if (y + lineHeight > height - padding.bottom + 1) {
        return;
      }

      drawColoredLine(ctx, line, padding.left, y, cfg.colors);
      y += lineHeight;
    });
  }

  function drawColoredLine(ctx, line, x, y, colors) {
    const parts = line
      .split(/(@[\w.-]+|https?:\/\/\S+)/g)
      .filter(Boolean);

    let cursor = x;

    parts.forEach(part => {
      const isMention = part.startsWith("@");
      const isLink = /^https?:\/\//.test(part);

      ctx.fillStyle = isMention
        ? colors.mention
        : isLink
          ? colors.link
          : colors.text;

      ctx.fillText(part, cursor, y);
      cursor += ctx.measureText(part).width;
    });
  }

  function render(canvas, image, text, cfg, widthOverride) {
    const ctx = canvas.getContext("2d");

    const scale = cfg.zoom / 100;
    const fontSize = 14 * scale;

    const innerWidth = Math.max(
      80,
      widthOverride || Math.min(320, TEMPLATE.width * 2.1)
    );

    const availableTextWidth = Math.max(
      40,
      innerWidth - cfg.insets.left - cfg.insets.right
    );

    ctx.font = `${fontSize}px Arial, sans-serif`;

    const roughLines = String(text || "")
      .split("\n")
      .reduce((sum, paragraph) => {
        const words = paragraph.split(/\s+/);
        let line = "";
        let count = 0;

        words.forEach(word => {
          const next = line ? line + " " + word : word;

          if (
            line &&
            ctx.measureText(next).width > availableTextWidth
          ) {
            count++;
            line = word;
          } else {
            line = next;
          }
        });

        return count + 1 + sum;
      }, 0);

    const textHeight = roughLines * fontSize * 1.35;

    const targetW = Math.max(100, innerWidth * scale);

    const targetH = Math.max(
      66,
      (
        cfg.insets.top +
        cfg.insets.bottom +
        textHeight +
        8
      ) * scale
    );

    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(targetW * dpr);
    canvas.height = Math.round(targetH * dpr);

    canvas.style.width = `${targetW}px`;
    canvas.style.height = `${targetH}px`;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, targetW, targetH);

    drawNineSlice(
      ctx,
      image,
      targetW,
      targetH,
      cfg.stretchX,
      cfg.stretchY,
      scale
    );

    drawText(ctx, text, targetW, targetH, {
      insets: {
        left: cfg.insets.left * scale,
        right: cfg.insets.right * scale,
        top: cfg.insets.top * scale,
        bottom: cfg.insets.bottom * scale
      },
      fontSize,
      colors: cfg.colors
    });
  }

  return {
    render,
    drawNineSlice,
    getSliceBounds
  };
})();
