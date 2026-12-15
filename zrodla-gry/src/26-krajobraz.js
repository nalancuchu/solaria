// Siatka 32 × 32 jak w wydaniu 1.1. Zachowujemy współrzędne projektu:
// pół jednostki to teraz jeden piksel, także w animacjach.
const orchard=(()=>{
  let g;
  const cached=new Map(),rand=(x,y,n=0)=>hash(x,y,n), pick=(a,h)=>a[Math.floor(h*a.length)];
  const green=['#214e45','#28634d','#368352','#59a54e','#8fc753','#c7e567'];
  const sage=['#324e42','#3e6850','#548957','#80ac5a','#aaca68','#dfe688'];
  const ink='#613536', straw='#ffda82', ivory='#fff4c9';
  function rect(x,y,w,h,c) {
    g.fillStyle=c;
    g.fillRect(Math.round(2*x),Math.round(2*y),Math.round(2*w),Math.round(2*h));
  }
  function dot(x,y,c){rect(x,y,.5,.5,c)}
  function oval(x,y,a,b,c) {
    for(let i=-b;i<=b;i+=.5){
      const d=Math.round(2*a*Math.sqrt(1-i*i/((b+.09)**2)))/2;
      rect(x-d,y+i,d*2+.5,.5,c);
    }
  }
  function line(x,y,X,Y,c) {
    const n=Math.ceil(2*Math.max(Math.abs(x-X),Math.abs(y-Y),1));
    for(let i=0;i<=n;i++)dot(x+(X-x)*i/n,y+(Y-y)*i/n,c);
  }
  function drawGrid(w,h,paint) {
    const cv=document.createElement('canvas');cv.width=w*2;cv.height=h*2;
    g=cv.getContext('2d');g.imageSmoothingEnabled=false;paint();return cv;
  }
  function leaf(x,y,c){rect(x,y,1,.5,c);rect(x+.5,y-.5,1,.5,c);dot(x+1.5,y-1,c)}
  function bloom(x,y,c) {
    rect(x,y,.5,3,'#488b52');leaf(x,y+2,'#58984e');dot(x-.5,y+1.5,'#58984e');
    rect(x-.5,y-1,1.5,2.5,c);rect(x-1,y-.5,2.5,1.5,c);
    rect(x,y,1,.5,'#ed9531');dot(x,y-.5,'#ffd44e');
  }
  function fruit(x,y) {
    oval(x,y,2,2,'#85412c');oval(x,y-.5,1.5,1.5,'#ff9126');
    oval(x-.5,y-.5,1,1,'#ffbc32');rect(x-1,y-1,1,.5,'#fff297');
    dot(x,y-2,'#85412c');leaf(x+.5,y-1.5,'#34743b');dot(x+1.5,y-2.5,'#a4d652');
  }
  function crown(x,y,r,p,n) {
    oval(x,y,r,r-1,p[0]);oval(x,y-.5,r-.5,r-1.5,p[1]);
    oval(x-1,y-2,r-2,r-3,p[2]);
    for(let j=0;j<12;j++){
      const a=rand(n,j,5)*6.28,dist=rand(j,n,4)*(r-2);
      const u=Math.round(Math.cos(a)*dist),v=Math.round(Math.sin(a)*dist*.8);
      oval(x+u,y+v-1,2,1,p[v+u/2<0?3:2]);
    }
    for(let j=0;j<r*2;j++){
      const u=Math.floor(rand(j,n,2)*(2*r-4))-r+1,v=Math.floor(rand(n,j,3)*(r-1))-r+2;
      if(u*u+v*v>r*r-3)continue;
      leaf(x+u,y+v,p[v+u*.48<-r*.56?5:4]);
    }
    leaf(x-3,y+1,p[3]);leaf(x+1,y+2,p[3]);
  }
  function tree(x,y,orange,n,p=orange?green:sage) {
    const high=Math.floor(rand(n,1)*4);
    oval(x+3,y-1,10,3,'#5da457');oval(x+1,y-1,6,2,'#398456');
    rect(x-2,y-11,6,11,ink);rect(x-1.5,y-10,4.5,10,'#905238');rect(x-1.5,y-6,2.5,5.5,'#b67349');
    line(x-1,y-6,x-.5,y-2,'#ecaa66');line(x+2,y-5,x+1,y-2,'#774031');
    for(const k of [-1,1]){
      for(let b=0;b<=1.5;b+=.5)line(x+k,y-6+b,x+6*k,y-11+b,b===0||b===1.5?ink:'#965636');
      line(x+k,y-2,x+4*k,y,ink);
    }
    const h=y-12-high;
    crown(x-4,h,6,p,n);crown(x+5,h-1,6,p,n+33);
    crown(x+(n%3)-2,h-6,orange?7:6,p,n+609);
    if(!orange && n%2) crown(x+4,h-5,5,p,n+202);
    if(orange){
      fruit(x-6,h);fruit(x+5,h-3);fruit(x-2,h-8);
      if(n%5===1)fruit(x+2,h+1);
    }else{
      for(let j=0;j<6;j++)rect(x-7+Math.floor(rand(n,j)*14),h-9+j*2,1,1.5,'#495146');
    }
    leaf(x+4,y,p[2]);dot(x+5,y-2,p[4]);
  }
  function tall(x,y,n) {
    const h=3.5+Math.floor(rand(n,19)*2);
    oval(x,y-.5,2,.5,'#458f4a');
    for(let i=-1;i<=1;i++){
      const u=x+i, top=y-h+Math.abs(i);
      for(let j=0;j<y-top;j+=.5){
        const off=j===0?i*.5:0;
        rect(u+off,top+j,j===0?.5:1,.5,j===0?'#99d255':j<2?'#40984d':'#317f47');
      }
    }
    leaf(x-1,y,'#74bc4e');
  }
  function floor(m) {
    const town=m.id==='town',w=m.w*16,h=m.h*16;
    rect(0,0,w,h,town?'#9bd45f':'#99ce65');
    for(let j=0;j<w*h/111;j++){
      const x=Math.floor(rand(j,33)*w),y=Math.floor(rand(331,j)*h);
      oval(x,y,2+j%7,1+j%3,town?['#a4d960','#93cf60'][j%2]:['#a3d467','#90c864'][j%2]);
      if(j%2) {leaf(x,y,'#79bb56');dot(x,y-1,'#c7e576')}
    }
    // Krawędzie drogi są odchylone od osi kafelka. Każdy odcinek dostaje własny rytm.
    const path=(x,y)=>isPathCh(tileOf(m,x,y))||tileOf(m,x,y)==='W';
    for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){
      const X=x*16,Y=y*16,c=tileOf(m,x,y),s=x+701*y;
      if(path(x,y)){
        const l=!path(x-1,y),r=!path(x+1,y),t=!path(x,y-1),b=!path(x,y+1);
        for(let i=0;i<16;i+=.5)for(let j=0;j<16;j+=.5){
          const a=X+i,d=Y+j;
          const dx=Math.min(l?i:20,r?15.5-i:20),dy=Math.min(t?j:20,b?15.5-j:20);
          const edge=Math.min(dx,dy,dx+dy-3)+Math.round(1.5*Math.sin((dx<dy?d:a)*.41)+rand(a*2,d*2)*2)/2;
          if(edge<0)continue;
          dot(a,d,edge===0?'#84b752':edge<=1?'#e6b968':edge===1.5?'#ffdf95':'#f6d794');
        }
        for(let k=0;k<5;k++){
          const u=X+3+Math.floor(rand(s,k)*10),v=Y+3+Math.floor(rand(k,s,4)*10);
          rect(u,v,k%3+1,.5,k%2?'#ecc17b':'#ffe6a5');
          if(k===1)dot(u,v-1,'#fff0bb');
        }
        if(town && y>=10 && y<=13 && x>=10 && x<=19){
          for(let k=0;k<4;k++){
            if (rand(s,k,71)<.32)continue;
            const a=X+2+k%2*7+Math.floor(k/2)*2, d=Y+3+Math.floor(k/2)*7;
            rect(a,d-.5,5,3.5,'#e7ba77');rect(a-.5,d,6,2.5,'#e7ba77');
            rect(a,d-1,5,3.5,'#ffe7a7');rect(a-.5,d-.5,6,2,'#ffe7a7');
            rect(a,d-.5,5,3,k%2?'#f4cf89':'#f9d692');
          }
        }
      } else if(c==='"'||c==='B'){
        rect(X,Y,16,16,'#65b84c');
        for(let k=0;k<9;k++)tall(X+2+(k%3)*5,Y+5+Math.floor(k/3)*5,s*9+k);
      } else if(c==='v') {
        rect(X,Y+5,16,9,'#895137');rect(X,Y+4,16,7,'#c98248');
        for(let k=0;k<6;k++)rect(X+k*3,Y+6,2,2+k%4,'#e6a558');
        rect(X,Y+3,16,3,'#538d42');rect(X,Y+2,16,2,'#c8da60');
      } else if(c==='.'||c===','){
        const f=rand(x,y,71);
        const count=c===','?8:f<.12?3:f<.19?1:0;
        for(let k=0;k<count;k++){
          const u=X+2+Math.floor(rand(s,k)*12),v=Y+2+Math.floor(rand(k,s,1)*11);
          bloom(u,v,pick([ivory,'#ffe551','#ff9072','#fffce5'],rand(s,k,68)));
        }
        if(!count && f<.55){
          const u=X+5+s%6,v=Y+9+s%4;
          leaf(u,v,'#63ac51');leaf(u-3,v-1,'#76b954');dot(u,v-2,'#d0e879');
        }
      }
    }
  }

  function pot(x,y,color) {
    oval(x+1,y,5,1,'#49362d44');rect(x-3,y-5,7,6,ink);rect(x-2,y-4,5,4,'#c76340');
    rect(x-4,y-6,9,3,ink);rect(x-3,y-5,7,1,'#ffb266');dot(x-2,y-3,straw);
    oval(x,y-8,4,2,green[1]);bloom(x-2,y-9,color);bloom(x+2,y-8,color);bloom(x,y-11,ivory);
  }
  function house(x,y,w,door,lab,variant,custom,t) {
    const roof=custom||(lab?['#203f65','#2b6285','#428db0','#75bfd4','#a3e1e4']:
      ['#763544','#aa4540','#db5e3c','#f58a49','#ffbe65']);
    const glass=variant===1?'#438f88':'#4483a0';
    const X=x*16,Y=y*16,W=w*16,D=door*16+8;
    rect(X+3,Y+6,W+4,46,custom?'#39345540':'#71b257');rect(X+1,Y+47,W+2,3,custom?'#39345555':'#508e4d');
    rect(X,Y+23,W,25,ink);rect(X+.5,Y+24,W-1,23.5,'#ffefcc');
    rect(X+1,Y+46,W-2,1,'#d49560');rect(X+1,Y+26,W-2,6,'#edc099');
    for(let i=0;i<5;i++){
      rect(X+1,Y+33+i*3,2+i%2,2,'#eec18f');
      rect(X+W-4,Y+33+i*3,3-i%2,2,'#dfa879');
    }
    const chimney=X+W-14;
    rect(chimney,Y-5,8,15,ink);rect(chimney+.5,Y-4,7,11,'#ffdeb1');
    rect(chimney-1,Y-7,10,4,roof[0]);rect(chimney,Y-6,8,2,roof[3]);
    // Dachówki
    rect(X-2,Y+27,W+4,4,ink);rect(X-1,Y+29,W+2,1,'#ac654c');
    for(let j=0;j<7;j++){
      const v=Y+24-j*4,l=X-3+Math.floor(j/2),r=X+W+3-Math.floor(j/2);
      rect(l-.5,v-.5,r-l+1,5,roof[0]);rect(l,v,r-l,4,roof[1]);
      for(let u=l;u<r;u+=4){
        const width=Math.min(4,r-u);
        rect(u,v,width-.5,3.5,roof[2]);
        rect(u+.5,v,.5,3,roof[3]);
        rect(u+.5,v+3,width-1,.5,roof[1]);
        if(rand(u,v)<.27)dot(u+1,v+2,roof[4]);
      }
    }
    rect(X-1,Y-2,W+2,3,roof[0]);rect(X,Y-2,W,2,roof[3]);rect(X,Y-2,W,1,roof[4]);
    for(let i=0;i<w;i++){
      const u=X+i*16+8;
      if(u===D)continue;
      rect(u-6,Y+34,12.5,9,ink);rect(u-5.5,Y+34.5,11.5,8,glass);
      for(const side of [-1,1]){
        for(let j=0;j<5;j++)rect(u+side*4.5-.5,Y+35.5+j*1.5,1.5,.5,'#276065');
      }
      rect(u-3,Y+33,6.5,10,ink);rect(u-2.5,Y+33.5,5.5,9,ivory);
      rect(u-2,Y+34,4.5,8,'#78cfe2');rect(u-2,Y+34,4.5,1,'#407398');
      line(u-2,Y+37,u,Y+35,ivory);line(u+.5,Y+37,u+2,Y+35.5,ivory);
      rect(u,Y+34,.5,8,ivory);rect(u-2,Y+38,4.5,.5,ivory);
      rect(u-5,Y+43,10.5,3,ink);rect(u-4.5,Y+43.5,9.5,2,'#d58147');
      rect(u-4.5,Y+43.5,9.5,.5,straw);
      for(let k=-4;k<=4;k+=2){
        leaf(u+k-.5,Y+43,green[1]);oval(u+k,Y+42-(k%4===0?.5:0),1,1,k%4?'#ef5d56':ivory);
        dot(u+k,Y+41.5,'#ffd85d');
      }
    }
    oval(D,Y+35,6,5,ink);rect(D-6,Y+35,13,13,ink);
    oval(D,Y+35,5.5,4.5,glass);rect(D-5.5,Y+35,11.5,12,glass);
    for(let k=-4;k<=4;k+=3)rect(D+k,Y+36,.5,11,'#2c506a');
    rect(D-3,Y+33,7,4,ink);rect(D-2,Y+34,5,2,'#ffe692');oval(D+4,Y+41,1,1,ink);oval(D+4,Y+41,.5,.5,straw);
    rect(D-7,Y+47,15,2,'#a47157');rect(D-6,Y+47,13,1,'#ffe3ab');
    // Rozeta nad drzwiami i pasiaste zadaszenie
    oval(D,Y+16,7,7,roof[0]);oval(D,Y+16,6.5,6.5,ivory);oval(D,Y+16,5,5,glass);
    if(lab){
      rect(D-2,Y+12,5,1,ivory);rect(D-1,Y+13,3,4,ivory);
      oval(D,Y+18,3,2,ivory);rect(D-2,Y+17,5,2,'#58bf9b');dot(D-1,Y+17,ivory)
    }else if(custom)crest(D,Y+16,t,glass);else fruit(D,Y+17);
    for(let k=-2;k<=2;k++){
      const u=D-1+k*3;rect(u,Y+25,3,5,ink);rect(u,Y+25,3,4,k%2?ivory:roof[3]);dot(u+1,Y+29,k%2?ivory:roof[2]);
    }
    pot(X+1,Y+47,'#ff705f');pot(X+W-2,Y+47,'#ff705f');
    for(let i=0;i<17;i++){
      const u=X+W-3-(i<10?i:0),v=Y+21+(i<10?Math.floor(i/3):i-9);
      const dx=i%2?-.5:.5,dy=i%3*.5;
      oval(u+dx,v+dy,1.5,1,green[1]);leaf(u+dx-1,v+dy,green[3]);
      if(i%4===0)oval(u+dx,v+dy-.5,.5,.5,'#ffd7ce');
    }
  }
  function fountain(){
    const x=272,y=193;
    oval(x,y,21,15,'#edbb75');oval(x,y,20,14,'#ffedb9');oval(x,y,19,13,'#edba72');
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8;
      rect(x+Math.cos(a)*19-1,y+Math.sin(a)*13-1,2,2,i%2?'#64999a':'#ffe6a4');
    }
    oval(x+2,y+5,16,11,'#c9935e');
    oval(x,y+3,16,12,'#825453');oval(x,y+2,15,12,'#b88369');
    oval(x,y,16,12,'#945d52');oval(x,y,15,11,'#ffecc5');
    oval(x,y,13,9,'#38769b');oval(x,y+1,12,8,'#52cbd2');
    for(let i=-1;i<=1;i++)rect(x+i*7-1,y+5-i%2,4,1,'#bcfff0');
    oval(x,y+2,5,2,'#377b9c');rect(x-2,y-8,5,11,'#925d54');rect(x-1,y-7,2,10,ivory);
    oval(x,y-7,7,4,'#8e5a56');oval(x,y-8,7,3,'#ffdca0');
    oval(x,y-8,6,2,'#50c2dc');rect(x-1,y-14,3,7,'#8fe6ed');
    for(let k=0;k<8;k++)dot(x+Math.cos(k*.785)*14,y+Math.sin(k*.785)*10,'#da9d65');
  }
  // Kolejność kolorów: podłoże, cień, światło, droga, obrzeże, dach, akcent.
  const palettes={
    gaj:['#9bd45f','#79b959','#b7df71','#f6d794','#dfa763','#bd5542','#5aa391'],
    wiatraki:['#cddc68','#a7bf4c','#e7ea85','#ffe19d','#d6a659','#bf6040','#e49b39'],
    plaza:['#ffdf95','#edbd73','#ffeeb1','#e1aa6c','#b57949','#268ba0','#ef694e'],
    grota:['#887eac','#6c658f','#a59bc8','#c1abcb','#816d9d','#785eae','#72e9ef'],
    fiesta:['#aacf62','#86b857','#cddd71','#f6bb85','#d98463','#d44865','#ffb936'],
    azulejo:['#85d5a5','#67bba1','#b2e0a6','#f5e1b5','#bfab84','#397bbe','#2c9fad'],
    las:['#70b87c','#589e69','#96ca74','#d2b87d','#a08659','#397655','#b86544'],
    noc:['#736eaa','#514d89','#8886bd','#aca4cf','#7873a8','#827bb7','#ffe597'],
    zamek:['#939f84','#79896f','#a4b18b','#c4b8aa','#8e817d','#585081','#bb4861'],
    snieg:['#e4f6ff','#b5d8ee','#ffffff','#b5cbe4','#87accd','#4878a1','#cb5558']
  };
  const mix=(a,b,k)=>'#'+keyRgb(a).map((v,i)=>Math.round(v+(keyRgb(b)[i]-v)*k).toString(16).padStart(2,'0')).join('');
  const tone=(c)=>[mix(c,'#301e41',.62),mix(c,'#4e2445',.34),c,mix(c,'#ffeaca',.32),mix(c,ivory,.62)];
  function star(x,y,c){rect(x-1,y,2.5,.5,c);rect(x,y-1,.5,2.5,c)}
  function moon(x,y,r,bg){oval(x,y,r,r,'#fff0aa');oval(x+r*.42,y-r*.27,r*.78,r*.78,bg)}
  function note(x,y,c){oval(x,y,1.3,1,c);rect(x+1,y-4,.5,4,c);rect(x+1,y-4,2,.8,c)}
  function tile(m,x,y,layer){
    g.save();g.translate(x*32,y*32);layer(g,m,x,y);g.restore();
  }
  function gem(x,y,r,c){
    const p=tone(c);
    for(let i=0;i<r*3;i+=.5){
      const w=Math.min(r,(i+.5)*.8,(3*r-i)*1.3);
      rect(x-w,y-3*r+i,w*2,.5,p[1]);rect(x-w+.5,y-3*r+i,w,.5,p[3]);
    }
    line(x,y-r*3+1,x,y-r,ivory);star(x-1,y-r*2,c);
  }
  function flag(x,y,c){
    rect(x-3,y,6,9,ink);rect(x-2.5,y,5,8.5,c);
    for(let i=0;i<3;i+=.5)rect(x-2.5+i,y+8+i,5-i*2,.5,c);
    star(x,y+4,straw);rect(x-4,y,8,1,straw);
  }
  function garland(x,y,w,lit){
    for(let i=0;i<=w;i+=.5) {
      const h=y+Math.round(Math.sin(Math.PI*i/w)*9)*.5;
      dot(x+i,h,ink);
      if(i%10!==5)continue;
      const col=['#f96a5e','#fbd055','#46bdbd','#f798bd'][Math.floor(i/10)%4];
      if(lit){
        oval(x+i,h+3,4,4,'#ffe47955');oval(x+i,h+3,2.3,3,col);
        rect(x+i-1,h+1,2,4,ivory);rect(x+i-1,h+6,2,1,ink);
      }else for(let j=0;j<4;j+=.5)rect(x+i-2+j/2,h+j,4-j,.5,col);
    }
  }
  function landmark(x,y,t,k) {
    if(t==='wiatraki'){
      rect(x,y-8,1,9,'#467949');leaf(x+1,y-3,'#467949');
      oval(x,y-8,3,3,'#eb9028');oval(x,y-8,2.6,2.6,'#ffe447');oval(x,y-8,1.5,1.5,ink);
    }else if(t==='plaza'){
      for(let j=0;j<4;j++)line(x-2+j,y,x+(j-2)*2,y-2-j%2,'#d58d72');
      rect(x-1,y-1,2,1,ivory);
    }else if(t==='grota'){
      oval(x,y,6,1,'#61507a');gem(x-2,y,2,'#d59bff');gem(x+1,y,3,'#66e5ff');
    }else if(t==='las'){
      rect(x-1,y-4,2,4,ivory);oval(x,y-4,3,1.5,'#ae4936');oval(x,y-5,2,1,'#ec7150');dot(x,y-5,ivory);star(x-1,y-4,ivory);
    }else if(t==='noc'){
      bloom(x,y-2,'#ffd9fc');star(x+3,y-3,ivory);
    }else if(t==='snieg'){
      oval(x,y,5,1.5,'#aecce8');oval(x-1,y-1,4,1.5,'white');star(x+3,y-1,'#fff');
    }else if(t==='azulejo'){
      rect(x-3,y-5,6,6,'#fcfff5');oval(x,y-2,2,2,'#357ab5');star(x,y-2,ivory);
    }else bloom(x,y-2,k%2?'#ff8b67':ivory);
  }
  function canopy(x,y,t,k){
    if(t==='plaza'||t==='azulejo'){
      oval(x,y,7,1.5,'#76523b55');
      for(let i=0;i<16;i++){const u=x+Math.sin(i*.18)*2;rect(u-2,y-i,4,1,ink);rect(u-1,y-i,2,1,i%3?'#ce8650':'#eeab60')}
      for(const d of [-1,1])for(let a=0;a<3;a++)for(let j=0;j<11;j+=.5){
        const u=x+d*j*(1-.13*a),v=y-15+Math.pow(j/4,2)-j*.8-a*3;
        rect(u,v,1,4-j*.29,'#27634b');rect(u,v,1,2-j*.15,a?'#73b654':'#4eaa60');
      }
      oval(x-2,y-14,1.5,2,ink);oval(x+2,y-15,1.8,2,'#b36333');
    }else if(t==='snieg'){
      oval(x,y,8,2,'#a5c9e8');rect(x-2,y-8,4,8,ink);
      for(let a=0;a<3;a++)for(let i=0;i<12;i+=.5){
        const r=(i+1)*(.83-a*.1),v=y-14-a*6+i;
        rect(x-r,v,r*2,.5,i<7.5?'#f4fcff':i<9?'#b9ddea':i<11?'#387787':'#245069');
      }
    }else{
      const p=t==='noc'?['#28264c','#3e3869','#57518d','#7a69ab','#9c86c6','#b0aff1']:t==='las'||t==='zamek'?['#183f40','#205c4e','#307c59','#529350','#7fbc58','#9dd471']:sage;
      tree(x,y,t==='fiesta',k,p);
      if(t==='noc')star(x+k%7-3,y-18,straw);
      if(t==='las'&&k%6===1)landmark(x-5,y,t,k);
    }
  }
  function terrain(m){
    const t=themeOf(m),p=palettes[t], [base,shade,light,way,rim]=p;
    const stone=['zamek','azulejo','grota'].includes(t)||m.id==='city2';
    const gleam=mix(way,ivory,.48);
    rect(0,0,m.w*16,m.h*16,base);
    for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){
      const c=tileOf(m,x,y),X=x*16,Y=y*16,k=x+123*y;
      if('~:I^v<>'.includes(c)||c==='#'&&t==='grota'){tile(m,x,y,drawBase);continue}
      if(c==='"'||c==='B'){
        if(['snieg','grota','noc'].includes(t))tile(m,x,y,drawBase);
        else {
          rect(X,Y,16,16,'#65b84c');
          for(let j=0;j<9;j++)tall(X+2+(j%3)*5,Y+5+Math.floor(j/3)*5,k*9+j);
        }
        continue;
      }
      if(isPathCh(c)){
        rect(X,Y,16,16,way);
        for(let i=0;i<4;i++){
          const side=i%2,flip=i>1?1:-1;
          if(isPathCh(tileOf(m,x+(side?0:flip),y+(side?flip:0))))continue;
          for(let j=0;j<16;j+=.5){
            const d=1+.5*Math.round(1.4*Math.sin((j+(side?X:Y))*.46)+rand(k,j*2)),u=(a)=>flip===1?16-a:0;
            for(const [w,col] of [[d+1,gleam],[d+.5,rim],[d,base]])
              rect(X+(side?j:u(w)),Y+(side?u(w):j),side?.5:w,side?w:.5,col);
          }
        }
        for(let a=0;a<4;a++){
          const u=X+2+a%2*6,v=Y+3+Math.floor(a/2)*6;
          if(stone&&rand(k,a)<.68){rect(u,v,5,3,rim);rect(u,v-.5,5,3,gleam);rect(u,v+.5,5,2,way)}
          else rect(u+k%3,v+a%2,1+a%3,.5,a%2?gleam:rim);
        }
      }else{
        const u=X+4+k%8,v=Y+4+(k*7)%8;
        if(rand(x,y,66)<.45){oval(u,v,3+k%3,1,shade+'66');rect(u-2,v-1,2,.5,light);dot(u+2,v,light)}
        if(c===','||c==='.'&&rand(x,y,45)<.084)landmark(u,v+3,t,k);
      }
    }
  }

  function crest(x,y,t,col) {
    if(t==='noc')moon(x,y,4,col);
    else if(t==='grota')gem(x,y+3,2.4,'#82ecff');
    else if(t==='plaza'){rect(x-4,y,8,1,ivory);rect(x,y-4,1,8,ivory);oval(x,y,2,2,straw);dot(x,y,ink)}
    else if(t==='las') {oval(x,y,3,3,'#90cc63');line(x-3,y+3,x+3,y-3,ivory)}
    else if(t==='snieg'||t==='azulejo'){
      rect(x-4,y,8,1,ivory);rect(x,y-4,1,8,ivory);line(x-3,y-3,x+3,y+3,ivory);line(x+3,y-3,x-3,y+3,ivory);
    }else{oval(x,y,3.5,3.5,straw);oval(x,y,2,2,'#ee8743');star(x,y,ivory)}
  }
  function street(m,x,y){
    const t=themeOf(m),r=tileOf(m,x,y),p=palettes[t];
    let w=1,h=1;
    while(tileOf(m,x+w,y)===r)w++;
    while(tileOf(m,x,y+h)===r)h++;
    const door=m.rows[y+h].indexOf('D',x);
    if(door<x||door>=x+w)return;
    const X=x*16,Y=(y+h-2)*16,W=w*16,D=door*16+8;
    const main=r==='Z', color=main?m.gymColor:r==='U'?'#d84656':r==='C'?'#318db6':p[5];
    house(x,y+h-2,w,door,false,x%2,tone(color||p[5]),t);
    if(main){
      for(const u of [X+5,X+W-5]){
        rect(u-6,Y-13,12,60,ink);rect(u-5.5,Y-13,11,59,'#ffe7ba');
        for(let i=0;i<15;i++)rect(u-5,Y-12+i*4,10,1,'#d29672');
        for(let i=0;i<3;i++)rect(u-6+i*5,Y-18,3,6,ink);
        flag(u,Y+1,color);
      }
      oval(D,Y-1,12,12,ink);oval(D,Y-1,11,11,straw);oval(D,Y-1,9,9,color);
      crest(D,Y-2,t,color);rect(D-14,Y+6,28,2,straw);
      for(const u of [D-18,D+18])flag(u,Y+25,color);
    }
    if(r==='U'||r==='C'){
      oval(D,Y+16,6,6,ivory);oval(D,Y+16,5.5,5.5,color);
      if(r==='U'){rect(D-4,Y+15,8,2,ivory);rect(D-1,Y+12,2,8,ivory)}
      else {oval(D,Y+15,2,3,ivory);oval(D,Y+15,1,2,color);rect(D-3,Y+15,7,5,ivory);rect(D-2,Y+17,5,1,straw)}
    }
    if(t==='snieg'){
      for(let j=0;j<W;j+=4){
        oval(X+j+2,Y,3,1.5,'#f3ffff');oval(X+j+2,Y+26,3,1.7,'#e3faff');
        if(j%12===0)rect(X+j,Y+27,1,3+j%5,'#d3f6ff');
      }
    }
    if(t==='las'||m.id==='city2')for(let j=0;j<20;j++){
      const u=X+3+Math.sin(j)*1.5,v=Y+7+j*.9;
      oval(u,v,1.5,1,green[1]);leaf(u-1,v-.5,green[4]);
    }
    if(t==='grota')gem(X+6,Y+45,4,'#80f4fe');
    if(t==='zamek')flag(X+8,Y+5,p[6]);
    if(t==='fiesta')garland(X,Y+17,W,false);
    if(t==='azulejo')for(let j=0;j<W;j+=5){rect(X+j,Y+27,5,4,ivory);oval(X+j+2,Y+29,1,1,'#326fc7')}
    if(t==='noc')for(let j=0;j<w;j++)if(x+j!==door)rect(X+j*16+6,Y+35,5,6,'#ffe69699');
  }
  function mural(x,y){
    // Wykuty łuk i dwa duchy o połączonych łapkach.
    rect(x-36,y-20,72,21,'#704741');
    for(let i=-35;i<35;i+=7)for(let j=0;j<4;j++)rect(x+i,y-20+5*j,6.5,4.5,j%2?'#d88d56':'#efb374');
    oval(x,y-16,29,15,'#875849');oval(x,y-16,28,14,'#ffd579');
    oval(x,y-16,26,13,'#504571');rect(x-26,y-16,52,15,'#504571');
    for(const d of [-1,1]){
      const u=x+d*12,c=d<0?'#ffc455':'#d7eaff';
      for(const z of [-1,1]){
        for(let i=0;i<5;i++)rect(u+z*4-i/2,y-22+i,i+1,1,c);
        oval(u+z*9,y-7,4,2,c);
      }
      oval(u,y-7,6,5,c);oval(u,y-14,8,6,c);
      oval(u+d*2,y-14,1,1.5,'#423551');oval(u-d*3,y-14,1,1.5,'#423551');star(u,y-18,ivory);
      if(d<0)crest(x-21,y-20,'gaj','#504571');else moon(x+21,y-20,3,'#504571');
    }
    for(let i=0;i<3;i++)note(x-5+i*5,y-20-Math.sin(i)*3,i===2?'#ab8192':ivory);
    rect(x-36,y,72,1.5,'#ad7557');
    for(const u of [-31,31])for(let i=0;i<9;i++)leaf(x+u+Math.sin(i),y-23+i,'#69954a');
  }
  function village(m){
    const t=themeOf(m);
    terrain(m);
    for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){
      const c=tileOf(m,x,y),X=x*16+8,Y=y*16+14,k=x+71*y;
      if(c==='#'&&t!=='grota')canopy(X,Y,t,k);
      if(ROOF_CH.includes(c)&&tileOf(m,x-1,y)!==c&&tileOf(m,x,y-1)!==c)street(m,x,y);
      if('SjAl&'.includes(c)){
        tile(m,x,y,drawUpper);
        if(c==='S'&&m.id==='las'){rect(X-6,Y-8,12,2,'#a875e8');rect(X+3,Y-7,2,7,'#7449aa');rect(X+3,Y-3,2,1,'#f0b4dc')}
      }
      if(c==='%'&&tileOf(m,x-1,y)!=='%'&&tileOf(m,x,y+1)!=='%'){
        const u=X+8;
        for(let i=0;i<28;i++){const w=7+i*.16;rect(u-w,Y-28+i,w*2,1,ink);rect(u-w+1,Y-28+i,w*2-2,1,i%6?'#ffebc5':'#eec18f')}
        oval(u,Y-28,10,6,'#b64434');rect(u-3,Y-8,6,8,ink);rect(u-2,Y-7,4,7,'#51839b');
      }
    }
    if(m.id==='city2')mural(309,350);
    if(m.id==='city3')for(let j=0;j<9;j++)landmark(172+6*(j%4),165+7*Math.floor(j/4),t,j);
    if(m.id==='city4'){
      // Latarnia w porcie
      for(let i=0;i<37;i++){const w=6+i*.09;rect(471-w,164+i,w*2,1,ink);rect(472-w,164+i,w*2-2,1,i%16<8?'#d64c44':ivory)}
      rect(463,154,16,12,ink);rect(465,155,12,9,'#ffd978');oval(471,153,9,3,'#4e6589');
    }
    if(m.id==='city6')garland(190,65,98,false);
    if(m.id==='city9'){
      // Dziecięcy rysunek nad wejściem do schroniska.
      const bg='#504575';
      rect(50,149,58,14,ink);rect(51,150,56,12,bg);
      moon(59,156,4,bg);star(72,154,straw);
      oval(87,155,4,4,'#d1a7ec');oval(87,155,2,2,'#f7d8b8');
      rect(83,158,9,2,'#b690ff');rect(90,158,7,1,'#b690ff');
      oval(79,158,3,2,'#a5adff');line(79,158,74,156,ivory);line(79,158,82,155,ivory);
      note(98,158,ivory);
      for(let i=0;i<5;i++){const u=353+i*8;star(u,152+i%3*3,ivory);note(u,169+i%2*4,'#eedafa')}
      moon(364,158,5,'#827bb7');
    }
    if(m.id==='city12')for(let i=0;i<5;i++){rect(209,268+i*7,62,7,'#c7dded');rect(209,268+i*7,62,1,ivory);rect(209,273+i*7,62,1,'#d5a659')}
  }

  function room(m){
    const ci=Number(m.id.match(/^city(\d+)/)?.[1]||1),t=CITIES[ci]?.theme||'gaj',id=m.id;
    const wood=m.floor==='o',hall=m.gymDeco||id.endsWith('_hq')||id.endsWith('_turniej');
    const color=id==='leo'?'#417dc3':id==='rosa'?'#ab69ae':id.endsWith('_heal')?'#d95162':hall?'#995280':palettes[t][id.endsWith('h1')?5:6];
    const p=tone(color),wall=wood?'#fff0c8':hall?'#c5b5c8':'#daedf3';
    const W=m.w*16;
    for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){
      const c=tileOf(m,x,y),X=x*16,Y=y*16,k=x+y*731;
      if(c==='X'){
        rect(X,Y,16,16,'#653c3c');rect(X+.5,Y+.5,15,14,wall);
        if(!y){
          for(let j=1;j<16;j+=4){rect(X+j,Y+1,.5,11,'#66415622');dot(X+j+2,Y+6,p[3])}
          rect(X,Y,16,2,ink);rect(X,Y+1,16,1,p[1]);rect(X,Y+13,16,2,p[1]);rect(X,Y+13,16,.5,straw);
        }else{
          rect(X+1,Y+1,14,14,p[1]);rect(X+1,Y+1,14,12,p[2]);rect(X+1,Y+1,14,1,p[3]);
          if(y%3===0)crest(X+8,Y+7,t,p[2]);
          else {rect(X+3,Y+3,10,8,p[1]);rect(X+3.5,Y+3.5,9,7,p[2])}
        }
        continue;
      }
      if(wood){
        for(let i=0;i<4;i++){
          const a=Y+i*4,u=X+(i%2?10:3);
          rect(X,a,16,4,'#c38b65');rect(X,a,16,3.5,['#edbd83','#f0c58f','#f4ca95','#edbe88'][(k+i)%4]);
          rect(X,a,16,.5,'#ffdea3');rect(u,a,.5,4,'#c38b65');rect(X+3+(k+i)%7,a+2,3,.5,'#dca473');
        }
      } else if(c==='O'&&!hall){
        rect(X,Y,16,16,'#acd1d5');rect(X,Y,15.5,15.5,(x+y)%2?'#e4f3ed':'#d6eeeb');rect(X,Y,15,.5,ivory);rect(X,Y,.5,15,ivory);
      }else tile(m,x,y,drawBase);
      if(wood&&'oKkbprVt'.includes(c)||!wood&&c==='O'){
        if(x===1)rect(X,Y,2,16,'#632d4626');
        if(y===1)rect(X,Y,16,2,'#632d4626');
      }
      if(wood&&c==='r'){
        rect(X,Y,16,16,p[2]);
        for(let i=0;i<4;i++){
          const d=i%2?1:-1,h=i>1;
          if(tileOf(m,x+(h?0:d),y+(h?d:0))==='r')continue;
          for(const [a,b] of [[0,p[0]],[1,straw],[2,p[1]]])rect(X+(h?0:d<0?a:15-a),Y+(h?(d<0?a:15-a):0),h?16:1,h?1:16,b);
        }
        oval(X+8,Y+8,3,3,p[1]);star(X+8,Y+8,straw);
      }
    }
    // Łukowate okna, dagerotypy i wzory nawiązujące do okolicy.
    for(let u=29;u<W-16;u+=42){
      if(hall){flag(u,3,color);continue}
      rect(u-9,3,18,11,ink);rect(u-8,4,16,9,t==='noc'?'#585a9f':'#88d0e6');
      oval(u+4,7,2,2,straw);rect(u-8,10,16,3,t==='snieg'?ivory:'#82bb63');
      rect(u-8,8,16,.6,ivory);rect(u,4,.6,9,ivory);
      for(const d of [-1,1])for(let i=0;i<11;i++)rect(u+d*7-1-(d>0?Math.abs(6-i)*.5:0),3+i,2+Math.abs(6-i)*.5,1,i===9?straw:p[2]);
      rect(u-10,13,20,1.5,'#aa6549');rect(u-10,13,20,.5,ivory);
    }
    if(id==='lab'||id.endsWith('_heal')||id.endsWith('_shop')){
      rect(W/2-12,2,24,12,ink);rect(W/2-11,3,22,10,ivory);
      if(id.endsWith('_heal')){rect(W/2-4,7,9,3,color);rect(W/2-1,4,3,9,color)}
      else if(id==='lab'){for(let j=-1;j<2;j++)oval(W/2+j*6,8,2,2,['#629546','#eb664d','#3caadc'][j+1])}
      else crest(W/2,8,t,ivory);
    }
    for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){
      const c=tileOf(m,x,y),X=x*16,Y=y*16,k=x+y*17;
      if(c==='X'&&m.wallMap===x+','+y){tile(m,x,y,drawUpper);continue}
      if(c==='b'||c==='t'){
        if(tileOf(m,x-1,y)===c||tileOf(m,x,y-1)===c)continue;
        let w=16,h=16;
        while(tileOf(m,x+w/16,y)===c)w+=16;
        while(tileOf(m,x,y+h/16)===c)h+=16;
        rect(X+2,Y+2,w,h,'#66363840');rect(X+1,Y,w-2,h,ink);rect(X,Y+1,w,h-2,ink);
        rect(X+1,Y+1,w-2,h-4,'#ae5940');rect(X+1,Y+1,w-2,h-6,'#f3b667');
        for(let j=4;j<h-5;j+=4)rect(X+1,Y+j,w-2,.5,'#d68b4c');
        if(c==='b'){
          rect(X+2,Y+3,w-4,h-6,'#fce5b5');
          for(const u of [X+4,X+w-14]){rect(u,Y+4,10,7,'#c79473');rect(u,Y+4,10,6,ivory)}
          rect(X+2,Y+11,w-4,h-14,p[2]);rect(X+2,Y+11,w-4,3,p[4]);
          for(let i=6;i<w-3;i+=9)for(let j=17;j<h-4;j+=8){
            if(id==='home')fruit(X+i,Y+j);
            else star(X+i,Y+j,ivory);
          }
          if(id==='leo'){
            for(let j=0;j<10;j++)rect(X+4+j,Y+11+j,12,1,ivory);
            rect(X+4,Y+21,10,6,'#ee6d35');rect(X+7,Y+21,4,2,p[2]);
          }
        }else if(id!=='lab'){
          rect(X+5,Y+1,7,h-5,p[1]);rect(X+6,Y+1,5,h-5,p[3]);
          oval(X+8,Y+6,3,2,ivory);oval(X+8,Y+5,2,1,'#915030');rect(X+11,Y+5,1,1,ivory);
          const u=X+w-11,v=Y+(h>20?13:6);
          if(id==='leo'||id==='rosa'||id.endsWith('h1')){
            rect(u-6,v-3,13,8,ink);rect(u-5,v-3,11,7,ivory);rect(u,v-3,.5,7,'#977653');
            for(let j=0;j<3;j++)rect(u-4,v-2+j*2,3,.5,'#9b7890');note(u+2,v+2,p[1]);
          }else{
            oval(u,v+2,7,3,p[0]);oval(u,v,7,3,ivory);fruit(u-2,v);fruit(u+2,v-1);leaf(u,v-2,green[2]);
          }
        }else{rect(X+1,Y+1,w-2,11,'#548591');rect(X+2,Y+2,w-4,9,'#a2dbcf')}
      }else if(c==='K'){
        rect(X,Y,16,16,ink);rect(X+1,Y,14,15,'#874935');
        for(let j=0;j<2;j++){
          rect(X,Y+7+j*7,16,1,'#ffc079');
          for(let i=0;i<5;i++){
            const h=3+((k+i+j)%3),u=X+2+i*2.5,v=Y+7+j*7-h;
            rect(u,v,2,h,['#a4d5ba','#e88864','#d8bc75','#88b7da','#ca9dcc'][(i+j+k)%5]);rect(u,v+1,2,.5,ivory);
          }
        }
      }else if(c==='p'){
        oval(X+8,Y+14,6,1.5,'#61333b45');rect(X+5,Y+9,7,6,ink);rect(X+5.5,Y+9,6,5,'#d86f47');
        rect(X+4,Y+9,9,1,straw);crown(X+8,Y+6,5,green,k);bloom(X+9,Y+3,p[4]);
      }else if(wood&&c==='k'){
        rect(X,Y,16,16,ink);rect(X+.5,Y+.5,15,14,p[2]);rect(X,Y,16,8,'#fff2cd');
        rect(X+6,Y+10,4,1,straw);
        if(x%2){rect(X+2,Y+1,12,6,'#628b96');rect(X+3,Y+2,10,4,'#9adad8');rect(X+7,Y,1,3,ivory)}
        else{fruit(X+5,Y+4);fruit(X+9,Y+3)}
      }else if(wood&&c==='V'){
        rect(X,Y,16,16,ink);rect(X+1,Y+1,14,11,'#38405c');rect(X+2,Y+2,12,8,'#68bdc7');
        line(X+3,Y+6,X+6,Y+3,ivory);dot(X+12,Y+13,straw);
      }else if(c==='k'){
        rect(X,Y,16,1,ivory);rect(X,Y+11,16,3,color);rect(X,Y+11,16,.5,straw);
        if(x%4===0){rect(X+3,Y+3,8,5,ivory);rect(X+4,Y+4,4,.5,p[2]);rect(X+4,Y+6,6,.5,p[2])}
      }else if(c==='G'||c==='g')tile(m,x,y,drawUpper);
      else if(c==='E'&&wood)tile(m,x,y,drawBase);
    }
  }

  function glow(x,y,r,c){
    for(let i=3;i>0;i--)oval(x,y,r*i/3,r*i/3,c+'19');
  }
  function wheel(x,y,time){
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2+time*.62,dx=Math.cos(a),dy=Math.sin(a);
      for(let j=0;j<15;j+=.5){
        const u=x+dx*j,v=y+dy*j;
        rect(u,v,1,1,ink);
        if(j>4)for(let k=1;k<4;k+=.5)rect(u+dy*k,v-dx*k,1,1,j>13?'#df6450':k>3?'#ddb678':ivory);
      }
    }
    oval(x,y,2,2,ink);oval(x,y,1,1,straw);
  }
  function effects(m,time,cx,cy){
    const t=themeOf(m),id=m.id;
    if(id==='city6'&&state.flags.lampiony){
      for(const [x,y] of [[121,115],[249,115],[120,198],[246,198]]){
        garland(x,y,102,true);glow(x+45,y+6,10+Math.sin(time*2),'#ffdf55');
      }
    }
    if(id==='city3'&&state.flags.cwirek_dar){
      const n=NPCS.ines_molinos;
      g.drawImage(CREATURES.cwirek.img,n.x*32+24,n.y*32-13,19,19);rect(n.x*16+15,n.y*16-4,4,1,'#3b86df');
    }
    if(id==='city4')glow(470,159,12+Math.sin(time*1.6)*2,'#ffe156');
    if(id==='city9_h0'&&state.beaten.sombra){
      for(const x of [115,130,145]){
        oval(x,85,6,3,'#905870');oval(x,84,6,2,ivory);
        if(state.flags.schronisko)oval(x,84,5,1.5,'#ee9885');
      }
      if(state.flags.nuty)note(72,59,ink);
    }
    if(m.edge==='X')return;
    for(let y=Math.max(0,Math.floor(cy/32));y<Math.min(m.h,cy/32+14);y++)
      for(let x=Math.max(0,Math.floor(cx/32)-2);x<Math.min(m.w,cx/32+16);x++){
        const c=tileOf(m,x,y),u=x*16+8,v=y*16+8;
        if(c==='%'&&tileOf(m,x-1,y)!=='%'&&tileOf(m,x,y+1)!=='%')wheel(u+8,v-21,time);
        if(c==='&'&&(t==='grota'||t==='noc'))glow(u,v-4,10+2*Math.sin(time+x),t==='noc'?'#ffcf68':'#74efff');
        if(c==='H'&&(t==='noc'||t==='snieg'))glow(u,v,12,'#ffc554');
        if(c==='H'&&t==='snieg'&&tileOf(m,x+1,y)==='.'){
          for(let j=0;j<3;j++){const h=(Math.floor(time*5)+j*7+x)%21;oval(u-5+Math.sin(h/4)*2,v-46-h,1+h/10,1+h/10,'#ffffffaa')}
        }
      }
  }
  function vista(t,b){
    if(t==='hala'){
      for(let x=14;x<240;x+=35){
        rect(x-5,0,10,75,'#40214433');rect(x-4,0,8,74,'#ffffffbb');
        flag(x,35,b.floorColor[1]);
      }
      rect(0,71,240,2,'#ffec9c');rect(0,73,240,2,'#613453');
      for(let i=0;i<9;i++)line(120+(i-4)*12,75,120+(i-4)*51,136,'#ffffff66');
      for(const y of [81,90,103,124])rect(0,y,240,.5,'#ffffff77');
      return;
    }
    if(t==='plaza'||t==='azulejo'){
      rect(0,46,240,16,'#369bbf');rect(0,56,240,7,'#60d4d7');
      for(let i=0;i<100;i++)rect(rand(i,5)*240,46+rand(2,i)*17,1+i%6,.5,'#b7f5ea');
      for(let x=0;x<240;x+=6)oval(x,63+Math.sin(x*.11),4,1,ivory);
      rect(98,39,1,12,ink);rect(93,51,13,2,ink);
      for(let j=0;j<10;j++)rect(97-j*.6,40+j,j*.6+1,1,ivory);
    }
    if(t==='noc'){for(let i=0;i<22;i++)star(rand(i,23)*240,rand(32,i)*35,ivory)}
    if(t==='fiesta'||t==='zamek')garland(76,12,160,t==='fiesta'&&state.flags.lampiony);
    if(t==='snieg'||t==='fiesta'||t==='wiatraki'){
      for(let j=0;j<20;j++){
        const u=3+j*5,v=71+Math.sin(j*.53)*2;
        if(t==='snieg'){rect(u,v-8,1,7,'#406484');oval(u,v-8,3,4,'#598294');oval(u,v-10,3,2,'#f3fcff')}
        else {oval(u,v-2,4,2,'#639952');oval(u,v-3,3,1.5,'#9cc44e');if(j%2)landmark(u,v-2,t,j)}
      }
    }
    if(t==='wiatraki'){
      rect(112,38,12,23,ivory);oval(118,38,7,4,'#ba5145');
    }
    for(let i=0;i<11;i++){
      const x=i*24,y=72+Math.sin(i)*6;
      if(t==='grota'){gem(x,y,4+i%5,i%2?'#7cc4ff':'#bc95ff');gem(x-6,y+1,3,'#80e4ee')}
      else if(t==='las'||i<2||i>8)canopy(x,y,t,i);
      if(t==='zamek')flag(x,48,'#a33c50');
    }
    for(let i=0;i<62;i++) {
      const x=rand(i,2)*240,y=80+rand(i,3)*54;
      rect(x,y,i%4+1,.5,'#ffffff66');
      if(i<14&&x<220)landmark(x,133-i%6,t,i);
    }
  }
  function backdrop(b,time){
    const key=b.theme+':'+(b.floorColor||'')+':'+!!state.flags.lampiony;
    if(!cached.has(key))cached.set(key,drawGrid(240,136,()=>vista(b.theme,b)));
    ctx.drawImage(cached.get(key),0,0);g=ctx;
    if(b.theme==='wiatraki')wheel(118,40,time);
  }

  function drawMap(m){
    if(m.edge==='X')return room(m);
    if(m.id!=='town'&&m.id!=='route1')return village(m);
    floor(m);
    if(m.id==='town'){
      house(3,3,4,4,false,1);house(24,3,4,26,false,2);house(6,15,6,9,true,3);house(18,15,4,19,false,1);
      fountain();
      // Sznur chorągiewek nad rynkiem
      for(let i=0;i<=74;i+=.5){
        const x=194+i,y=151+Math.round(14*Math.sin(Math.PI*i/74))/2;
        dot(x,y,'#855143');
        if(i%9===3)for(let k=0;k<5;k+=.5)rect(x-2+Math.floor(k)/2,y+k+.5,5-Math.floor(k),.5,['#ea6549','#ffde58','#418ca0',ivory][Math.floor(i/9)%4]);
      }
      for(const x of [194,268]){rect(x-1,148,3,12,'#804737');rect(x-1,148,1,11,straw)}
      for(const [x,y] of [[56,96],[103,96],[299,288],[181,288],[390,96]]){
        oval(x+1,y,7,2,'#64a457');rect(x-6,y-7,13,8,ink);rect(x-5,y-6,11,6,'#b46339');
        for(let i=-1;i<=1;i++)fruit(x+i*4,y-7+(i!==0));
        rect(x-5,y-5,11,2,straw);rect(x-5,y-2,11,1,'#e9a858');
      }
      for(const x of [155,323])for(const y of [168,210])pot(x,y,'#ff8971');
    }
    for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){
      const c=tileOf(m,x,y),X=x*16,Y=y*16;
      if(c==='Y'||c==='T')tree(X+7,Y+14,c==='T',x+61*y);
      if(c==='S'||c==='F'||c==='j'){
        g.save();g.translate(2*X,2*Y);drawUpper(g,m,x,y);
        if(c==='F')spr(g,'fence_'+bitsWE(m,x,y,ch=>ch==='F'));
        g.restore();
      }
    }
  }
  function world(time,cx,cy){
    if(!cached.has(cur)){
      // Ograniczamy pamięć map na telefonie.
      if(cached.size>=6)cached.delete(cached.keys().next().value);
      building=cur;
      try{cached.set(cur,drawGrid(cur.w*16,cur.h*16,()=>drawMap(cur)))}finally{building=null}
    }
    ctx.drawImage(cached.get(cur),-cx,-cy,cur.w*32,cur.h*32);
    ctx.save();ctx.translate(-cx,-cy);g=ctx;
    effects(cur,time,cx,cy);
    const frame=Math.floor(time*7);
    if(cur.id==='town'){
      for(const d of [-1,1]){
        for(let j=0;j<9;j+=.5){
          const c=Math.floor(j)%3===frame%3?'#fffbd9':'#85e8ff';
          rect(272+d*j,179-j+j*j*.24,.5,1.5,c);
          rect(272+d*5,187+j,1,.5,c);
        }
        rect(272+d*6-1,196+frame%2,3,1,'#eaffee');
      }
      for(const x of [98,434,338,178])for(let i=0;i<3;i++){
        let k=(i*8+Math.floor(time*6)+x)%24;
        oval(x+Math.sin(k*.4)*2,(x<122||x>400?41:233)-k,1+Math.floor(k/9),1+Math.floor(k/9),'rgba(255,255,225,'+(.82-k*.032)+')');
      }
    }
    ctx.restore();
  }

  function hills(y,amp,phase,color) {
    for(let i=0;i<240;i+=.5){
      const v=y+Math.round(amp*2*(Math.sin(i*.039+phase)+.44*Math.cos(i*.082+phase)))/2;
      rect(i,v,.5,80-v,color);
    }
  }
  function landscape(){
    ['#76cff3','#8edbf6','#a6e4f5','#bfedf0','#e1f4d8'].forEach((c,i)=>rect(0,i*11,240,12,c));
    oval(133,22,12,12,'#ffec9a');oval(133,22,10,10,'#fff6bb');
    for(const [x,y,a] of [[85,21,9],[113,30,7],[200,14,9],[220,29,6],[12,33,8],[155,10,4]]){
      oval(x,y,a*2,2,'#deeff5');oval(x-3,y-2,a,a-2,'#fff9e4');oval(x+a-3,y-1,a-2,a-4,'#fff9e4');
      rect(x-2*a,y-1,4*a,2,'#fff9e4');
    }
    hills(42,5,0,'#83bdbe');hills(49,4,3,'#67ac93');hills(52,3,1,'#9cc76b');
    for(let i=0;i<11;i++){
      const x=12+i*9,y=48+Math.round(4*Math.sin(i*.78));
      if(i%3===0)oval(x-3,y-2,1,7,'#3a836d');
      const h=i===6?12:5;
      rect(x,y-h,8,h,'#ffe9b6');rect(x+6,y-h,2,h,'#df9f78');
      for(let j=0;j<4;j+=.5)rect(x-1+j,y-h-j,10-2*j,.5,j===3?'#fbab68':'#cd6548');
      rect(x+2,y-h+1,2,2,'#638484');rect(x+4,y-2,1,2,'#764548');
    }
    hills(56,3,3,'#549963');
    for(let i=0;i<55;i++){
      const y=55+Math.round(5*Math.sin(i*.29));
      oval(i*5,y,4,3,'#498e65');oval(i*5-1,y-2,3,2,'#77ae54');
    }
    rect(0,61,240,90,'#addb68');rect(0,62,240,4,'#c7e673');
    for(let i=0;i<270;i++){
      const x=rand(i,21)*240,y=62+rand(i,51)*74;
      rect(x,y,1+i%6,.5,i%3===0?'#99cf66':'#c3e271');
      if(i%6===0)leaf(x,y,'#76bb54');
    }
    for(const [x,y] of [[4,72],[22,68],[115,68],[232,70],[245,88],[-6,98]])tree(x,y,x<40,x+10);
    for(let j=0;j<20;j++){
      const x=j*12,y=133+Math.round(Math.sin(j*.5)*2);
      oval(x,y,10,4,'#6bae54');leaf(x,y-2,'#c6da65');
    }
    for(let j=0;j<60;j++){
      const x=rand(j,32)*240,y=65+rand(j,22)*70;
      if(j%2 && y>85 && x>100)continue;
      bloom(x,y,j%2?'#ff8d63':ivory);
    }
    for(let j=0;j<8;j++){tall(2+j*3,131-j%5,j*2);tall(236-j*3,134-j%4,j*3)}
  }
  function scene(time){
    if(!cached.has('duel'))cached.set('duel',drawGrid(240,136,landscape));
    ctx.drawImage(cached.get('duel'),0,0,480,272);
    g=ctx;
    ctx.save();
    for(let j=0;j<3;j++){
      const x=122+Math.floor(time*4+j*9)%83,y=17+j*4,f=Math.floor(time*4+j)%2;
      line(x,y,x+1,y-f,'#427e91');line(x,y,x-1,y-f,'#427e91');
    }
    ctx.restore();
    return (x,y,rx)=>{
      ctx.save();ctx.translate(Math.round(x),Math.round(y));
      const r=rx/2;
      oval(1,1,r,7,'#6fa950');oval(0,0,r,7,'#498b51');oval(0,-1,r-1,6,'#8dc953');
      oval(-1,-2,r-3,5,'#c7e96b');
      for(let i=0;i<19;i++){
        const a=i/19*Math.PI*2;
        leaf(Math.round((r-5)*Math.cos(a)),Math.round(5*Math.sin(a)),'#95c64a');
      }
      oval(0,0,13,2,'#87b450');
      bloom(-r+5,-1,ivory);bloom(r-8,3,'#ffd04c');ctx.restore();
    };
  }
  function front(x,y){
    if(['snieg','grota','noc'].includes(cur.theme))return spr(ctx,'tallf_'+cur.theme,x,y);
    ctx.save();ctx.translate(x,y-18);g=ctx;
    for(let i=0;i<3;i++)tall(2+i*5,15,7*i);ctx.restore();
  }
  // Mały sad z Naranji w oknie opieki. W środku zostaje miejsce na Solka i piłkę.
  function meadow(x,y){
    if(!cached.has('sad'))cached.set('sad',drawGrid(100,105,()=>{
      rect(0,0,100,105,'#a4dded');
      for(const [u,v] of [[15,12],[80,18]]){
        oval(u,v,10,2,'#fff6db');oval(u-3,v-1,4,3,'#fff6db');oval(u+2,v-2,4,4,'#fff6db');
      }
      oval(25,57,54,24,'#7cbca6');oval(84,58,50,21,'#96c781');
      rect(0,46,100,59,'#85bf65');oval(48,77,82,28,'#b4dc77');
      tree(1,54,true,4);tree(98,57,true,5);
      for(let i=0;i<38;i++)leaf(rand(i,5)*100,52+rand(i,7)*23,i%2?'#9cc861':'#cfe888');
      for(const [u,v] of [[5,65],[13,62],[17,70],[85,65],[94,69]])bloom(u,v,u%2?ivory:'#ff8a75');
      oval(50,68,22,3,'#89bf63');
    }));
    ctx.save();ctx.beginPath();ctx.roundRect(x,y,200,209,10);ctx.clip();
    ctx.drawImage(cached.get('sad'),x,y);ctx.restore();
  }
  return {world,scene,front,backdrop,meadow};
})();
const {world:paintWorld,scene:paintScene,front:grassFront}=orchard;
