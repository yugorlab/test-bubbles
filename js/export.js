window.BubbleExport = {
  canvasBlob(canvas) {
    return new Promise(resolve => canvas.toBlob(resolve, "image/png"));
  },
  async bubble(image, cfg, text) {
    const canvas = document.createElement("canvas");
    BubbleRenderer.render(canvas, image, text, cfg, 300);
    const blob = await this.canvasBlob(canvas);
    BubbleStorage.downloadBlob(blob, "kyodo-bubble-preview.png");
  },
  async conversation(image, cfg) {
    const out = document.getElementById("bubbleCanvasOut");
    const inc = document.getElementById("bubbleCanvasIn");
    const canvas = document.createElement("canvas");
    const scale = 2, pad = 36, gap = 34;
    const w = Math.max(out.width, inc.width) + pad * 2;
    const h = out.height + inc.height + gap + pad * 2;
    canvas.width = w * scale; canvas.height = h * scale;
    const ctx = canvas.getContext("2d"); ctx.scale(scale, scale);
    ctx.fillStyle = "#0b1740"; ctx.fillRect(0,0,w,h);
    ctx.drawImage(out, w - pad - out.width, pad, out.width, out.height);
    ctx.drawImage(inc, pad, pad + out.height + gap, inc.width, inc.height);
    const blob = await this.canvasBlob(canvas);
    BubbleStorage.downloadBlob(blob, "kyodo-chat-preview.png");
  }
};
