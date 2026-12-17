(() => {
  const $ = id => document.getElementById(id);
  const image = new Image();
  let imageReady = false;
  let currentFileName = "Демо-пузырь";

  // Demonstration bubble, replaceable by the user's own 128x128 image.
  function makeDemo() {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const x = c.getContext("2d");
    x.fillStyle = "#ffc62e"; x.beginPath(); x.roundRect(0,0,128,128,8); x.fill();
    x.fillStyle = "#e5a51c";
    [[7,7],[121,7],[7,121],[121,121]].forEach(([a,b])=>{x.beginPath();x.arc(a,b,3,0,Math.PI*2);x.fill()});
    x.fillStyle = "#b47713"; x.fillRect(0,0,128,4);
    const im = new Image(); im.src = c.toDataURL(); return im;
  }
  const demo = makeDemo();
  demo.onload = () => { Object.assign(image, {src:demo.src}); image.onload = () => {imageReady=true; refresh();}; };
  if (demo.complete) { image.src = demo.src; image.onload = () => {imageReady=true; refresh();}; }

  const cfg = {
    stretchX:64, stretchY:64, zoom:100,
    insets:{top:14,right:25.5,bottom:14,left:25.5},
    colors:{text:"#FFFFFF",mention:"#66D9EF",link:"#9B8CFF"}
  };
  const ranges = ["stretchX","stretchY","insetTop","insetRight","insetBottom","insetLeft","zoom"];
  function readControls() {
    cfg.stretchX = +$("stretchX").value; cfg.stretchY = +$("stretchY").value;
    cfg.insets = {top:+$("insetTop").value,right:+$("insetRight").value,bottom:+$("insetBottom").value,left:+$("insetLeft").value};
    cfg.zoom = +$("zoom").value;
    ["text","mention","link"].forEach(k => cfg.colors[k] = $(""+(k==="text"?"textColor":k==="mention"?"mentionColor":"linkColor")).value.toUpperCase());
    ranges.forEach(id => { const out = $(id+"Value"); if(out) out.textContent = id==="zoom" ? cfg.zoom+"%" : $(id).value+(id.startsWith("stretch")?" px":""); });
    ["text","mention","link"].forEach(k => { const id = k==="text"?"text":k==="mention"?"mention":"link"; $(id+"Hex").value=cfg.colors[k]; });
  }
  function refresh() {
    if (!imageReady) return;
    readControls();
    Preview.renderAll(image, cfg);
    const thumb = $("sourceThumb").getContext("2d");
    thumb.clearRect(0,0,128,128); thumb.drawImage(image,0,0,128,128);
  }
  ranges.forEach(id => $(id).addEventListener("input",refresh));
  ["outText","inText"].forEach(id => $(id).addEventListener("input",refresh));
  ["textColor","mentionColor","linkColor"].forEach(id => $(id).addEventListener("input",refresh));
  ["textHex","mentionHex","linkHex"].forEach(id => $(id).addEventListener("change",e=>{
    const key=id==="textHex"?"text":id==="mentionHex"?"mention":"link";
    let v=e.target.value.trim(); if(!v.startsWith("#"))v="#"+v;
    if(/^#[0-9a-fA-F]{6}$/.test(v)){ $(""+key+"Color").value=v; refresh(); } else toast("Введите HEX в формате #RRGGBB");
  }));

  $("imageInput").addEventListener("change",e=>{
    const file=e.target.files[0]; if(!file)return;
    const url=URL.createObjectURL(file), img=new Image();
    img.onload=()=>{
      image.src=url; image.onload=()=>{imageReady=true;currentFileName=file.name;$("fileName").textContent=file.name;$("fileInfo").textContent=`${img.naturalWidth} × ${img.naturalHeight} px`;refresh();toast("Изображение загружено");};
    };
    img.onerror=()=>toast("Не удалось открыть изображение");
    img.src=url;
  });

  $("exportBubble").addEventListener("click",()=>{readControls();BubbleExport.bubble(image,cfg,$("outText").value).then(()=>toast("PNG подготовлен"));});
  $("exportPreview").addEventListener("click",()=>{refresh();BubbleExport.conversation(image,cfg).then(()=>toast("Предпросмотр сохранён"));});
  $("saveConfig").addEventListener("click",()=>{readControls();BubbleStorage.saveJSON({...cfg,version:"0.1.0",sourceFileName:currentFileName,outText:$("outText").value,inText:$("inText").value});toast("Настройки JSON сохранены");});
  $("configInput").addEventListener("change",async e=>{
    const file=e.target.files[0];if(!file)return;
    try{
      const data=await BubbleStorage.loadJSON(file);
      ["stretchX","stretchY","zoom"].forEach(k=>{if(Number.isFinite(+data[k]))$(k).value=data[k];});
      ["top","right","bottom","left"].forEach(k=>{if(Number.isFinite(+(data.insets||{})[k]))$("inset"+k[0].toUpperCase()+k.slice(1)).value=data.insets[k];});
      ["text","mention","link"].forEach(k=>{if(/^#[0-9a-f]{6}$/i.test((data.colors||{})[k]||""))$(k+"Color").value=data.colors[k];});
      if(typeof data.outText==="string")$("outText").value=data.outText;
      if(typeof data.inText==="string")$("inText").value=data.inText;
      refresh();toast("Настройки загружены");
    }catch(err){toast("Не удалось прочитать JSON");}
    e.target.value="";
  });
  $("themeHint").addEventListener("click",()=>toast("Локальный редактор. Файлы не отправляются на сервер."));
  function toast(msg){const el=$("toast");el.textContent=msg;el.classList.add("show");clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove("show"),2300);}
  refresh();
})();
