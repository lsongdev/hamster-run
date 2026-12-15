const install=document.querySelector('#install');
const help=document.querySelector('#install-help');
const instructions=document.querySelector('#install-instructions');
const appMode=matchMedia('(display-mode: standalone)');
const appleMobile=/iPhone|iPad|iPod/i.test(navigator.userAgent)||
  (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let promptEvent=null;

function update() {
  install.hidden=appMode.matches||navigator.standalone===true;
  install.textContent=promptEvent?'安装游戏':'添加到主屏幕';
}
function explain() {
  instructions.textContent=appleMobile
    ? '在 Safari 打开游戏，点「分享」→「添加到主屏幕」。如果看到「作为网页 App 打开」，保持开启，然后点「添加」。'
    : '打开浏览器菜单，选择「安装应用」或「添加到主屏幕」。如果没有该选项，可用 Chrome 或 Edge 打开再试。';
  if(!help.open)help.showModal();
}

addEventListener('beforeinstallprompt',event=>{
  event.preventDefault();
  promptEvent=event;
  update();
});
addEventListener('appinstalled',()=>{
  promptEvent=null;
  if(help.open)help.close();
  install.hidden=true;
});
appMode.addEventListener('change',update);
install.addEventListener('click',async()=>{
  const available=promptEvent;
  if(!available){explain();return;}
  promptEvent=null;
  try {
    await available.prompt();
    const choice=await available.userChoice;
    if(choice?.outcome==='accepted'){install.hidden=true;return;}
  } catch {
    explain();
  }
  update();
});
update();
