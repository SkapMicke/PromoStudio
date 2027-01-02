globalThis.StudioBranding={
  draw(ctx,width,height){
    const text="Skapad med SimonsDansStudio.se";
    const margin=Math.max(8,Math.min(width,height)*.015);
    let size=Math.max(12,Math.min(width,height)*.028);
    ctx.save();
    ctx.font="600 "+size+"px Arial, sans-serif";
    while(ctx.measureText(text).width>width-margin*4&&size>8){
      size-=1;
      ctx.font="600 "+size+"px Arial, sans-serif";
    }
    const padding=size*.45,textWidth=ctx.measureText(text).width;
    const boxWidth=textWidth+padding*2,boxHeight=size+padding;
    const x=width-margin-boxWidth,y=margin;
    ctx.fillStyle="rgba(0,0,0,0.78)";
    ctx.fillRect(x,y,boxWidth,boxHeight);
    ctx.fillStyle="#ffffff";
    ctx.textAlign="left";
    ctx.textBaseline="middle";
    ctx.fillText(text,x+padding,y+boxHeight/2);
    ctx.restore();
  }
};
