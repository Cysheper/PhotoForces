(function(){
  // 避免重复注入
  if (typeof window === 'undefined') return;
  if (window.__pfBrandInjected) return;
  window.__pfBrandInjected = true;

  function createStyle(css){
    const s = document.createElement('style');
    s.setAttribute('data-pf-brand','1');
    s.appendChild(document.createTextNode(css));
    document.head.appendChild(s);
  }

  const css = `
#pf-global-brand {
  position: fixed;
  top: 12px;
  left: 12px;
  /* 不要太高，确保模态（放大查看）能覆盖在上面 */
  z-index: 900;
  display: inline-block;
  padding: 8px 12px;
  border-radius: 10px;
  font-weight: 900;
  font-size: 14px;
  line-height: 1;
  color: #fff;
  background: linear-gradient(90deg, #ff4d6d 0%, #ff8a00 50%, #8a2be2 100%);
  box-shadow: 0 8px 28px rgba(0,0,0,0.32), 0 2px 6px rgba(0,0,0,0.12);
  -webkit-text-stroke: 0.6px rgba(0,0,0,0.12);
  text-shadow: 0 6px 18px rgba(0,0,0,0.24);
  transform-origin: left top;
  pointer-events: none;
  opacity: 0.98;
  user-select: none;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial;
}
@media (max-width:640px){
  #pf-global-brand { top:8px; left:8px; padding:6px 10px; font-size:13px; border-radius:8px; }
}
`;

  function injectBrand(text){
    if(!document) return;
    if(document.getElementById('pf-global-brand')) return;
    createStyle(css);
    const el = document.createElement('div');
    el.id = 'pf-global-brand';
    el.setAttribute('aria-hidden','true');
    el.textContent = text || 'PhotoForces';
    document.body.appendChild(el);
    return el;
  }

  // 自动注入一次（导出到 window 供手动调用或覆盖）
  window.initPfBrand = function(text){ return injectBrand(text); };
  // 自动注入默认文案
  try{ injectBrand('PhotoForces'); }catch(e){ /* ignore */ }

  // 为模块系统提供默认导出（CommonJS/ESM 兼容）
  if(typeof module !== 'undefined' && module.exports){
    module.exports = { initPfBrand: window.initPfBrand };
  } else if (typeof define === 'function' && define.amd){
    define([], function(){ return { initPfBrand: window.initPfBrand }; });
  } else {
    // 若通过 ESM 导入，支持默认导出（某些打包器会忽略此处）
    window.__pfBrandModule = { initPfBrand: window.initPfBrand };
  }
})();
