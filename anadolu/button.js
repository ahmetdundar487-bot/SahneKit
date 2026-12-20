(() => {
  'use strict';
  const thread=document.getElementById('thread');
  if(!thread)return;
  function install(){
    for(const turn of thread.querySelectorAll('article.ans')){
      const bar=turn.querySelector('.tools');
      if(!bar||bar.querySelector('[data-sahnekit]'))continue;
      const btn=document.createElement('button');
      btn.type='button';btn.dataset.sahnekit='1';btn.className='ic';
      btn.title='Yanıtı videoya dönüştür';btn.setAttribute('aria-label',btn.title);
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      const path=document.createElementNS(svg.namespaceURI,'path');
      path.setAttribute('d','M3 4h18v16H3z M10 8l6 4-6 4z');
      svg.setAttribute('viewBox','0 0 24 24');svg.append(path);btn.append(svg);
      btn.addEventListener('click',()=>{
        const answer=turn.querySelector('p')?.textContent;
        if(!answer)return;
        const target=window.open('/sahnekit.html#anadolu','_blank');
        if(!target){window.alert('Bu yerel pencere için yeni sekmelere izin ver.');return}
        function receive(e){
          if(e.origin!==location.origin||e.source!==target||e.data?.type!=='sahnekit-ready')return;
          target.postMessage({type:'sahnekit-answer',text:answer},location.origin);
          window.removeEventListener('message',receive);
        }
        window.addEventListener('message',receive);
        setTimeout(()=>window.removeEventListener('message',receive),30000);
      });
      bar.append(btn);
    }
  }
  new MutationObserver(install).observe(thread,{childList:true,subtree:true});install();
})();
