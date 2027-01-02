globalThis.StudioBranding={
  draw(ctx,width,height,bottomInset=0){
    const text="Skapad med SimonsDansStudio.se";
    const margin=Math.max(8,Math.min(width,height)*.04);
    let size=Math.max(10,Math.min(width,height)*.021);
    ctx.save();
    ctx.font="500 "+size+"px Arial, sans-serif";
    while(ctx.measureText(text).width>width-margin*4&&size>8){
      size-=1;
      ctx.font="500 "+size+"px Arial, sans-serif";
    }
    const x=width-margin,y=height-bottomInset-margin;
    ctx.globalAlpha=.85;
    ctx.strokeStyle="rgba(0,0,0,0.8)";
    ctx.lineWidth=Math.max(1,size*.14);
    ctx.lineJoin="round";
    ctx.fillStyle="#ffffff";
    ctx.textAlign="right";
    ctx.textBaseline="bottom";
    ctx.strokeText(text,x,y);
    ctx.fillText(text,x,y);
    ctx.restore();
  }
};
