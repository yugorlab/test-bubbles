window.BubbleStorage = {
  downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  },
  saveJSON(config) {
    const blob = new Blob([JSON.stringify(config, null, 2)], {type:"application/json"});
    this.downloadBlob(blob, "kyodo-bubble-settings.json");
  },
  loadJSON(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => { try { resolve(JSON.parse(reader.result)); } catch(e) { reject(e); } };
      reader.onerror = reject; reader.readAsText(file);
    });
  }
};
