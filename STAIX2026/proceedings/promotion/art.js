// Local, deterministic artwork. Both figures are drawn at the display's pixel density.
(() => {
  const tau = Math.PI * 2;
  const {sin, cos, exp, PI} = Math;
  function surface(canvas, w, h, scale) {
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    return ctx;
  }
  function cross(c, x, y, size) {
    c.beginPath();
    c.moveTo(x-size, y); c.lineTo(x+size, y);
    c.moveTo(x, y-size); c.lineTo(x, y+size);
    c.stroke();
  }
  function wave(w,h) {
    const c = surface(document.querySelector('#wave'), w, h, Math.max(1.6, Math.min(3,window.devicePixelRatio)));
    const bump = x => exp(-x*x);
    const project = (x,t) => {
      const ridge = (.316-.085*t) * bump((x-.452-.105*t)/.132);
      const peak = (.500+.119*t) * bump((x-.856+.088*t)/.147);
      return h*(.669+.22*t + .098*sin(11.7*x + 1.5*t - .1)
               - ridge - peak + .063*cos(x*19-1.2*t));
    };
    c.lineWidth = .55;
    c.strokeStyle = 'rgba(62,106,238,.115)';
    const step = 51;
    for (let x=w%step; x<w; x+=step) {
      c.beginPath(); c.moveTo(x,0); c.lineTo(x,h); c.stroke();
    }
    for (let y=h/2%step;y<h;y+=step) {
      c.beginPath(); c.moveTo(0,y); c.lineTo(w,y); c.stroke();
    }
    c.strokeStyle = '#688fff'; c.lineWidth = .95;
    for (const [i,j] of [[1,-2],[6,0],[9,-2],[3,2],[12,1],[0,1]]) {
      cross(c,w-i*step,h/2+j*step,3.6);
    }
    const nx = Math.round(w/5.2), ny = 56;
    for (let j=0; j<=ny; j++) {
      const t = j/ny*2-1;
      c.beginPath();
      for(let i=0; i<=nx; i++) {
        const x = i/nx + .025*sin(8*i/nx+2*t) - .04*t;
        c.lineTo(x*w,project(x,t));
      }
      c.lineWidth = .46;
      c.strokeStyle = 'rgba(45,83,255,'+(.14+j/ny*.18)+')';
      c.stroke();
    }
    for(let i=0; i<=nx*1.1; i++) {
      c.beginPath();
      for(let j=0; j<=ny; j++) {
        const t=j/ny*2-1;
        const x=i/nx + .025*sin(8*i/nx+2*t) - .04*t;
        c.lineTo(x*w,project(x,t));
      }
      c.lineWidth=.45; c.strokeStyle='rgba(45,94,255,.19)'; c.stroke();
    }
    for(let j=0; j<=ny; j++) {
      const t = j/ny*2-1;
      c.fillStyle='rgba(26,68,248,'+(.52+.45*j/ny)+')';
      c.beginPath();
      for(let i=0; i<=nx*1.1; i++) {
        const x=i/nx + .025*sin(8*i/nx+2*t) - .04*t;
        const y=project(x,t);
        const r = (.56 + .56*j/ny) * (1+.21*cos(11*x-1.5*t));
        c.moveTo(x*w+r,y); c.arc(x*w,y,r,0,tau);
      }
      c.fill();
    }
    const fade=c.createLinearGradient(0,0,w,0);
    fade.addColorStop(0,'transparent'); fade.addColorStop(.1,'rgba(0,0,0,.025)');
    fade.addColorStop(.25,'rgba(0,0,0,.42)'); fade.addColorStop(.5,'black');
    c.globalCompositeOperation='destination-in'; c.fillStyle=fade; c.fillRect(0,0,w,h);
  }

  function knot() {
    const c=surface(document.querySelector('#knot'), 400,225,3);
    const bg=c.createLinearGradient(45,0,350,225);
    bg.addColorStop(0,'#315dff'); bg.addColorStop(.55,'#173ff0'); bg.addColorStop(1,'#0c29b6');
    c.fillStyle=bg; c.fillRect(0,0,400,225);
    c.lineWidth=.5; c.strokeStyle='#a3cdff26';
    for(let x=0;x<400;x+=25) {c.beginPath(); c.moveTo(x,0); c.lineTo(x,225); c.stroke()}
    for(let y=0;y<225;y+=25) {c.beginPath(); c.moveTo(0,y); c.lineTo(400,y); c.stroke()}
    // Oblique projection of a toroidal curve swept around its local frame.
    c.save();
    c.translate(199,111); c.scale(.95,.83); c.rotate(-.25);
    for(let j=0;j<142;j++) {
      const f=j/142;
      c.beginPath();
      for(let i=0;i<=320;i++) {
        const a=i/320*tau, b=f*tau+3*a;
        const r=96+29*cos(b)+14*cos(3*a+.45);
        const z=40*sin(b)+38*sin(3*a+.45);
        const x=r*cos(a), y=r*sin(a)*.56+z*.75;
        c.lineTo(x,y);
      }
      c.closePath();
      c.lineWidth=.64; c.strokeStyle='rgba(205,240,255,'+(.41+.2*cos(f*tau))+')'; c.stroke();
    }
    c.restore();
    c.strokeStyle='#d2e7ffb3'; c.lineWidth=1;
    for (const x of [24,376]) for(const y of [24,201]) cross(c,x,y,3.4);
  }
  const waveCanvas=document.querySelector('#wave');
  const observe=new ResizeObserver(entries=>{
    const {width,height}=entries[0].contentRect;
    if(width && height) wave(width,height);
  });
  observe.observe(waveCanvas);
  knot();
})();
