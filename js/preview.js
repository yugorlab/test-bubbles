window.Preview = {
  renderAll(image, cfg) {
    BubbleRenderer.render(
      document.getElementById("bubbleCanvasOut"),
      image,
      document.getElementById("outText").value,
      cfg
    );

    BubbleRenderer.render(
      document.getElementById("bubbleCanvasIn"),
      image,
      document.getElementById("inText").value,
      cfg
    );
  }
};
