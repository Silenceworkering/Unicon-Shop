'use strict'
if(window.top!==window.self){document.body.replaceChildren();throw Error("Откройте редактор в отдельном окне")}
const q=s=>document.querySelector(s),repo='https://api.github.com/repos/Silenceworkering/Unicon-Shop',url=repo+'/contents/public/settings.json',branch='silencedesign'
let key='',sha=''
const msg=t=>q('#message').textContent=t
async function api(path,body){
 const res=await fetch(path,{method:body?'PUT':'GET',headers:{Authorization:'Bearer '+key,Accept:'application/vnd.github+json','Content-Type':'application/json'},cache:'no-store',redirect:'error',body:body?JSON.stringify(body):undefined})
 if(!res.ok){
 const info=await res.json().catch(()=>({}))
 const detail=String(info.message||'')
 const step=body?'Сохранение настроек':path.endsWith('/user')?'Проверка аккаунта':'Чтение настроек'
 let why='Запрос отклонён. Проверьте доступ к Silenceworkering/Unicon-Shop.'
 if(res.status===401)why='GitHub не принял токен. Проверьте срок действия и правильность копирования.'
 else if(res.status===409)why='Настройки уже изменились. Скопируйте свои правки и войдите заново.'
 else if(res.status===429||res.headers.get('x-ratelimit-remaining')==='0'||/rate limit|abuse detection/i.test(detail))why='Превышен лимит GitHub. Повторите позже.'
 else if(/branch protection|protected branch|repository rule|pull request/i.test(detail))why='Правила ветки требуют публикации через pull request.'
 else if(res.status===404)why='Не виден файл public/settings.json. Проверьте выбор репозитория Unicon-Shop и ветки silencedesign.'
 else if(res.status===403&&body)why='Запись запрещена. Проверьте владельца Silenceworkering, выбор Unicon-Shop и Contents → Read and write. Можно сохранить через GitHub ниже.'
 else if(res.status===403&&path.endsWith('/user'))why='GitHub отклонил проверку аккаунта до обращения к репозиторию. Доступен редактор без токена.'
 else if(res.status===403)why='Не удалось прочитать настройки. Проверьте доступ к Unicon-Shop и разрешение Contents.'
 throw Error(step+' ('+res.status+'). '+why)
 }
 return res.json()
}
const labels=['Визитка / нижняя граница','Сайт компании','Магазин','Калькулятор','Онлайн-запись','Приём оплаты','Интеграция с CRM','Анимация','Флагман / верхняя граница']
function work(w){
 const box=document.createElement('fieldset')
 box.innerHTML='<label>Название<input maxlength="60"></label><label>Ссылка<input maxlength="400"></label><label>Описание<textarea maxlength="350" rows="3"></textarea></label><div class="bar"><label><input type="checkbox"> Показывать</label><button>Выше</button><button>Ниже</button><button>Убрать из списка</button></div>'
 const [name,link,desc,vis]=box.querySelectorAll('input,textarea')
 name.value=w.title;link.value=w.url;desc.value=w.description;vis.checked=w.visible;box.dataset.color=w.color
 const [up,down,del]=box.querySelectorAll('button')
 up.onclick=()=>{if(box.previousElementSibling)box.previousElementSibling.before(box)}
 down.onclick=()=>{if(box.nextElementSibling)box.nextElementSibling.after(box)}
 del.onclick=()=>{if(confirm('Убрать карточку из списка?'))box.remove()}
 q('#portfolio').append(box)
}
function display(s){
 q('#access').hidden=true;q('#editor').hidden=false
 q('#account').textContent=key?'GitHub · Silenceworkering / silencedesign':'Без токена. Сохранить изменения можно через GitHub внизу страницы.'
 q('#availability').value=s.status
 q('#pricing').replaceChildren()
 labels.forEach((text,i)=>{
 const lab=document.createElement('label');lab.textContent=text
 const input=document.createElement('input');input.type='number';input.min=5000;input.max=1000000;input.step=5000;input.required=true;input.value=[...s.prices,s.max][i];lab.append(input);q('#pricing').append(lab)
 })
 q('#portfolio').replaceChildren();s.works.forEach(work)
 q('#publish').disabled=!key;msg('')
}
q('#test').onclick=async()=>{key='';q('#token').value='';try{display(await (await fetch('/settings.json',{cache:'no-store'})).json())}catch{msg('Не удалось загрузить настройки.')}}
q('#login').onclick=async()=>{
 const token=q('#token').value.trim();q('#token').value=''
 if(!token.startsWith('github_pat_'))return msg('Нужен fine-grained token GitHub.')
 q('#test').disabled=q('#login').disabled=true
 try{
 key=token;msg('Проверяю доступ…')
 const user=await api('https://api.github.com/user')
 if(user.login.toLowerCase()!=='silenceworkering')throw Error('Вход доступен владельцу репозитория.')
 const file=await api(url+'?ref='+branch)
 sha=file.sha
 display(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(file.content),x=>x.charCodeAt(0)))))
 }catch(e){key='';msg(e.message)}
 finally{q('#test').disabled=q('#login').disabled=false}
}
q('#add').onclick=()=>{work({title:'',description:'',url:'',visible:true,color:'#dfe4ec'});q('#portfolio').lastChild.querySelector('input').focus()}
q('#logout').onclick=()=>{key='';location.replace('/manage/')}
function read(){
 const prices=Array.from(document.querySelectorAll('#pricing input'),i=>{if(!i.checkValidity())throw Error('Цены указываются с шагом 5 000 ₽.');return +i.value})
 const max=prices.pop()
 if(!(prices[0]<prices[1]&&prices[1]<prices[2]&&prices[2]<max))throw Error('Проверьте порядок цен. Визитка < сайт компании < магазин < флагман.')
 const works=Array.from(document.querySelectorAll('fieldset'),box=>{
 const [name,link,desc,vis]=box.querySelectorAll('input,textarea')
 const w={title:name.value.trim(),url:link.value.trim(),description:desc.value.trim(),visible:vis.checked,color:box.dataset.color}
 const u=new URL(w.url,location.origin)
 if(!w.title||!w.url||!w.description||u.protocol!=='https:'&&u.origin!==location.origin||u.origin===location.origin&&(!/^\/[a-z0-9_-]+\/$/i.test(w.url)||u.pathname.startsWith('/manage')))throw Error('Проверьте название, описание и ссылку работы.')
 return w
 })
 if(!works.some(w=>w.visible))throw Error('Оставьте хотя бы одну работу.')
 return {prices,max,status:q('#availability').value,works}
}
q('#preview').onclick=()=>{
 try{const s=read();msg('');const report=q('#report');report.hidden=false;report.textContent=[q('#availability').selectedOptions[0].textContent,s.prices[0]+' – '+s.max+' ₽',...s.works.filter(w=>w.visible).map(w=>w.title)].join(' · ')
 sessionStorage.setItem('sd-preview',JSON.stringify(s));window.open('/?preview=1#works','_blank')
 }catch(e){msg(e.message)}
}
q('#publish').onclick=async()=>{
 if(!key)return
 try{
 const s=read()
 if(!confirm('Сохранить настройки в GitHub и обновить публичный сайт?'))return
 q('#publish').disabled=true;msg('Сохраняю…')
 const content=btoa(Array.from(new TextEncoder().encode(JSON.stringify(s,null,2)),b=>String.fromCharCode(b)).join(''))
 const result=await api(url,{message:'Update SilenceDesign settings',branch,sha,content})
 sha=result.content.sha;msg('Сохранено в GitHub. Дождитесь автоматической публикации Render.')
 }catch(e){msg(e.message)}finally{q('#publish').disabled=!key}
}
window.addEventListener('pagehide',()=>{key='';q('#publish').disabled=true})

q('#test').textContent='Редактор без токена'
const manual=document.createElement('section')
manual.innerHTML='<h2>Сохранение через GitHub</h2><p>Токен не нужен. Скопируйте настройки, откройте файл на GitHub и замените его содержимое. Проверьте отличия и нажмите Commit changes в ветке silencedesign. Для публикации нужны права записи.</p><div class="bar"><button id="copyConfig">Скопировать настройки</button><a href="https://github.com/Silenceworkering/Unicon-Shop/edit/silencedesign/public/settings.json" rel="noopener noreferrer" target="_blank">Открыть файл на GitHub</a></div><textarea hidden readonly aria-label="Настройки для копирования" rows="8"></textarea>'
q('#editor').append(manual)
q('#copyConfig').onclick=async()=>{
 const area=manual.querySelector('textarea')
 try{area.value=JSON.stringify(read(),null,2)}catch(e){msg(e.message);return}
 try{await navigator.clipboard.writeText(area.value);area.hidden=true;msg('Настройки скопированы. Откройте файл на GitHub.')}
 catch{area.hidden=false;area.select();msg('Скопируйте выделенный текст вручную.')}
}
