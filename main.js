const {app,BrowserWindow,shell,protocol,net,session,ipcMain}=require('electron');
const path=require('path');
const {pathToFileURL}=require('url');

/* Serve the UI from app://news/ instead of file://.
   file:// pages send no Referer, which makes YouTube embeds fail with
   "Video player configuration error" (Error 153). A standard, secure
   custom scheme gives the page a real origin, and the header fix below
   guarantees a valid Referer on the YouTube embed document itself. */
protocol.registerSchemesAsPrivileged([
  {scheme:'app',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true,stream:true}}
]);

const APP_ROOT=__dirname;
function serveApp(request){
  const u=new URL(request.url);
  if(u.hostname!=='news')return new Response('Not found',{status:404});
  let rel;
  try{rel=decodeURIComponent(u.pathname)}catch{return new Response('Bad request',{status:400})}
  if(rel==='/'||rel==='')rel='/index.html';
  const filePath=path.normalize(path.join(APP_ROOT,rel));
  if(filePath!==APP_ROOT&&!filePath.startsWith(APP_ROOT+path.sep))
    return new Response('Forbidden',{status:403});
  return net.fetch(pathToFileURL(filePath).toString());
}

/* Belt-and-braces for Error 153: force a valid Referer/Origin on the
   YouTube embed document request (sub-frame only, so the player's own
   API calls are untouched). */
function fixYouTubeEmbedHeaders(){
  session.defaultSession.webRequest.onBeforeSendHeaders(
    {urls:['*://www.youtube.com/embed/*','*://www.youtube-nocookie.com/embed/*']},
    (details,callback)=>{
      if(details.resourceType&&details.resourceType!=='subFrame')
        return callback({requestHeaders:details.requestHeaders});
      const headers={...details.requestHeaders};
      headers['Referer']='https://abotanitv.in/';
      headers['Origin']='https://abotanitv.in';
      callback({requestHeaders:headers});
    });
}

/* Renderer API calls go through the main process: WordPress returns an
   empty Access-Control-Allow-Origin for an app:// origin, so a direct
   renderer fetch would be CORS-blocked. Allowlist keeps this from
   becoming a general-purpose proxy. */
const FETCH_ALLOW=[
  /^https:\/\/(www\.)?abotanitv\.in\//,
  /^https:\/\/hindi\.abotanitv\.in\//,
  /^https:\/\/www\.youtube\.com\/feeds\/videos\.xml\?/,
  /^https:\/\/api\.open-meteo\.com\//
];
ipcMain.handle('atv:fetch-text',async(_event,url)=>{
  if(typeof url!=='string'||!FETCH_ALLOW.some(r=>r.test(url)))
    throw new Error('Blocked URL');
  const r=await net.fetch(url,{headers:{'User-Agent':'AbotaniTVNews/1.0.2'}});
  return {status:r.status,ok:r.ok,text:await r.text()};
});

const EXTERNAL_OK=/^(https?|mailto|tel):/i;
function create(){
  const w=new BrowserWindow({
    width:1440,height:900,minWidth:1024,minHeight:640,
    backgroundColor:'#0a0a0d',autoHideMenuBar:true,
    icon:path.join(__dirname,'assets','logo.png'),
    webPreferences:{
      contextIsolation:true,nodeIntegration:false,
      preload:path.join(__dirname,'preload.js')
    }});
  /* window.open / target=_blank: always the default browser, never a
     second app window showing a website. */
  w.webContents.setWindowOpenHandler(({url})=>{
    if(EXTERNAL_OK.test(url))shell.openExternal(url);
    return {action:'deny'};
  });
  /* The main window must never navigate away from the app UI to a
     website (e.g. a link that slipped past the renderer's handler).
     External links open in the default browser; the app stays put.
     Sub-frames (YouTube player) are not affected by will-navigate. */
  w.webContents.on('will-navigate',(event,url)=>{
    if(url.startsWith('app://news/'))return;
    event.preventDefault();
    if(EXTERNAL_OK.test(url))shell.openExternal(url);
  });
  /* Safety net: if the app:// protocol ever fails to serve the UI,
     fall back to the old file:// load instead of a blank window. */
  let fellBack=false;
  w.webContents.on('did-fail-load',(_e,_code,_desc,url,isMainFrame)=>{
    if(isMainFrame&&!fellBack&&url.startsWith('app://')){
      fellBack=true;
      w.loadFile(path.join(__dirname,'index.html'));
    }
  });
  w.loadURL('app://news/index.html');
}

app.whenReady().then(()=>{
  protocol.handle('app',serveApp);
  fixYouTubeEmbedHeaders();
  session.defaultSession.setPermissionRequestHandler((_wc,permission,cb)=>{
    cb(permission==='notifications');
  });
  create();
  app.on('activate',()=>{
    if(BrowserWindow.getAllWindows().length===0)create();
  });
});
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit()});
