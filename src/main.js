import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import router from './router'

// 全局错误捕获，便于捕获并打印运行时错误（包括堆栈溢出）
window.addEventListener('error', (e) => {
	// e.error 可能包含 Error 对象
	console.error('[Global error] ', e.error || e.message || e)
	try { if (e.error && e.error.stack) console.error(e.error.stack) } catch(_){}
})
window.addEventListener('unhandledrejection', (ev) => {
	console.error('[Unhandled Rejection]', ev.reason)
	try { if (ev.reason && ev.reason.stack) console.error(ev.reason.stack) } catch(_){}
})

createApp(App).use(router).mount('#app')
