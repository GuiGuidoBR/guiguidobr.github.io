const { serve, chrome } = require('./servidor.cjs');
(async()=>{const s = serve();
const b=await chrome();const u=`http://127.0.0.1:${s.address().port}/`;
let p=await b.newPage({viewport:{width:390,height:780}});p.on('pageerror',e=>console.log('ERR',e.message));await p.route('**/three.min.js',r=>r.abort());await p.goto(u);await p.waitForTimeout(1500);await p.screenshot({path:'testes/fotos/f-sem.png',fullPage:true});
const c=await b.newContext({viewport:{width:1000,height:700},reducedMotion:'reduce'});p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));await p.goto(u);await p.waitForTimeout(1500);await p.evaluate(()=>scrollTo(0,document.querySelectorAll('.marco')[6].offsetTop));await p.waitForTimeout(1200);console.log('calmo',await p.evaluate(()=>document.querySelectorAll('.fala')[6].querySelector('.placar').innerText.replace(/\s+/g,' ')));await p.screenshot({path:'testes/fotos/f-calmo.png'});await b.close();s.close()})();
