/* Coin intro: stands still and covers the screen, glides into its seat, then starts to turn. */
(function(){
  var coin=document.getElementById('coin'), seat=document.getElementById('seat'), veil=document.getElementById('veil'), b=document.body, RATE=0.55;
  coin.defaultPlaybackRate=RATE; coin.playbackRate=RATE; coin.addEventListener('play',function(){coin.playbackRate=RATE});
  function done(){b.classList.remove('intro');veil.classList.add('off');}
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){done();return;}
  if('scrollRestoration' in history)history.scrollRestoration='manual';
  coin.pause();
  // The diagonal of the window, so the coin reaches every corner.
  var big=Math.hypot(innerWidth,innerHeight)*1.03, L=(innerWidth-big)/2, T=(innerHeight-big)/2, started=false;
  coin.classList.add('fly');
  Object.assign(coin.style,{width:big+'px',height:big+'px',left:L+'px',top:T+'px',opacity:0});
  function start(){
    if(started)return; started=true;
    coin.style.opacity=1;
    coin.animate([{opacity:0,transform:'scale(.35)'},{opacity:1,offset:.35},{opacity:1,transform:'scale(1)'}],{duration:900,easing:'cubic-bezier(.2,.8,.2,1)'});
    setTimeout(function(){
      scrollTo({top:0,left:0,behavior:'instant'});
      var r=seat.getBoundingClientRect(), k=r.width/big;
      coin.style.transformOrigin='0 0'; done();
      coin.animate([{transform:'translate(0,0) scale(1)'},{transform:'translate('+(r.left-L)+'px,'+(r.top-T)+'px) scale('+k+')'}],{duration:1600,easing:'cubic-bezier(.65,0,.25,1)',fill:'forwards'}).onfinish=function(){
        coin.getAnimations().forEach(function(x){x.cancel()});coin.classList.remove('fly');coin.removeAttribute('style');
        var o=coin.play();if(o)o.catch(function(){});
      };
    },1900);
  }
  // Wait for the picture, so nobody sees an empty screen; never wait more than 3 seconds.
  var pic=new Image(); pic.src=coin.poster; (pic.decode?pic.decode():Promise.resolve()).then(start,start); setTimeout(start,3000);
})();
