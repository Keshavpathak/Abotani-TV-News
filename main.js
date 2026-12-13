const {app,BrowserWindow,shell}=require('electron');
function create(){const w=new BrowserWindow({width:1440,height:900,minWidth:1024,minHeight:640,backgroundColor:'#0a0a0d',autoHideMenuBar:true,icon:'assets/logo.png',webPreferences:{contextIsolation:true}});
w.loadFile('index.html');
w.webContents.setWindowOpenHandler(({url})=>{shell.openExternal(url);return{action:'deny'}});}
app.whenReady().then(create);
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit()});
