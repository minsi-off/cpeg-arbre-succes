(function(){
  const answers=[
    {keys:['connexion','connecter','mot de passe','motdepasse','bloque','erreur'],title:'Connexion',text:'Vérifie ton adresse e-mail et ton mot de passe, puis appuie sur « Se connecter ». Si le message indique que le compte est déjà connecté sur un autre appareil, déconnecte-toi d’abord de cet appareil. En cas d’oubli, utilise « Mot de passe oublié ? ».'},
    {keys:['examen blanc','corrige type','corrigé type','epreuve','épreuve','deposer','déposer','pdf','word'],title:'Épreuves',text:'Ouvre la rubrique voulue dans le menu. Pour déposer, choisis la classe, indique la matière et le titre, sélectionne le fichier PDF ou Word puis appuie sur le bouton de dépôt. Les enseignants peuvent consulter les examens blancs et corrigés types, sans télécharger les fichiers.'},
    {keys:['note','bulletin','trimestre','moyenne'],title:'Notes et bulletins',text:'Ouvre « Notes », choisis la classe, l’élève, la matière et la période, puis saisis la note et enregistre. Pour un examen blanc, ouvre la rubrique correspondante dans le menu.'},
    {keys:['absence','absent','retard','presence','présence','pointage'],title:'Présences et absences',text:'Ouvre « Présences », sélectionne la classe et la journée, puis marque les statuts avant d’enregistrer. Pour retrouver une absence plus tard, consulte l’historique et choisis la date concernée.'},
    {keys:['eleve','élève','classe','enseignant','compte','utilisateur','invitation','role','rôle'],title:'Élèves, classes et comptes',text:'Les rubriques correspondantes se trouvent dans le menu principal. Les paramètres et la gestion des comptes sont réservés à l’administration. Si une action ou un bouton n’apparaît pas, ton rôle n’a peut-être pas cette autorisation.'},
    {keys:['devoir','depot','dépôt','fichier','telecharger','télécharger'],title:'Devoirs et fichiers',text:'Ouvre la rubrique du document, vérifie la classe et la matière, puis utilise le bouton disponible sur la fiche. Certaines rubriques sont visibles sans autoriser le téléchargement.'},
    {keys:['imprimer','export','pdf','bulletin'],title:'Impression et PDF',text:'Quand une page propose une impression, appuie sur son bouton d’impression puis choisis « Enregistrer au format PDF » dans la fenêtre d’impression. Sur téléphone, ouvre le menu de partage ou d’impression du navigateur.'}
  ];
  const quick=[
    ['Comment me connecter ?','connexion'],
    ['Comment saisir une note ?','note'],
    ['Comment retrouver un absent ?','absence'],
    ['Comment déposer une épreuve ?','épreuve']
  ];
  const normalize=value=>String(value||'').toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  function init(){
    if(document.getElementById('helpAssistantRoot'))return;
    const style=document.createElement('style');
    style.textContent=`#helpAssistantRoot{position:fixed;right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:10000;font-family:Arial,sans-serif;color:#182338}#helpAssistantToggle{border:0;border-radius:999px;background:#174bba;color:#fff;box-shadow:0 7px 22px #152b5650;padding:12px 17px;font-weight:700;font-size:14px;cursor:pointer}#helpAssistantToggle:hover{background:#123f9e}#helpAssistantPanel{position:absolute;right:0;bottom:62px;width:min(370px,calc(100vw - 24px));height:min(520px,70vh);min-height:330px;background:#fff;border:1px solid #dbe3ef;border-radius:16px;box-shadow:0 16px 48px #14244138;display:none;overflow:hidden;flex-direction:column}#helpAssistantPanel.open{display:flex}.ha-head{display:flex;align-items:center;justify-content:space-between;padding:13px 15px;background:#174b8d;color:#fff}.ha-head strong{font-size:15px}.ha-head small{display:block;margin-top:3px;opacity:.82;font-size:11px}.ha-close{border:0;background:transparent;color:#fff;font-size:23px;cursor:pointer}.ha-messages{flex:1;overflow:auto;padding:12px;background:#f6f8fc}.ha-msg{max-width:91%;margin:0 0 10px;padding:10px 12px;border-radius:12px;font-size:13px;line-height:1.5;white-space:pre-wrap}.ha-msg.bot{background:#fff;border:1px solid #e2e8f0;border-top-left-radius:4px}.ha-msg.user{margin-left:auto;background:#e4edff;color:#173d83;border-top-right-radius:4px}.ha-topics{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.ha-topic{border:1px solid #c8d8f2;border-radius:999px;background:#fff;color:#174b8d;padding:7px 9px;font-size:11px;cursor:pointer}.ha-form{display:flex;gap:7px;padding:10px;border-top:1px solid #e4e8ef;background:#fff}.ha-input{min-width:0;flex:1;border:1px solid #cdd6e3;border-radius:9px;padding:10px;font-size:13px}.ha-send{border:0;border-radius:9px;background:#174bba;color:#fff;padding:0 13px;font-weight:700;cursor:pointer}@media(max-width:520px){#helpAssistantRoot{right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px))}#helpAssistantPanel{right:0;width:min(360px,calc(100vw - 24px));height:min(72vh,550px)}#helpAssistantToggle{padding:11px 14px}}`;
    document.head.appendChild(style);
    const root=document.createElement('div');root.id='helpAssistantRoot';
    root.innerHTML='<section id="helpAssistantPanel" aria-label="Assistant d’aide" aria-live="polite"><header class="ha-head"><div><strong>Assistant d’aide</strong><small>Conseils rapides pour utiliser l’application</small></div><button class="ha-close" type="button" aria-label="Fermer l’aide">×</button></header><div class="ha-messages" id="helpAssistantMessages"></div><form class="ha-form" id="helpAssistantForm"><input class="ha-input" id="helpAssistantInput" type="text" maxlength="240" placeholder="Écris ta question…" autocomplete="off" aria-label="Ta question"><button class="ha-send" type="submit">Envoyer</button></form></section><button id="helpAssistantToggle" type="button" aria-expanded="false" aria-controls="helpAssistantPanel">❔ Aide</button>';
    document.body.appendChild(root);
    const panel=root.querySelector('#helpAssistantPanel'),toggle=root.querySelector('#helpAssistantToggle'),messages=root.querySelector('#helpAssistantMessages'),input=root.querySelector('#helpAssistantInput');
    function say(text,kind='bot'){const item=document.createElement('div');item.className='ha-msg '+kind;item.textContent=text;messages.appendChild(item);messages.scrollTop=messages.scrollHeight}
    function respond(question){const q=normalize(question);const found=answers.find(item=>item.keys.some(k=>q.includes(normalize(k))));return found?found.text:'Je peux aider pour la connexion, les notes, les absences, les devoirs et les épreuves. Essaie une de ces questions ou demande à l’administration si le bouton nécessaire n’apparaît pas.'}
    function ask(text){if(!text.trim())return;say(text,'user');say(respond(text));input.value=''}
    toggle.addEventListener('click',()=>{const open=!panel.classList.contains('open');panel.classList.toggle('open',open);toggle.setAttribute('aria-expanded',String(open));if(open)input.focus()});
    root.querySelector('.ha-close').addEventListener('click',()=>{panel.classList.remove('open');toggle.setAttribute('aria-expanded','false');toggle.focus()});
    root.querySelector('#helpAssistantForm').addEventListener('submit',event=>{event.preventDefault();ask(input.value)});
    say('Bonjour ! Choisis une question ou écris ce qui te bloque.');
    const topics=document.createElement('div');topics.className='ha-topics';
    quick.forEach(([label,question])=>{const button=document.createElement('button');button.type='button';button.className='ha-topic';button.textContent=label;button.addEventListener('click',()=>ask(question));topics.appendChild(button)});
    messages.appendChild(topics);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

