(() => {
  const sidebar=document.getElementById("sidebar"),scrim=document.getElementById("sidebarScrim"),toggle=document.getElementById("menuToggle");
  const closeMenu=()=>{sidebar?.classList.remove("open");scrim?.classList.remove("show");};
  toggle?.addEventListener("click",()=>{sidebar?.classList.toggle("open");scrim?.classList.toggle("show");});
  scrim?.addEventListener("click",closeMenu);
  sidebar?.querySelectorAll(".nav-link").forEach(link=>link.addEventListener("click",closeMenu));
  const URL="https://hxfedasucrixqdjpjuyn.supabase.co",KEY="sb_publishable_Hr0Y6pCxNBxN7oVzLxsymA_GjqYB1zR";
  const signBtn=document.getElementById("accountMenuButton"),accountLabel=document.getElementById("accountMenuLabel"),accountDropdown=document.getElementById("accountDropdown"),profile=document.querySelector(".profile-row"),commissioner=document.querySelector(".commissioner-card");
  let signedInAccount=null;
  const closeAccountMenu=()=>{accountDropdown.hidden=true;signBtn?.setAttribute("aria-expanded","false");};
  signBtn?.addEventListener("click",()=>{if(!signedInAccount){open();return;}const opening=accountDropdown.hidden;accountDropdown.hidden=!opening;signBtn.setAttribute("aria-expanded",String(opening));});
  document.addEventListener("click",e=>{if(!e.target.closest(".account-menu-wrap"))closeAccountMenu();});
  document.addEventListener("keydown",e=>{if(e.key==="Escape")closeAccountMenu();});
  accountDropdown?.addEventListener("click",async e=>{
    const action=e.target.closest("[data-account-action]")?.dataset.accountAction;
    if(!action)return;
    closeAccountMenu();
    if(action==="signin"){open();return;}
    if(action==="logout"){await db.auth.signOut();await refreshAccount();}
    if(action==="details"&&signedInAccount){
      const detail=overlay.querySelector(".account-details");
      detail.innerHTML=`
        <div class="account-section-heading"><h3>Personal Information</h3><button class="account-edit-button" type="button" aria-label="Edit personal information"><i class="bi bi-pencil"></i> EDIT</button></div>
        <form class="account-profile-form">
          <label for="accountDisplayName">Name</label><input id="accountDisplayName" type="text" maxlength="80" required disabled>
          <label for="accountEmailAddress">Email address</label><input id="accountEmailAddress" type="email" required disabled>
          <div class="account-edit-actions" hidden><button class="gold-button account-save-button" type="submit">SAVE CHANGES</button><button class="account-cancel-button" type="button">CANCEL</button></div>
        </form>
        <div class="account-password-section"><h4>Password</h4><button class="account-password-link" type="button">Update password</button><p>We'll send a secure password-reset link to your registered email address.</p></div>
        <p class="account-role-line"><strong>League role:</strong> ${signedInAccount.role==="commissioner"?"Commissioner":"League member"}</p>`;
      const nameInput=detail.querySelector("#accountDisplayName"),emailInput=detail.querySelector("#accountEmailAddress"),edit=detail.querySelector(".account-edit-button"),actions=detail.querySelector(".account-edit-actions"),profileForm=detail.querySelector(".account-profile-form");
      nameInput.value=signedInAccount.name;emailInput.value=signedInAccount.email;
      const setEditing=editing=>{nameInput.disabled=!editing;emailInput.disabled=!editing;actions.hidden=!editing;edit.hidden=editing;};
      edit.addEventListener("click",()=>setEditing(true));
      detail.querySelector(".account-cancel-button").addEventListener("click",()=>{nameInput.value=signedInAccount.name;emailInput.value=signedInAccount.email;setEditing(false);});
      profileForm.addEventListener("submit",async event=>{
        event.preventDefault();
        const newName=nameInput.value.trim(),newEmail=emailInput.value.trim();
        if(!newName||!newEmail){msg.textContent="Please enter both your name and email address.";return;}
        const save=detail.querySelector(".account-save-button");save.disabled=true;msg.textContent="Saving account changes…";
        try{
          if(newName!==signedInAccount.name){
            const {error}=await db.from("profiles").update({display_name:newName}).eq("id",(await db.auth.getUser()).data.user.id);
            if(error)throw error;
          }
          if(newEmail!==signedInAccount.email){
            const {error}=await db.auth.updateUser({email:newEmail});
            if(error)throw error;
            msg.textContent="Name saved. Check your new email address for a verification link to complete your email change.";
          }else{msg.textContent="Your account details have been updated.";}
          await refreshAccount();nameInput.value=signedInAccount.name;emailInput.value=signedInAccount.email;setEditing(false);
        }catch(error){msg.textContent=error.message||"Unable to update your account.";}
        finally{save.disabled=false;}
      });
      detail.querySelector(".account-password-link").addEventListener("click",async()=>{
        const {error}=await db.auth.resetPasswordForEmail(signedInAccount.email,{redirectTo:location.origin+location.pathname});
        msg.textContent=error?error.message:"We've sent a password-reset link to your registered email address. Check your inbox.";
      });
      overlay.querySelector("#authTitle").textContent="My Account";overlay.querySelector(".auth-intro").textContent="Manage your personal information and password.";form.hidden=true;reset.hidden=true;detail.hidden=false;open();
    }
    if(action==="notifications"&&signedInAccount){
      const detail=overlay.querySelector(".account-details"),message=overlay.querySelector(".auth-message");
      const {data:{user},error:userError}=await db.auth.getUser();
      if(userError||!user){msg.textContent="Please sign in again to manage notification preferences.";open();return;}
      overlay.querySelector("#authTitle").textContent="Notification Preferences";
      overlay.querySelector(".auth-intro").textContent="Choose which league emails you'd like to receive.";
      form.hidden=true;reset.hidden=true;detail.hidden=false;detail.innerHTML='<div class="account-notifications-section"><p class="account-coming-soon">Email notifications are being set up. Your choices will be saved now and used when email delivery is enabled.</p><div class="notification-preference-list"><p class="notification-preference-loading">Loading your preferences…</p></div></div>';
      message.textContent="";open();
      const preferences=[
        ["weekly_score_updates","Weekly scores and leaderboard","Receive an email when the commissioner publishes weekly scores."],
        ["bonus_question_published","New bonus questions","Know when a new bonus prediction question is available."],
        ["bonus_deadline_reminders","Bonus prediction reminders","Receive a reminder before a bonus question deadline if you haven't submitted a prediction."],
        ["bonus_points_awarded","Bonus points awarded","Get an email when bonus prediction points are added to your team."],
        ["league_announcements","League announcements","Receive league news and announcements from the commissioner."]
      ];
      let {data:settings,error}=await db.from("notification_preferences").select("*").eq("profile_id",user.id).maybeSingle();
      if(error){detail.querySelector(".notification-preference-list").innerHTML='<p class="notification-preference-loading">Unable to load preferences: '+error.message+'</p>';return;}
      if(!settings){
        const created=await db.from("notification_preferences").insert({profile_id:user.id}).select("*").single();
        settings=created.data;error=created.error;
      }
      if(error||!settings){detail.querySelector(".notification-preference-list").innerHTML='<p class="notification-preference-loading">Unable to load preferences: '+(error?.message||"Please try again.")+'</p>';return;}
      const list=detail.querySelector(".notification-preference-list");
      list.innerHTML=preferences.map(([key,title,description])=>'<label class="account-notification-option"><span><strong>'+title+'</strong><small>'+description+'</small></span><input type="checkbox" data-notification-pref="'+key+'" aria-label="'+title+'"></label>').join("");
      preferences.forEach(([key])=>{const input=list.querySelector('[data-notification-pref="'+key+'"]');input.checked=Boolean(settings[key]);input.addEventListener("change",async()=>{
        const desired=input.checked;input.disabled=true;message.textContent="Saving preference…";
        const result=await db.from("notification_preferences").update({[key]:desired,updated_at:new Date().toISOString()}).eq("profile_id",user.id);
        if(result.error){input.checked=!desired;message.textContent="Could not save that preference: "+result.error.message;}
        else{message.textContent="Preference saved.";}
        input.disabled=false;
      });});
    }
  });
  if(!window.supabase?.createClient){console.error("Supabase library did not load.");return;}
  const db=window.supabase.createClient(URL,KEY);
  const overlay=document.createElement("div");overlay.className="auth-overlay";overlay.innerHTML=`
    <section class="auth-panel" role="dialog" aria-modal="true" aria-labelledby="authTitle">
      <button class="auth-close" type="button" aria-label="Close sign in">&times;</button>
      <div class="kicker">FANTASY SURVIVOR HQ</div><h2 id="authTitle">Welcome back.</h2>
      <p class="auth-intro">Sign in to access your league and team.</p>
      <form id="authForm"><label for="authEmail">Email address</label><input id="authEmail" type="email" autocomplete="username" required>
      <label for="authPassword">Password</label><input id="authPassword" type="password" autocomplete="current-password" minlength="8" required>
      <button class="gold-button auth-submit" type="submit">SIGN IN <i class="bi bi-arrow-right ms-2"></i></button></form>
      <p class="auth-message" role="status"></p><div class="account-details" hidden></div><button class="auth-reset" type="button">Forgot your password?</button>
    </section>`;
  document.body.appendChild(overlay);
  const form=overlay.querySelector("form"),msg=overlay.querySelector(".auth-message"),pass=overlay.querySelector("#authPassword"),submit=overlay.querySelector(".auth-submit"),reset=overlay.querySelector(".auth-reset");
  let settingPassword=false;
  const open=()=>{msg.textContent="";overlay.classList.add("show");},close=()=>{overlay.classList.remove("show");form.hidden=false;overlay.querySelector(".account-details").hidden=true;overlay.querySelector("#authTitle").textContent="Welcome back.";overlay.querySelector(".auth-intro").textContent="Sign in to access your league and team.";reset.hidden=false;};
  overlay.querySelector(".auth-close").addEventListener("click",close);
  overlay.addEventListener("click",e=>{if(e.target===overlay)close();});
  function setupPassword(){settingPassword=true;overlay.querySelector("#authTitle").textContent="Set your password.";overlay.querySelector(".auth-intro").textContent="Choose a password for your Fantasy Survivor HQ account.";submit.textContent="SAVE PASSWORD";reset.hidden=true;pass.value="";pass.autocomplete="new-password";open();}
  async function refreshAccount(){
    const {data:{session}}=await db.auth.getSession();
    if(!session){signedInAccount=null;accountLabel.textContent="SIGN IN";signBtn.querySelector(".account-menu-user-icon").className="bi bi-box-arrow-in-right account-menu-user-icon";signBtn.querySelector(".account-menu-chevron").hidden=true;accountDropdown.hidden=true;accountDropdown.innerHTML="";signBtn.setAttribute("aria-expanded","false");profile.innerHTML='<div class="avatar">?</div><div><strong>Guest preview</strong><small>Not signed in</small></div>';commissioner.hidden=true;await loadMyTeam();await loadLeagueUpdates("player");return;}
    signBtn.querySelector(".account-menu-chevron").hidden=false;
    accountDropdown.innerHTML='<button type="button" data-account-action="details"><i class="bi bi-person-circle"></i><span>My Account</span></button><button type="button" data-account-action="notifications"><i class="bi bi-bell"></i><span>Notification Preferences</span></button><div class="account-dropdown-divider"></div><button type="button" class="account-logout" data-account-action="logout"><i class="bi bi-box-arrow-right"></i><span>Log Out</span></button>';
    const {data:p,error}=await db.from("profiles").select("display_name, role").eq("id",session.user.id).single();
    if(error)console.error("Profile lookup:",error);
    const name=p?.display_name||session.user.email,role=p?.role||"player";
    signedInAccount={name,email:session.user.email||"",role};
    const firstName=name.trim().split(/\s+/)[0]||"Account";
    accountLabel.textContent=firstName;signBtn.querySelector(".account-menu-user-icon").className="bi bi-person-circle account-menu-user-icon";
    profile.innerHTML='<div class="avatar"></div><div><strong></strong><small></small></div>';
    profile.querySelector(".avatar").textContent=name.slice(0,1).toUpperCase();profile.querySelector("strong").textContent=name;
    profile.querySelector("small").textContent=role==="commissioner"?"Commissioner":"League member";
    commissioner.hidden=role!=="commissioner";await loadLeagueUpdates(role);
    await loadMyTeam();await loadBonusPlayerQuestions();
  }
  form.addEventListener("submit",async e=>{
    e.preventDefault();msg.textContent="";submit.disabled=true;
    try{
      if(settingPassword){const {error}=await db.auth.updateUser({password:pass.value});if(error)throw error;settingPassword=false;reset.hidden=false;msg.textContent="Password saved. You're signed in.";await refreshAccount();setTimeout(close,900);}
      else{const {error}=await db.auth.signInWithPassword({email:overlay.querySelector("#authEmail").value.trim(),password:pass.value});if(error)throw error;msg.textContent="Signed in successfully.";await refreshAccount();setTimeout(close,700);}
    }catch(err){msg.textContent=err.message||"Unable to complete sign-in.";}finally{submit.disabled=false;}
  });
  reset.addEventListener("click",async()=>{
    const email=overlay.querySelector("#authEmail").value.trim();if(!email){msg.textContent="Enter your email address first.";return;}
    const {error}=await db.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});
    msg.textContent=error?error.message:"Password reset email sent. Check your inbox.";
  });
  const workspace=document.getElementById("commissionerWorkspace"), overview=document.querySelector(".welcome-row");
  const showAdmin=async()=>{workspace.hidden=false;overview.hidden=true;document.querySelectorAll(".content-wrap > section:not(#commissionerWorkspace)").forEach(el=>el.hidden=true);await Promise.all([loadSeasons(),loadPlayers(),loadInvitePlayers(),loadContestantSeasons(),loadTeamSetup(),loadEpisodeSetup(),loadScoringSetup(),loadBonusAdminSeasons()]);};
  const showOverview=()=>{workspace.hidden=true;overview.hidden=false;document.querySelectorAll(".content-wrap > section:not(#commissionerWorkspace)").forEach(el=>el.hidden=false);};
  document.getElementById("commissionerToolsButton")?.addEventListener("click",showAdmin);
  document.getElementById("backToOverview")?.addEventListener("click",showOverview);
  const leaderboardSeason=document.getElementById("leaderboardSeason");
  const leaderboardList=document.getElementById("leaderboardList");
  const leaderboardSeasonTag=document.getElementById("leaderboardSeasonTag");
  async function loadLeagueUpdates(role){
    const list=document.getElementById("leagueUpdatesList");
    const compose=document.getElementById("leagueUpdateCompose");
    const updateForm=document.getElementById("leagueUpdateForm");
    if(!list)return;
    if(compose)compose.hidden=role!=="commissioner";
    if(!updateForm)return;
    const {data:{session}}=await db.auth.getSession();
    if(!session){list.innerHTML='<p class="admin-muted">Sign in to read league announcements.</p>';return;}
    const {data:updates,error}=await db.from("league_updates").select("id,title,message,is_published,created_at").order("created_at",{ascending:false}).limit(10);
    if(error){list.textContent="Unable to load league updates: "+error.message;return;}
    list.innerHTML="";
    if(!updates?.length){list.innerHTML='<p class="admin-muted">No league updates have been posted yet.</p>';return;}
    updates.forEach(update=>{
      const article=document.createElement("article");article.className="league-update-item";
      const heading=document.createElement("div");heading.className="league-update-heading";
      const title=document.createElement("h4");title.textContent=update.title;
      const date=document.createElement("small");date.textContent=new Date(update.created_at).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"});
      heading.append(title,date);
      const message=document.createElement("p");message.textContent=update.message;
      article.append(heading,message);
      if(role==="commissioner"){
        if(!update.is_published){const draft=document.createElement("span");draft.className="announcement-label";draft.textContent="DRAFT";article.appendChild(draft);}
        const actions=document.createElement("div");actions.className="league-update-actions";
        const edit=document.createElement("button");edit.type="button";edit.className="league-update-edit";edit.textContent="EDIT";
        const remove=document.createElement("button");remove.type="button";remove.className="league-update-delete";remove.textContent="DELETE";
        actions.append(edit,remove);article.appendChild(actions);
        const editor=document.createElement("form");editor.className="league-update-editor";editor.hidden=true;
        const titleInput=document.createElement("input");titleInput.type="text";titleInput.maxLength=120;titleInput.required=true;titleInput.value=update.title;
        const messageInput=document.createElement("textarea");messageInput.rows=4;messageInput.required=true;messageInput.value=update.message;
        const publishLabel=document.createElement("label");publishLabel.className="league-update-publish";
        const publishInput=document.createElement("input");publishInput.type="checkbox";publishInput.checked=update.is_published;
        publishLabel.append(publishInput,document.createTextNode(" Published"));
        const save=document.createElement("button");save.type="submit";save.className="league-update-edit";save.textContent="SAVE CHANGES";
        const cancel=document.createElement("button");cancel.type="button";cancel.className="league-update-delete";cancel.textContent="CANCEL";
        const editorStatus=document.createElement("p");editorStatus.className="admin-message";
        editor.append(titleInput,messageInput,publishLabel,save,cancel,editorStatus);article.appendChild(editor);
        edit.addEventListener("click",()=>{editor.hidden=!editor.hidden;});
        cancel.addEventListener("click",()=>{editor.hidden=true;editorStatus.textContent="";});
        editor.addEventListener("submit",async event=>{
          event.preventDefault();save.disabled=true;editorStatus.textContent="Saving changes…";
          const {error}=await db.from("league_updates").update({title:titleInput.value.trim(),message:messageInput.value.trim(),is_published:publishInput.checked}).eq("id",update.id);
          save.disabled=false;
          if(error){editorStatus.textContent="Could not update announcement: "+error.message;return;}
          await loadLeagueUpdates(role);
        });
        remove.addEventListener("click",async()=>{
          if(!confirm("Delete this league update? This cannot be undone."))return;
          remove.disabled=true;
          const {error}=await db.from("league_updates").delete().eq("id",update.id);
          if(error){remove.disabled=false;alert("Could not delete announcement: "+error.message);return;}
          await loadLeagueUpdates(role);
        });
      }
      list.appendChild(article);
    });
  }
  document.getElementById("leagueUpdateCompose")?.addEventListener("click",()=>{
    const updateForm=document.getElementById("leagueUpdateForm");
    updateForm.hidden=!updateForm.hidden;
  });
  document.getElementById("leagueUpdateForm")?.addEventListener("submit",async event=>{
    event.preventDefault();
    const form=event.currentTarget,button=form.querySelector('button[type="submit"]');
    const status=document.getElementById("leagueUpdateMessageStatus");
    const {data:{session}}=await db.auth.getSession();
    if(!session){status.textContent="Please sign in again.";return;}
    const title=document.getElementById("leagueUpdateTitle").value.trim();
    const message=document.getElementById("leagueUpdateMessage").value.trim();
    const is_published=document.getElementById("leagueUpdatePublished").checked;
    if(!title||!message)return;
    button.disabled=true;status.textContent="Saving update…";
    const {error}=await db.from("league_updates").insert({title,message,is_published,created_by:session.user.id});
    if(error)status.textContent="Could not save update: "+error.message;
    else{
      status.textContent=is_published?"Update published.":"Draft saved.";
      form.reset();form.hidden=true;
      const {data:p}=await db.from("profiles").select("role").eq("id",session.user.id).single();
      await loadLeagueUpdates(p?.role||"player");
    }
    button.disabled=false;
  });
  async function loadOverview(season){
    if(!season)return;
    const memberEl=document.getElementById("overviewMemberCount");
    const teamEl=document.getElementById("overviewTeamCount");
    const statusEl=document.getElementById("overviewSeasonStatus");
    const footEl=document.getElementById("overviewSeasonFoot");
    const [members,teams,contestants]=await Promise.all([
      db.from("league_players").select("id",{count:"exact",head:true}),
      db.from("fantasy_teams").select("id",{count:"exact",head:true}).eq("season_id",season.id),
      db.from("contestants").select("id",{count:"exact",head:true}).eq("season_id",season.id)
    ]);
    if(memberEl)memberEl.textContent=members.error?"—":String(members.count??0);
    if(teamEl)teamEl.textContent=teams.error?"—":String(teams.count??0);
    const status=(season.status||"setup").replace(/_/g," ").toUpperCase();
    if(statusEl)statusEl.textContent=status;
    if(footEl)footEl.textContent=contestants.error?"Season "+season.season_number+" · cast count unavailable":(contestants.count??0)+" contestants in the cast";
  }
  async function loadLeaderboardSeasons(){
    if(!leaderboardSeason)return;
    const {data,error}=await db.from("seasons").select("id,season_number,title").order("season_number",{ascending:false});
    if(error){leaderboardSeason.innerHTML='<option value="">Unable to load seasons</option>';leaderboardList.textContent=error.message;return;}
    leaderboardSeason.innerHTML=(data||[]).map(s=>'<option value="'+s.id+'"></option>').join("");
    [...leaderboardSeason.options].forEach((o,i)=>o.textContent=data[i].title||("Season "+data[i].season_number));
    const preferred=(data||[]).find(s=>Number(s.season_number)===52)||(data||[]).find(s=>s.status==="active")||(data||[])[0];
    if(preferred){leaderboardSeason.value=preferred.id;await loadOverview(preferred);}
    await loadLeaderboard();
  }
  async function loadRecentActivity(seasonId){
    const list=document.getElementById("recentActivityList"),tag=document.getElementById("recentActivityTag");
    if(!list||!seasonId)return;
    list.innerHTML='<p class="admin-muted">Loading recent scores…</p>';
    const {data:entries,error}=await db.from("score_entries").select("id,team_id,points,contestant_id,scoring_event_id,episode_id,explanation,created_at").eq("season_id",seasonId).order("created_at",{ascending:false}).limit(8);
    if(error){list.innerHTML='<p class="admin-error"></p>';list.querySelector("p").textContent=error.message;return;}
    if(!entries?.length){list.innerHTML='<div class="empty-state"><strong>No scoring activity yet.</strong><p>When the commissioner awards points, the latest results will appear here.</p></div>';return;}
    const ids=(field)=>[...new Set(entries.map(e=>e[field]).filter(Boolean))];
    const [teams,contestants,events,episodes]=await Promise.all([
      db.from("fantasy_teams").select("id,team_name,player_id").in("id",ids("team_id")),
      db.from("contestants").select("id,full_name").in("id",ids("contestant_id")),
      db.from("scoring_events").select("id,event_name").in("id",ids("scoring_event_id")),
      db.from("episodes").select("id,episode_number,title").in("id",ids("episode_id"))
    ]);
    const teamRows=teams.data||[];
    const profileIds=[...new Set(teamRows.map(t=>t.player_id).filter(Boolean))];
    const profiles=profileIds.length?await db.from("profiles").select("id,display_name").in("id",profileIds):{data:[]};
    const find=(rows,id)=>((rows||[]).find(x=>x.id===id)||{});
    const teamName=t=>{const p=find(profiles.data,t.player_id);return p.display_name||t.team_name||"Fantasy team";};
    tag.textContent="LATEST 8 ENTRIES";
    list.innerHTML="";
    entries.forEach(entry=>{
      const team=find(teamRows,entry.team_id),contestant=find(contestants.data,entry.contestant_id),event=find(events.data,entry.scoring_event_id),episode=find(episodes.data,entry.episode_id);
      const row=document.createElement("div");row.className="recent-activity-row";
      const main=document.createElement("div");main.className="recent-activity-main";
      const heading=document.createElement("strong");heading.textContent=contestant.full_name||"Contestant score";
      const detail=document.createElement("small");detail.textContent=[event.event_name,episode.episode_number?"Episode "+episode.episode_number:null,teamName(team)].filter(Boolean).join(" · ");
      main.append(heading,detail);
      const points=document.createElement("span");points.className="recent-activity-points";points.textContent=(Number(entry.points)>0?"+":"")+(Number(entry.points)||0)+" pts";
      row.append(main,points);
      if(entry.explanation){
        const noteText=entry.explanation.replace(/^REVERSAL_OF:[0-9a-f-]+\s*[·-]?\s*/i,"").trim();
        const note=document.createElement("small");note.className="recent-activity-note";
        note.textContent=noteText||"Score reversal";
        row.append(note);
      }
      list.appendChild(row);
    });
  }
  function createContestantPhoto(contestant,extraClass=""){
    const photo=document.createElement("div");photo.className="public-contestant-photo-placeholder"+(extraClass?" "+extraClass:"");
    if(contestant?.image_path){
      const {data:photoUrl}=db.storage.from("contestant-photos").getPublicUrl(contestant.image_path);
      const image=document.createElement("img");image.src=photoUrl.publicUrl;image.alt=contestant.full_name||"Contestant";image.loading="lazy";
      image.onerror=()=>{photo.innerHTML="";const icon=document.createElement("i");icon.className="bi bi-person";icon.setAttribute("aria-hidden","true");photo.appendChild(icon);};
      photo.appendChild(image);
    }else{
      photo.setAttribute("aria-label","Contestant photo coming soon");
      const icon=document.createElement("i");icon.className="bi bi-person";icon.setAttribute("aria-hidden","true");photo.appendChild(icon);
    }
    return photo;
  }
  async function loadLeaderboard(){
    if(!leaderboardSeason||!leaderboardList)return;
    const seasonId=leaderboardSeason.value;
    if(!seasonId){leaderboardList.innerHTML='<p class="admin-muted">No seasons are available yet.</p>';return;}
    leaderboardList.innerHTML='<p class="admin-muted">Calculating team totals…</p>';
    const [teamResult,scoreResult]=await Promise.all([
      db.from("fantasy_teams").select("id,team_name,player_id").eq("season_id",seasonId),
      db.from("score_entries").select("id,team_id,points,contestant_id,scoring_event_id,episode_id,explanation,created_at").eq("season_id",seasonId)
    ]);
    if(teamResult.error||scoreResult.error){leaderboardList.innerHTML='<p class="admin-error"></p>';leaderboardList.querySelector("p").textContent=(teamResult.error||scoreResult.error).message;return;}
    const teams=teamResult.data||[], entries=scoreResult.data||[];
    await loadRecentActivity(seasonId);
    const teamIds=teams.map(t=>t.id);
    const [playersResult,rosterResult]=await Promise.all([
      teams.length?db.from("profiles").select("id,display_name").in("id",[...new Set(teams.map(t=>t.player_id).filter(Boolean))]):Promise.resolve({data:[],error:null}),
      teamIds.length?db.from("roster_slots").select("team_id,slot_number,contestant_id").in("team_id",teamIds):Promise.resolve({data:[],error:null})
    ]);
    if(playersResult.error||rosterResult.error){leaderboardList.innerHTML='<p class="admin-error"></p>';leaderboardList.querySelector("p").textContent=(playersResult.error||rosterResult.error).message;return;}
    const contestantIds=[...new Set([...(rosterResult.data||[]).map(r=>r.contestant_id),...entries.map(e=>e.contestant_id)].filter(Boolean))];
    const eventIds=[...new Set(entries.map(e=>e.scoring_event_id).filter(Boolean))],episodeIds=[...new Set(entries.map(e=>e.episode_id).filter(Boolean))];
    const [contestantsResult,eventsResult,episodesResult]=await Promise.all([
      contestantIds.length?db.from("contestants").select("id,full_name,image_path").in("id",contestantIds):Promise.resolve({data:[],error:null}),
      eventIds.length?db.from("scoring_events").select("id,event_name").in("id",eventIds):Promise.resolve({data:[],error:null}),
      episodeIds.length?db.from("episodes").select("id,episode_number,title").in("id",episodeIds):Promise.resolve({data:[],error:null})
    ]);
    const lookup=(rows,id)=>((rows||[]).find(x=>x.id===id)||{});
    const playerNames=new Map((playersResult.data||[]).map(p=>[p.id,p.display_name]));
    const totals=new Map(teams.map(t=>[t.id,{id:t.id,name:t.team_name||"Fantasy team",playerName:playerNames.get(t.player_id)||"",points:0,roster:(rosterResult.data||[]).filter(r=>r.team_id===t.id).sort((x,y)=>x.slot_number-y.slot_number),entries:entries.filter(e=>e.team_id===t.id)}]));
    entries.forEach(entry=>{if(totals.has(entry.team_id))totals.get(entry.team_id).points+=Number(entry.points)||0;});
    const standings=[...totals.values()].sort((a,b)=>b.points-a.points||a.name.localeCompare(b.name));
    const seasonName=leaderboardSeason.options[leaderboardSeason.selectedIndex]?.textContent||"Season";
    leaderboardSeasonTag.textContent=seasonName.toUpperCase()+" STANDINGS";
    if(!standings.length){leaderboardList.innerHTML='<div class="empty-state"><span class="empty-icon"><i class="bi bi-trophy"></i></span><strong>No teams have been created yet.</strong><p>Once fantasy teams are assigned, they will appear here.</p></div>';return;}
    leaderboardList.innerHTML="";
    let prior=null,rank=0;
    standings.forEach((team,i)=>{
      if(team.points!==prior)rank=i+1;prior=team.points;
      const details=document.createElement("details");details.className="leaderboard-entry";
      const summary=document.createElement("summary");summary.className="leaderboard-row";
      summary.innerHTML='<span class="leaderboard-rank"></span><span class="leaderboard-team-wrap"><strong class="leaderboard-team"></strong><small class="leaderboard-player"></small></span><span class="leaderboard-points"></span>';
      summary.querySelector(".leaderboard-rank").textContent=String(rank).padStart(2,"0");
      summary.querySelector(".leaderboard-team").textContent=team.name;
      const player=summary.querySelector(".leaderboard-player");player.textContent=team.playerName;player.hidden=!team.playerName;
      summary.querySelector(".leaderboard-points").textContent=team.points+" pts";
      details.appendChild(summary);
      const breakdown=document.createElement("div");breakdown.className="leaderboard-breakdown";
      const heading=document.createElement("div");heading.className="leaderboard-breakdown-heading";heading.textContent="POINTS BY CONTESTANT";breakdown.appendChild(heading);
      if(!team.roster.length){const empty=document.createElement("p");empty.className="admin-muted";empty.textContent="No roster has been assigned.";breakdown.appendChild(empty);}
      team.roster.forEach(slot=>{
        const contestant=lookup(contestantsResult.data,slot.contestant_id),name=contestant.full_name||"Contestant";
        const contestantEntries=team.entries.filter(e=>e.contestant_id===slot.contestant_id);
        const subtotal=contestantEntries.reduce((sum,e)=>sum+(Number(e.points)||0),0);
        const block=document.createElement("div");block.className="leaderboard-contestant";
        const line=document.createElement("div");line.className="leaderboard-contestant-total";
        const photo=createContestantPhoto(contestant,"leaderboard-contestant-photo");
        const label=document.createElement("strong");label.textContent=name;
        const nameWrap=document.createElement("div");nameWrap.className="leaderboard-contestant-name";nameWrap.appendChild(label);
        const points=document.createElement("span");points.textContent=(subtotal>0?"+":"")+subtotal+" pts";
        line.append(photo,nameWrap,points);block.appendChild(line);
        if(contestantEntries.length){
          contestantEntries.sort((x,y)=>new Date(x.created_at)-new Date(y.created_at)).forEach(entry=>{
            const item=document.createElement("div");item.className="leaderboard-score-detail";
            const eventName=lookup(eventsResult.data,entry.scoring_event_id).event_name||"Scoring event";
            const episode=lookup(episodesResult.data,entry.episode_id);
            const episodeName=episode.id?("Episode "+episode.episode_number):"";
            const description=document.createElement("span");description.textContent=eventName+(episodeName?" · "+episodeName:"")+(entry.explanation&&!entry.explanation.startsWith("REVERSAL_OF:")?" · "+entry.explanation:"");
            const value=document.createElement("span");value.textContent=(Number(entry.points)>0?"+":"")+entry.points;
            item.append(description,value);block.appendChild(item);
          });
        }else{const none=document.createElement("small");none.className="leaderboard-no-points";none.textContent="No points recorded yet";block.appendChild(none);}
        breakdown.appendChild(block);
      });
      const unassigned=team.entries.filter(e=>!e.contestant_id);
      if(unassigned.length){const note=document.createElement("small");note.className="leaderboard-no-points";note.textContent=unassigned.reduce((sum,e)=>sum+(Number(e.points)||0),0)+" pts from league-wide awards";breakdown.appendChild(note);}
      details.appendChild(breakdown);leaderboardList.appendChild(details);
    });
  }
  leaderboardSeason?.addEventListener("change",loadLeaderboard);
  const myTeamSection=document.getElementById("my-team");
  async function loadMyTeam(){
    const rosterEl=document.getElementById("myTeamRoster"),totalEl=document.getElementById("myTeamTotal"),seasonTag=document.getElementById("myTeamSeasonTag");
    if(!rosterEl)return;
    rosterEl.innerHTML='<p class="admin-muted">Loading your team…</p>';
    totalEl.textContent="— pts";
    const {data:{session}}=await db.auth.getSession();
    if(!session){rosterEl.innerHTML='<div class="empty-state"><strong>Sign in to see your team.</strong><p>Your five contestants and points will appear here once you are signed in.</p></div>';return;}
    const {data:seasons,error:seasonError}=await db.from("seasons").select("id,season_number,title,status").order("season_number",{ascending:false});
    if(seasonError){rosterEl.textContent=seasonError.message;return;}
    const season=(seasons||[]).find(s=>Number(s.season_number)===52)||(seasons||[]).find(s=>s.status==="active")||(seasons||[])[0];
    if(!season){rosterEl.innerHTML='<p class="admin-muted">No season is available yet.</p>';return;}
    seasonTag.textContent=(season.title||("SEASON "+season.season_number)).toUpperCase();
    const {data:team,error:teamError}=await db.from("fantasy_teams").select("id,team_name").eq("season_id",season.id).eq("player_id",session.user.id).maybeSingle();
    if(teamError){rosterEl.textContent=teamError.message;return;}
    if(!team){rosterEl.innerHTML='<div class="empty-state"><strong>Your team has not been assigned yet.</strong><p>The commissioner will add your five contestants before the season begins.</p></div>';return;}
    const [slotsResult,scoresResult]=await Promise.all([
      db.from("roster_slots").select("slot_number,contestant_id").eq("team_id",team.id).order("slot_number"),
      db.from("score_entries").select("points,contestant_id").eq("season_id",season.id).eq("team_id",team.id)
    ]);
    if(slotsResult.error||scoresResult.error){rosterEl.textContent=(slotsResult.error||scoresResult.error).message;return;}
    const slots=slotsResult.data||[],scores=scoresResult.data||[];
    const ids=[...new Set(slots.map(s=>s.contestant_id).filter(Boolean))];
    const {data:contestants,error:contestantError}=ids.length?await db.from("contestants").select("id,full_name,tribe,status,image_path").in("id",ids):{data:[],error:null};
    if(contestantError){rosterEl.textContent=contestantError.message;return;}
    const byId=new Map((contestants||[]).map(c=>[c.id,c]));
    const pointsByContestant=new Map();
    scores.forEach(s=>{if(s.contestant_id)pointsByContestant.set(s.contestant_id,(pointsByContestant.get(s.contestant_id)||0)+(Number(s.points)||0));});
    const total=scores.reduce((sum,s)=>sum+(Number(s.points)||0),0);
    totalEl.textContent=total+" pts";
    rosterEl.innerHTML="";
    if(!slots.length){rosterEl.innerHTML='<p class="admin-muted">No contestants have been assigned to your team yet.</p>';return;}
    slots.forEach(slot=>{
      const contestant=byId.get(slot.contestant_id);
      const card=document.createElement("div");card.className="my-team-player";
      const photo=createContestantPhoto(contestant,"my-team-player-photo");
      const info=document.createElement("div");info.className="my-team-player-info";
      const name=document.createElement("strong");name.textContent=contestant?.full_name||"Contestant";
      const meta=document.createElement("small");meta.textContent=[contestant?.tribe||"Tribe not assigned",contestant?.status||"Status unknown"].join(" · ");
      info.append(name,meta);
      const points=document.createElement("span");const value=pointsByContestant.get(slot.contestant_id)||0;points.className="my-team-player-points";points.textContent=(value>0?"+":"")+value+" pts";
      card.append(photo,info,points);rosterEl.appendChild(card);
    });
  }
  document.querySelectorAll('.nav-link[href="#my-team"]').forEach(link=>link.addEventListener("click",loadMyTeam));
  const publicContestantSeason=document.getElementById("publicContestantSeason");
  const publicContestantList=document.getElementById("publicContestantList");
  const publicContestantCount=document.getElementById("publicContestantCount");
  async function loadPublicContestantSeasons(){
    if(!publicContestantSeason)return;
    const {data:seasons,error}=await db.from("seasons").select("id,season_number,title,status").order("season_number",{ascending:false});
    if(error){publicContestantSeason.innerHTML='<option value="">Unable to load seasons</option>';publicContestantList.textContent=error.message;return;}
    publicContestantSeason.innerHTML=(seasons||[]).map(s=>'<option value="'+s.id+'"></option>').join("");
    [...publicContestantSeason.options].forEach((option,i)=>option.textContent=seasons[i].title||("Season "+seasons[i].season_number));
    const preferred=(seasons||[]).find(s=>Number(s.season_number)===52)||(seasons||[]).find(s=>s.status==="active")||(seasons||[])[0];
    if(preferred)publicContestantSeason.value=preferred.id;
    await loadPublicContestants();
  }
  async function loadPublicContestants(){
    if(!publicContestantSeason||!publicContestantList)return;
    const seasonId=publicContestantSeason.value;
    if(!seasonId){publicContestantCount.textContent="0 CONTESTANTS";publicContestantList.innerHTML='<p class="admin-muted">No season is available yet.</p>';return;}
    publicContestantList.innerHTML='<p class="admin-muted">Loading the cast…</p>';
    const {data,error}=await db.from("contestants").select("id,full_name,tribe,status,image_path").eq("season_id",seasonId).order("full_name");
    if(error){publicContestantCount.textContent="CAST UNAVAILABLE";publicContestantList.innerHTML='<p class="admin-error"></p>';publicContestantList.querySelector("p").textContent=error.message;return;}
    publicContestantCount.textContent=(data?.length||0)+" CONTESTANTS";
    if(!data?.length){publicContestantList.innerHTML='<div class="empty-state"><strong>The cast has not been added yet.</strong><p>Once the commissioner enters the contestants, the full roster will appear here.</p></div>';return;}
    publicContestantList.innerHTML="";
    const statusLabel=status=>({active:"Active",eliminated:"Eliminated",winner:"Winner"})[status]||"Status unknown";
    (data||[]).forEach(contestant=>{
      const row=document.createElement("article");row.className="public-contestant-row";
      const photo=document.createElement("div");photo.className="public-contestant-photo-placeholder";
      if(contestant.image_path){
        const {data:photoUrl}=db.storage.from("contestant-photos").getPublicUrl(contestant.image_path);
        const image=document.createElement("img");image.src=photoUrl.publicUrl;image.alt=contestant.full_name;image.loading="lazy";
        image.onerror=()=>{photo.innerHTML="";const fallback=document.createElement("i");fallback.className="bi bi-person";fallback.setAttribute("aria-hidden","true");photo.appendChild(fallback);};
        photo.appendChild(image);
      }else{
        photo.setAttribute("aria-label","Contestant photo coming soon");
        const photoIcon=document.createElement("i");photoIcon.className="bi bi-person";photoIcon.setAttribute("aria-hidden","true");photo.appendChild(photoIcon);
      }
      const info=document.createElement("div");info.className="public-contestant-info";
      const name=document.createElement("strong");name.textContent=contestant.full_name;
      const tribe=document.createElement("small");tribe.textContent=contestant.tribe||"Tribe not assigned";
      info.append(name,tribe);
      const status=document.createElement("span");status.className="public-contestant-status status-"+(contestant.status||"unknown");status.textContent=statusLabel(contestant.status);
      row.append(photo,info,status);publicContestantList.appendChild(row);
    });
  }
  publicContestantSeason?.addEventListener("change",loadPublicContestants);
  document.querySelectorAll('.nav-link[href="#contestants"],.quick-link[href="#contestants"]').forEach(link=>link.addEventListener("click",event=>{
    event.preventDefault();
    showOverview();
    closeMenu();
    const section=document.getElementById("contestants");
    if(section){
      location.hash="contestants";
      requestAnimationFrame(()=>section.scrollIntoView({behavior:"smooth",block:"start"}));
    }
    loadPublicContestants();
  }));
  loadPublicContestantSeasons();
  const bonusQuestionSeason=document.getElementById("bonusQuestionSeason");
  const bonusQuestionEpisode=document.getElementById("bonusQuestionEpisode");
  const bonusAdminList=document.getElementById("bonusAdminList");
  const bonusPlayerSeason=document.getElementById("bonusPlayerSeason");
  const bonusPlayerList=document.getElementById("bonusPlayerList");
  const bonusQuestionMessage=document.getElementById("bonusQuestionMessage");
  const bonusAdminCount=document.getElementById("bonusAdminCount");
  const bonusPlayerCount=document.getElementById("bonusPlayerCount");
  const bonusDateLabel=value=>value?new Date(value).toLocaleString():"No deadline set";
  const bonusIsLocked=q=>q.is_locked||(q.closes_at&&new Date(q.closes_at)<=new Date());
  async function loadBonusEpisodes(){
    if(!bonusQuestionEpisode||!bonusQuestionSeason?.value)return;
    const {data,error}=await db.from("episodes").select("id,episode_number,title").eq("season_id",bonusQuestionSeason.value).order("episode_number");
    bonusQuestionEpisode.innerHTML="";
    if(error){bonusQuestionEpisode.innerHTML='<option value="">Unable to load episodes</option>';return;}
    if(!data?.length){bonusQuestionEpisode.innerHTML='<option value="">No episodes created yet</option>';return;}
    data.forEach(ep=>{const o=document.createElement("option");o.value=ep.id;o.textContent="Episode "+ep.episode_number+(ep.title?" · "+ep.title:"");bonusQuestionEpisode.appendChild(o);});
  }
  async function loadBonusAdminSeasons(){
    if(!bonusQuestionSeason)return;
    const {data,error}=await db.from("seasons").select("id,season_number,title").order("season_number",{ascending:false});
    bonusQuestionSeason.innerHTML="";
    if(error||!data?.length){bonusQuestionSeason.innerHTML='<option value="">No seasons available</option>';return;}
    data.forEach(season=>{const o=document.createElement("option");o.value=season.id;o.textContent=season.title||("Season "+season.season_number);bonusQuestionSeason.appendChild(o);});
    const preferred=data.find(x=>Number(x.season_number)===52)||data[0];bonusQuestionSeason.value=preferred.id;
    await loadBonusEpisodes();await loadBonusAdminQuestions();
  }
  async function loadBonusAdminQuestions(){
    if(!bonusAdminList||!bonusQuestionSeason?.value)return;
    const seasonId=bonusQuestionSeason.value;
    const {data,error}=await db.from("bonus_questions").select("id,episode_id,question,points,closes_at,published,is_locked,correct_option_id,correct_answer,episodes(episode_number)").eq("season_id",seasonId).order("created_at",{ascending:false});
    if(error){bonusAdminList.textContent=error.message;return;}
    bonusAdminCount.textContent=(data?.length||0)+" QUESTIONS";
    if(!data?.length){bonusAdminList.innerHTML='<p class="admin-muted">No bonus questions yet. Create the first one above.</p>';return;}
    bonusAdminList.innerHTML="";
    for(const q of data){
      const row=document.createElement("article");row.className="bonus-admin-row";
      const head=document.createElement("div");head.className="bonus-admin-row-head";
      const title=document.createElement("strong");title.textContent=q.question;
      const meta=document.createElement("small");meta.textContent="Episode "+(q.episodes?.episode_number??"—")+" · "+q.points+" points · "+(bonusIsLocked(q)?"Locked":"Open")+(q.published?" · Published":" · Draft");
      head.append(title,meta);row.append(head);
      if(q.correct_answer){
        const result=document.createElement("p");result.className="bonus-result";result.textContent="Correct answer: "+q.correct_answer;row.append(result);
        const scoredNote=document.createElement("small");scoredNote.className="bonus-pick-status";scoredNote.textContent="This question has been scored. Deleting it will also remove its bonus points from the leaderboard.";row.append(scoredNote);
      }
      const actions=document.createElement("div");actions.className="bonus-admin-actions";
      if(!q.correct_answer){
        const editButton=document.createElement("button");editButton.type="button";editButton.className="bonus-edit-button";editButton.textContent="EDIT QUESTION";
        actions.append(editButton);
        editButton.addEventListener("click",async()=>{
          const nextQuestion=prompt("Edit the bonus question:",q.question);
          if(nextQuestion===null)return;
          const cleanQuestion=nextQuestion.trim();
          if(!cleanQuestion){alert("The question cannot be blank.");return;}
          const pointsText=prompt("Point value:",String(q.points));
          if(pointsText===null)return;
          const nextPoints=Number(pointsText);
          if(!Number.isInteger(nextPoints)||nextPoints<1){alert("Enter a positive whole-number point value.");return;}
          editButton.disabled=true;
          const {error:updateError}=await db.from("bonus_questions").update({question:cleanQuestion,points:nextPoints}).eq("id",q.id).is("correct_answer",null);
          if(updateError){alert("Could not update the question: "+updateError.message);editButton.disabled=false;return;}
          await loadBonusAdminQuestions();await loadBonusPlayerQuestions();
        });
      }
      const deleteButton=document.createElement("button");deleteButton.type="button";deleteButton.className="bonus-delete-button";deleteButton.textContent=q.correct_answer?"DELETE QUESTION & REVERSE POINTS":"DELETE";
      actions.append(deleteButton);row.append(actions);
      deleteButton.addEventListener("click",async()=>{
        const warning=q.correct_answer
          ?"This question has already been scored. Deleting it will preserve the original scoring history and add negative correction entries to reverse its bonus points. Its guesses and bonus-award records will also be removed. Other scoring entries will not be affected. Continue?"
          :"Delete this bonus question and all submitted guesses? This cannot be undone.";
        if(!confirm(warning))return;
        deleteButton.disabled=true;
        const {data:removed,error:deleteError}=await db.rpc("delete_bonus_question",{p_question_id:q.id});
        if(deleteError){alert("Could not delete the question: "+deleteError.message);deleteButton.disabled=false;return;}
        alert("Question deleted. "+(removed??0)+" bonus award(s) reversed with correction entries.");
        await loadBonusAdminQuestions();await loadBonusPlayerQuestions();
        if(typeof loadLeaderboard==="function")await loadLeaderboard();
      });
      if(!q.correct_answer){
        const answerLabel=document.createElement("label");answerLabel.textContent="Correct answer";
        const answerInput=document.createElement("input");answerInput.type="text";answerInput.className="bonus-correct-input";answerInput.placeholder="Enter the correct answer";answerInput.maxLength=200;
        const scoreButton=document.createElement("button");scoreButton.type="button";scoreButton.className="gold-button bonus-save-button";scoreButton.textContent="LOCK & AWARD POINTS";
        const status=document.createElement("small");status.className="bonus-pick-status";status.textContent="Enter the correct answer after the episode, then award points.";
        scoreButton.addEventListener("click",async()=>{
          const answer=answerInput.value.trim();
          if(!answer){status.textContent="Enter the correct answer first.";return;}
          if(!confirm("Lock this question and award "+q.points+" points to every matching pick? This cannot be undone from here."))return;
          scoreButton.disabled=true;status.textContent="Scoring predictions…";
          const {data:awarded,error:awardError}=await db.rpc("award_bonus_question",{p_question_id:q.id,p_correct_answer:answer});
          if(awardError){status.textContent=awardError.message;scoreButton.disabled=false;return;}
          status.textContent="Question scored. "+awarded+" correct prediction(s) awarded.";
          await loadBonusAdminQuestions();await loadBonusPlayerQuestions();
          if(typeof loadLeaderboard==="function")await loadLeaderboard();
        });
        row.append(answerLabel,answerInput,scoreButton,status);
      }
      bonusAdminList.appendChild(row);
    }
  }
  bonusQuestionSeason?.addEventListener("change",async()=>{await loadBonusEpisodes();await loadBonusAdminQuestions();});
  document.getElementById("bonusQuestionForm")?.addEventListener("submit",async event=>{
    event.preventDefault();const button=event.currentTarget.querySelector('button[type="submit"]');
    const season_id=bonusQuestionSeason.value,episode_id=bonusQuestionEpisode.value,question=document.getElementById("bonusQuestionText").value.trim();
    const points=Number(document.getElementById("bonusQuestionPoints").value),published=document.getElementById("bonusQuestionPublished").checked;
    const closesRaw=document.getElementById("bonusQuestionCloses").value;
    if(!season_id||!episode_id||!question||!Number.isInteger(points)||points<1){bonusQuestionMessage.textContent="Choose a season and episode, enter a question, and assign a positive whole-number point value.";return;}
    button.disabled=true;bonusQuestionMessage.textContent="Creating question…";
    const {error}=await db.from("bonus_questions").insert({season_id,episode_id,question,answer_type:"text",points,closes_at:closesRaw?new Date(closesRaw).toISOString():null,published,is_locked:false});
    if(error){bonusQuestionMessage.textContent=error.message;button.disabled=false;return;}
    bonusQuestionMessage.textContent="Bonus question created.";
    document.getElementById("bonusQuestionText").value="";
    await loadBonusAdminQuestions();await loadBonusPlayerQuestions();button.disabled=false;
  });
  async function loadBonusPlayerSeasons(){
    if(!bonusPlayerSeason)return;
    const {data,error}=await db.from("seasons").select("id,season_number,title").order("season_number",{ascending:false});
    bonusPlayerSeason.innerHTML="";
    if(error||!data?.length){bonusPlayerSeason.innerHTML='<option value="">No seasons available</option>';return;}
    data.forEach(season=>{const o=document.createElement("option");o.value=season.id;o.textContent=season.title||("Season "+season.season_number);bonusPlayerSeason.appendChild(o);});
    const preferred=data.find(x=>Number(x.season_number)===52)||data.find(x=>x.status==="active")||data[0];bonusPlayerSeason.value=preferred.id;
    await loadBonusPlayerQuestions();
  }
  async function loadBonusPlayerQuestions(){
    if(!bonusPlayerList||!bonusPlayerSeason?.value)return;
    const {data:{user}}=await db.auth.getUser();
    if(!user){bonusPlayerCount.textContent="SIGN IN REQUIRED";bonusPlayerList.innerHTML='<p class="admin-muted">Sign in to make and track your predictions.</p>';return;}
    const seasonId=bonusPlayerSeason.value;
    const {data:questions,error}=await db.from("bonus_questions").select("id,episode_id,question,points,closes_at,published,is_locked,correct_answer,episodes(episode_number)").eq("season_id",seasonId).eq("published",true).order("created_at");
    if(error){bonusPlayerList.textContent=error.message;return;}
    bonusPlayerCount.textContent=(questions?.length||0)+" QUESTIONS";
    if(!questions?.length){bonusPlayerList.innerHTML='<p class="admin-muted">The commissioner has not published any bonus questions yet.</p>';return;}
    const {data:predictions}=await db.from("bonus_predictions").select("id,question_id,answer_text").eq("profile_id",user.id);
    const predictionMap=new Map((predictions||[]).map(p=>[p.question_id,p]));
    bonusPlayerList.innerHTML="";
    for(const q of questions){
      const locked=bonusIsLocked(q),card=document.createElement("article");card.className="bonus-player-card";
      const heading=document.createElement("div");heading.className="bonus-player-heading";
      const title=document.createElement("strong");title.textContent=q.question;
      const meta=document.createElement("small");meta.textContent="Episode "+(q.episodes?.episode_number??"—")+" · "+q.points+" points · "+(locked?"Picks locked":"Closes "+bonusDateLabel(q.closes_at));
      heading.append(title,meta);card.append(heading);
      const existing=predictionMap.get(q.id);
      if(locked){
        const result=document.createElement("p");result.className="bonus-result";
        const norm=s=>String(s||"").trim().toLowerCase().replace(/\s+/g," ");
        result.textContent=existing?"Your pick: "+(existing.answer_text||"No answer")+(q.correct_answer?(norm(existing.answer_text)===norm(q.correct_answer)?" · Correct!":" · Not quite"):""):"You did not submit a pick.";
        card.append(result);
        if(q.correct_answer){const answer=document.createElement("small");answer.className="bonus-correct-answer";answer.textContent="Correct answer: "+q.correct_answer;card.append(answer);}
      }else{
        const input=document.createElement("input");input.type="text";input.maxLength=200;input.className="bonus-pick-select";input.placeholder="Type your guess (contestant name)";input.value=existing?.answer_text||"";
        const save=document.createElement("button");save.type="button";save.className="gold-button bonus-save-button";save.textContent=existing?"UPDATE MY GUESS":"SAVE MY GUESS";
        const status=document.createElement("small");status.className="bonus-pick-status";status.textContent=existing?"Your guess is saved. You can change it until the deadline.":"Your guess will remain private until the question locks.";
        save.addEventListener("click",async()=>{
          const answer_text=input.value.trim();
          if(!answer_text){status.textContent="Enter your guess first.";return;}
          save.disabled=true;status.textContent="Saving your guess…";
          const {error:saveError}=await db.from("bonus_predictions").upsert({question_id:q.id,profile_id:user.id,answer_text,selected_option_id:null},{onConflict:"question_id,profile_id"});
          if(saveError){status.textContent=saveError.message;save.disabled=false;return;}
          status.textContent="Guess saved. You can change it until the question locks.";
          await loadBonusPlayerQuestions();
        });
        card.append(input,save,status);
      }
      bonusPlayerList.appendChild(card);
    }
  }
  bonusPlayerSeason?.addEventListener("change",loadBonusPlayerQuestions);
  document.querySelectorAll('.nav-link[href="#predictions"],.quick-link[href="#predictions"]').forEach(link=>link.addEventListener("click",event=>{
    event.preventDefault();showOverview();closeMenu();location.hash="predictions";
    const section=document.getElementById("predictions");if(section)requestAnimationFrame(()=>section.scrollIntoView({behavior:"smooth",block:"start"}));
    loadBonusPlayerQuestions();
  }));
  async function loadSeasons(){
    const list=document.getElementById("seasonList");list.innerHTML='<p class="admin-muted">Loading seasons…</p>';
    const {data,error}=await db.from("seasons").select("id, season_number, title, status, created_at").order("season_number",{ascending:false});
    if(error){list.innerHTML='<p class="admin-error"></p>';list.querySelector("p").textContent=error.message;return;}
    if(!data?.length){list.innerHTML='<p class="admin-muted">No seasons yet. Create Season 51 to begin importing your archive, then add Season 52.</p>';return;}
    list.innerHTML=data.map(s=>'<div class="season-list-row"><div><strong></strong><small></small></div><span class="season-status-badge"></span></div>').join("");
    [...list.children].forEach((row,i)=>{const s=data[i];row.querySelector("strong").textContent=s.title;row.querySelector("small").textContent="Season "+s.season_number;row.querySelector(".season-status-badge").textContent=s.status.replace("_"," ");});
  }
  let availableSeasons=[];
  const contestantSeason=document.getElementById("contestantSeason");
  const contestantList=document.getElementById("contestantList");
  const contestantCount=document.getElementById("contestantCount");
  async function loadContestantSeasons(){
    if(!contestantSeason)return;
    const {data,error}=await db.from("seasons").select("id, season_number, title").order("season_number",{ascending:false});
    if(error){contestantSeason.innerHTML='<option value="">Unable to load seasons</option>';return;}
    availableSeasons=data||[];
    contestantSeason.innerHTML=availableSeasons.map(s=>'<option value="'+s.id+'"></option>').join("");
    [...contestantSeason.options].forEach((option,i)=>{option.textContent=availableSeasons[i].title;});
    const season52=availableSeasons.find(s=>Number(s.season_number)===52);
    if(season52)contestantSeason.value=season52.id;
    await loadContestants();
  }
  async function loadContestants(){
    if(!contestantSeason||!contestantList)return;
    const seasonId=contestantSeason.value;
    if(!seasonId){contestantCount.textContent="0 CONTESTANTS";contestantList.innerHTML='<p class="admin-muted">Create a season first.</p>';return;}
    contestantList.innerHTML='<p class="admin-muted">Loading contestants…</p>';
    const {data,error}=await db.from("contestants").select("id, full_name, tribe, status, image_path").eq("season_id",seasonId).order("full_name");
    if(error){contestantList.innerHTML='<p class="admin-error"></p>';contestantList.querySelector("p").textContent=error.message;return;}
    contestantCount.textContent=(data?.length||0)+" CONTESTANTS";
    if(!data?.length){contestantList.innerHTML='<p class="admin-muted">No contestants entered for this season yet. Add the cast when it is announced.</p>';return;}
    contestantList.innerHTML=data.map(()=>'<div class="contestant-row"><div class="contestant-main"><strong></strong><small></small></div><div class="contestant-actions"><button type="button" class="contestant-edit" aria-label="Edit contestant name" title="Edit contestant name">✎</button><select aria-label="Contestant status"><option value="active">Active</option><option value="eliminated">Eliminated</option><option value="winner">Winner</option></select><button type="button" class="contestant-delete" aria-label="Delete contestant">Delete</button></div></div>').join("");
    [...contestantList.children].forEach((row,i)=>{
      const contestant=data[i];
      row.querySelector("strong").textContent=contestant.full_name;
      row.querySelector("small").textContent=contestant.tribe||"Tribe not assigned";
      const photoTools=document.createElement("div");photoTools.className="contestant-photo-tools";
      const photoInput=document.createElement("input");photoInput.type="file";photoInput.accept="image/jpeg,image/png,image/webp";photoInput.hidden=true;
      const photoButton=document.createElement("button");photoButton.type="button";photoButton.className="contestant-photo-button";photoButton.textContent=contestant.image_path?"REPLACE PHOTO":"UPLOAD PHOTO";
      const removePhotoButton=document.createElement("button");removePhotoButton.type="button";removePhotoButton.className="contestant-photo-remove";removePhotoButton.textContent="REMOVE";
      removePhotoButton.hidden=!contestant.image_path;
      photoTools.append(photoButton,removePhotoButton,photoInput);row.querySelector(".contestant-actions").prepend(photoTools);
      photoButton.addEventListener("click",()=>photoInput.click());
      photoInput.addEventListener("change",async()=>{
        const file=photoInput.files?.[0];if(!file)return;
        const message=document.getElementById("contestantMessage");
        if(!["image/jpeg","image/png","image/webp"].includes(file.type)){message.textContent="Choose a JPG, PNG, or WebP image.";photoInput.value="";return;}
        if(file.size>5*1024*1024){message.textContent="That image is larger than 5 MB. Please choose a smaller photo.";photoInput.value="";return;}
        photoButton.disabled=true;removePhotoButton.disabled=true;message.textContent="Uploading photo for "+contestant.full_name+"…";
        const extension=({ "image/jpeg":"jpg","image/png":"png","image/webp":"webp"})[file.type];
        const imagePath=contestant.id+"/photo."+extension;
        const {error:uploadError}=await db.storage.from("contestant-photos").upload(imagePath,file,{upsert:true,contentType:file.type,cacheControl:"3600"});
        if(uploadError){message.textContent="Photo upload failed: "+uploadError.message;}
        else{
          const {error:updateError}=await db.from("contestants").update({image_path:imagePath}).eq("id",contestant.id);
          if(updateError){message.textContent="Photo uploaded, but its contestant record could not be updated: "+updateError.message;}
          else{contestant.image_path=imagePath;photoButton.textContent="REPLACE PHOTO";removePhotoButton.hidden=false;message.textContent="Photo saved for "+contestant.full_name+".";await loadPublicContestants();}
        }
        photoButton.disabled=false;removePhotoButton.disabled=false;photoInput.value="";
      });
      removePhotoButton.addEventListener("click",async()=>{
        if(!contestant.image_path||!confirm("Remove the photo for "+contestant.full_name+"?"))return;
        photoButton.disabled=true;removePhotoButton.disabled=true;
        const message=document.getElementById("contestantMessage");message.textContent="Removing photo…";
        const {error:removeError}=await db.storage.from("contestant-photos").remove([contestant.image_path]);
        if(removeError){message.textContent="Could not remove photo: "+removeError.message;}
        else{
          const {error:updateError}=await db.from("contestants").update({image_path:null}).eq("id",contestant.id);
          if(updateError){message.textContent="Photo file removed, but contestant record could not be updated: "+updateError.message;}
          else{contestant.image_path=null;photoButton.textContent="UPLOAD PHOTO";removePhotoButton.hidden=true;message.textContent="Photo removed for "+contestant.full_name+".";await loadPublicContestants();}
        }
        photoButton.disabled=false;removePhotoButton.disabled=false;
      });
      const editButton=row.querySelector(".contestant-edit");
      editButton.addEventListener("click",async()=>{
        const updatedName=prompt("Update contestant name:",contestant.full_name);
        if(updatedName===null)return;
        const full_name=updatedName.trim();
        if(!full_name){document.getElementById("contestantMessage").textContent="Contestant name cannot be blank.";return;}
        if(full_name===contestant.full_name)return;
        editButton.disabled=true;
        document.getElementById("contestantMessage").textContent="Saving contestant name…";
        const {error:updateError}=await db.from("contestants").update({full_name}).eq("id",contestant.id);
        if(updateError){document.getElementById("contestantMessage").textContent=updateError.code==="23505"?"That contestant name is already in use for this season.":updateError.message;}
        else{contestant.full_name=full_name;row.querySelector("strong").textContent=full_name;document.getElementById("contestantMessage").textContent="Contestant name updated to "+full_name+".";}
        editButton.disabled=false;
      });
      const statusSelect=row.querySelector("select");statusSelect.value=contestant.status;
      statusSelect.addEventListener("change",async()=>{
        statusSelect.disabled=true;
        const {error:updateError}=await db.from("contestants").update({status:statusSelect.value}).eq("id",contestant.id);
        if(updateError){document.getElementById("contestantMessage").textContent=updateError.message;statusSelect.value=contestant.status;}
        else{contestant.status=statusSelect.value;document.getElementById("contestantMessage").textContent=contestant.full_name+" updated.";}
        statusSelect.disabled=false;
      });
      const deleteButton=row.querySelector(".contestant-delete");
      deleteButton.addEventListener("click",async()=>{
        if(!confirm("Delete "+contestant.full_name+" from this season? This cannot be undone."))return;
        deleteButton.disabled=true;
        const {error:deleteError}=await db.from("contestants").delete().eq("id",contestant.id);
        if(deleteError){document.getElementById("contestantMessage").textContent="Could not delete "+contestant.full_name+". If assigned to a team or used in scoring, remove those references first. "+deleteError.message;deleteButton.disabled=false;}
        else{document.getElementById("contestantMessage").textContent=contestant.full_name+" deleted.";await loadContestants();}
      });
    });
  }
  contestantSeason?.addEventListener("change",loadContestants);
  document.getElementById("contestantForm")?.addEventListener("submit",async event=>{
    event.preventDefault();
    const message=document.getElementById("contestantMessage"),button=event.currentTarget.querySelector("button[type=submit]");
    const season_id=contestantSeason.value,full_name=document.getElementById("contestantName").value.trim(),tribe=document.getElementById("contestantTribe").value.trim()||null;
    if(!season_id||!full_name)return;
    button.disabled=true;message.textContent="Adding contestant…";
    const {error}=await db.from("contestants").insert({season_id,full_name,tribe});
    if(error){message.textContent=error.code==="23505"?"That contestant is already entered for this season.":error.message;}
    else{message.textContent=full_name+" added.";document.getElementById("contestantName").value="";document.getElementById("contestantTribe").value="";await loadContestants();}
    button.disabled=false;
  });
  const teamSeason=document.getElementById("teamSeason");
  const teamPlayer=document.getElementById("teamPlayer");
  const teamMessage=document.getElementById("teamMessage");
  const teamSummary=document.getElementById("teamRosterSummary");
  let teamContestants=[];
  async function loadTeamSetup(){
    if(!teamSeason||!teamPlayer)return;
    const {data:seasons,error:seasonError}=await db.from("seasons").select("id, season_number, title").order("season_number",{ascending:false});
    if(seasonError){teamSeason.innerHTML='<option value="">Unable to load seasons</option>';teamMessage.textContent=seasonError.message;return;}
    teamSeason.innerHTML=(seasons||[]).map(s=>'<option value="'+s.id+'"></option>').join("");
    [...teamSeason.options].forEach((option,i)=>option.textContent=seasons[i].title);
    const season52=(seasons||[]).find(s=>Number(s.season_number)===52);
    if(season52)teamSeason.value=season52.id;
    const {data:players,error:playerError}=await db.from("league_players").select("id, display_name, profile_id").not("profile_id","is",null).order("display_name");
    if(playerError){teamPlayer.innerHTML='<option value="">Unable to load players</option>';teamMessage.textContent=playerError.message;return;}
    teamPlayer.innerHTML='<option value="">Choose a registered player…</option>';
    (players||[]).forEach(p=>{const o=document.createElement("option");o.value=p.profile_id;o.textContent=p.display_name;teamPlayer.appendChild(o);});
    // Let the signed-in commissioner manage a personal roster even without a league_players row.
    const {data:{user}}=await db.auth.getUser();
    if(user){
      const {data:ownProfile}=await db.from("profiles").select("display_name, role").eq("id",user.id).maybeSingle();
      if(ownProfile?.role==="commissioner" && ![...teamPlayer.options].some(o=>o.value===user.id)){
        const o=document.createElement("option");o.value=user.id;o.textContent=ownProfile.display_name||"Commissioner";teamPlayer.appendChild(o);
      }
    }
    await loadTeamContestants();
  }
  async function loadTeamContestants(){
    if(!teamSeason)return;
    const seasonId=teamSeason.value;
    const {data,error}=await db.from("contestants").select("id, full_name, tribe, status").eq("season_id",seasonId).order("full_name");
    if(error){teamMessage.textContent=error.message;teamContestants=[];}
    else teamContestants=data||[];
    for(let i=1;i<=5;i++){
      const select=document.getElementById("teamSlot"+i),current=select.value;
      select.innerHTML='<option value="">— Empty —</option>';
      teamContestants.forEach(contestant=>{const o=document.createElement("option");o.value=contestant.id;o.textContent=contestant.full_name+(contestant.tribe?" · "+contestant.tribe:"");select.appendChild(o);});
      if(teamContestants.some(c=>c.id===current))select.value=current;
    }
    if(teamPlayer.value)await loadTeamRoster();
    else teamSummary.innerHTML='<p class="admin-muted">'+(teamContestants.length?"Choose a registered player to view their roster.":"No contestants have been added for this season yet.")+'</p>';
  }
  async function loadTeamRoster(){
    const seasonId=teamSeason.value,playerId=teamPlayer.value;
    if(!seasonId||!playerId){teamSummary.innerHTML='<p class="admin-muted">Choose a season and registered player.</p>';return;}
    teamSummary.innerHTML='<p class="admin-muted">Loading team…</p>';
    const {data:team,error:teamError}=await db.from("fantasy_teams").select("id, team_name").eq("season_id",seasonId).eq("player_id",playerId).maybeSingle();
    if(teamError){teamSummary.textContent=teamError.message;return;}
    const slots=team?await db.from("roster_slots").select("slot_number, contestant_id").eq("team_id",team.id):{data:[],error:null};
    if(slots.error){teamSummary.textContent=slots.error.message;return;}
    for(let i=1;i<=5;i++){
      const found=(slots.data||[]).find(s=>s.slot_number===i);
      document.getElementById("teamSlot"+i).value=found?.contestant_id||"";
    }
    const playerName=teamPlayer.options[teamPlayer.selectedIndex]?.textContent||"Player";
    const chosen=(slots.data||[]).sort((a,b)=>a.slot_number-b.slot_number).map(s=>teamContestants.find(c=>c.id===s.contestant_id)?.full_name||"Contestant");
    teamSummary.innerHTML='<div class="team-summary-name"></div><div class="team-summary-list"></div>';
    teamSummary.querySelector(".team-summary-name").textContent=playerName+" · "+chosen.length+"/5 assigned";
    const list=teamSummary.querySelector(".team-summary-list");
    for(let i=1;i<=5;i++){
      const id=document.getElementById("teamSlot"+i).value,contestant=teamContestants.find(c=>c.id===id);
      const row=document.createElement("div");row.className="team-summary-row";
      const number=document.createElement("span");number.textContent="0"+i;
      const name=document.createElement("strong");name.textContent=contestant?.full_name||"Open roster spot";
      row.append(number,name);list.appendChild(row);
    }
  }
  teamSeason?.addEventListener("change",loadTeamContestants);
  teamPlayer?.addEventListener("change",loadTeamRoster);
  document.getElementById("teamForm")?.addEventListener("submit",async event=>{
    event.preventDefault();
    const button=event.currentTarget.querySelector('button[type="submit"]'),season_id=teamSeason.value,player_id=teamPlayer.value;
    const picks=Array.from({length:5},(_,i)=>document.getElementById("teamSlot"+(i+1)).value).filter(Boolean);
    if(!season_id||!player_id){teamMessage.textContent="Choose a season and registered player.";return;}
    if(new Set(picks).size!==picks.length){teamMessage.textContent="Each contestant can only occupy one roster spot.";return;}
    button.disabled=true;teamMessage.textContent="Saving roster…";
    try{
      const {data:team,error:teamError}=await db.from("fantasy_teams").upsert({season_id,player_id},{onConflict:"season_id,player_id"}).select("id").single();
      if(teamError)throw teamError;
      for(let i=1;i<=5;i++){
        const contestant_id=document.getElementById("teamSlot"+i).value;
        let result;
        if(contestant_id)result=await db.from("roster_slots").upsert({team_id:team.id,slot_number:i,contestant_id,replaced_at:null, replacement_approved_by:null},{onConflict:"team_id,slot_number"});
        else result=await db.from("roster_slots").delete().eq("team_id",team.id).eq("slot_number",i);
        if(result.error)throw result.error;
      }
      teamMessage.textContent="Roster saved. Only the commissioner can change these assignments.";
      await loadTeamRoster();
    }catch(error){teamMessage.textContent=error.message||"Unable to save this roster.";}
    finally{button.disabled=false;}
  });
  async function loadPlayers(){
    const list=document.getElementById("playerList"),count=document.getElementById("playerCount");
    list.innerHTML='<p class="admin-muted">Loading players…</p>';
    const {data,error}=await db.from("league_players").select("id, display_name, invite_status, profile_id").order("display_name");
    if(error){list.innerHTML='<p class="admin-error"></p>';list.querySelector("p").textContent=error.message;return;}
    count.textContent=(data?.length||0)+" PLAYERS";
    if(!data?.length){list.innerHTML='<p class="admin-muted">No players yet. Add the returning Season 51 roster to get started.</p>';return;}
    list.innerHTML=data.map(()=>'<div class="player-list-row"><span class="player-avatar"></span><strong></strong><span class="player-status"></span></div>').join("");
    [...list.children].forEach((row,i)=>{const p=data[i];row.querySelector(".player-avatar").textContent=p.display_name.slice(0,1).toUpperCase();row.querySelector("strong").textContent=p.display_name;const status=p.invite_status;row.querySelector(".player-status").textContent=status;row.querySelector(".player-status").className="player-status status-"+status;});
  }
  document.getElementById("playerForm")?.addEventListener("submit",async e=>{
    e.preventDefault();const message=document.getElementById("playerMessage"),button=e.currentTarget.querySelector("button[type=submit]");
    const display_name=document.getElementById("playerName").value.trim();if(!display_name)return;
    button.disabled=true;message.textContent="Adding player…";
    const {error}=await db.from("league_players").insert({display_name});
    if(error){message.textContent=error.code==="23505"?"That player is already on the roster.":error.message;}
    else{message.textContent=display_name+" added to the league.";e.currentTarget.reset();await loadPlayers();}
    button.disabled=false;
  });
  document.getElementById("seedPlayersButton")?.addEventListener("click",async e=>{
    const button=e.currentTarget,message=document.getElementById("playerMessage");button.disabled=true;message.textContent="Adding returning players…";
    const names=["Kira","Jay","Kennedy","Camden","Hunter","Cayli","Crew","Jacinda","Eric","Savannah","Corene","Brielle","Evan"];
    const {error}=await db.from("league_players").upsert(names.map(display_name=>({display_name})),{onConflict:"display_name",ignoreDuplicates:true});
    if(error)message.textContent=error.message;else message.textContent="Season 51 roster added. Existing players were left unchanged.";
    await loadPlayers();button.disabled=false;
  });

  const invitePlayerSelect=document.getElementById("invitePlayer");
  const newInviteNameWrap=document.getElementById("newInviteNameWrap");
  const newInviteName=document.getElementById("newInviteName");
  invitePlayerSelect?.addEventListener("change",()=>{
    const isNew=invitePlayerSelect.value==="__new__";
    newInviteNameWrap.hidden=!isNew;
    newInviteName.required=isNew;
  });
  async function loadInvitePlayers(){
    if(!invitePlayerSelect)return;
    const {data,error}=await db.from("league_players").select("id, display_name").order("display_name");
    invitePlayerSelect.innerHTML='<option value="">Choose a roster player…</option>';
    if(error){
      invitePlayerSelect.innerHTML='<option value="">Unable to load roster</option>';
      document.getElementById("inviteMessage").textContent="Unable to load roster: "+error.message;
      return;
    }
    (data||[]).forEach(player=>{
      const option=document.createElement("option");
      option.value=player.id;option.textContent=player.display_name;
      invitePlayerSelect.appendChild(option);
    });
    const addNew=document.createElement("option");
    addNew.value="__new__";addNew.textContent="＋ Add a new player";
    invitePlayerSelect.appendChild(addNew);
  }
  const inviteForm=document.getElementById("inviteForm");
  const inviteButton=document.getElementById("sendInviteButton");
  const inviteMessage=document.getElementById("inviteMessage");
  if(inviteButton){
    inviteButton.disabled=false;
    inviteButton.innerHTML='SEND INVITATION <i class="bi bi-envelope ms-2"></i>';
  }
  inviteForm?.addEventListener("submit",async event=>{
    event.preventDefault();
    const selected=invitePlayerSelect.value;
    const email=document.getElementById("inviteEmail").value.trim();
    if(!selected){inviteMessage.textContent="Choose a roster player first.";return;}
    const payload={email};
    if(selected==="__new__"){
      payload.newPlayerName=newInviteName.value.trim();
      if(!payload.newPlayerName){inviteMessage.textContent="Enter the new player's name.";return;}
    }else{
      payload.playerId=selected;
    }
    inviteButton.disabled=true;
    inviteMessage.textContent="Sending invitation…";
    try{
      const {data,error}=await db.functions.invoke("invite-player",{body:payload});
      if(error)throw error;
      if(data?.error)throw new Error(data.error);
      inviteMessage.textContent=data?.message||"Invitation sent.";
      inviteForm.reset();
      newInviteNameWrap.hidden=true;
      newInviteName.required=false;
      await Promise.all([loadPlayers(),loadInvitePlayers()]);
    }catch(err){
      let detail=err.message||"Unable to send invitation. Please try again.";
      try{
        const response=err.context;
        if(response){
          const body=await response.clone().json().catch(()=>null);
          if(body?.error)detail=body.error+(body?.diagnostic?" | Diagnostic: "+JSON.stringify(body.diagnostic):"");
          else if(body?.message)detail=body.message;
          else if(response.status)detail+=" (HTTP "+response.status+")";
        }
      }catch(_){}
      inviteMessage.textContent=detail;
    }finally{
      inviteButton.disabled=false;
    }
  });

  const episodeSeason=document.getElementById("episodeSeason");
  const episodeList=document.getElementById("episodeList");
  const episodeCount=document.getElementById("episodeCount");
  const episodeMessage=document.getElementById("episodeMessage");
  async function loadEpisodeSetup(){
    if(!episodeSeason)return;
    const {data:seasons,error}=await db.from("seasons").select("id, season_number, title").order("season_number",{ascending:false});
    if(error){episodeSeason.innerHTML='<option value="">Unable to load seasons</option>';episodeMessage.textContent=error.message;return;}
    episodeSeason.innerHTML=(seasons||[]).map(s=>'<option value="'+s.id+'"></option>').join("");
    [...episodeSeason.options].forEach((option,i)=>option.textContent=seasons[i].title);
    const season52=(seasons||[]).find(s=>Number(s.season_number)===52);
    if(season52)episodeSeason.value=season52.id;
    await loadEpisodes();
  }
  async function loadEpisodes(){
    if(!episodeSeason||!episodeList)return;
    const seasonId=episodeSeason.value;
    if(!seasonId){episodeCount.textContent="0 EPISODES";episodeList.innerHTML='<p class="admin-muted">Create a season first.</p>';return;}
    episodeList.innerHTML='<p class="admin-muted">Loading episodes…</p>';
    const {data,error}=await db.from("episodes").select("id, episode_number, title, aired_on, status").eq("season_id",seasonId).order("episode_number");
    if(error){episodeList.innerHTML='<p class="admin-error"></p>';episodeList.querySelector("p").textContent=error.message;return;}
    episodeCount.textContent=(data?.length||0)+" EPISODES";
    if(!data?.length){episodeList.innerHTML='<p class="admin-muted">No episodes added yet. Add the season premiere to get started.</p>';return;}
    episodeList.innerHTML=(data||[]).map(()=>'<div class="episode-row"><div class="episode-row-main"><strong></strong><small></small></div><div class="episode-row-fields"><input type="text" maxlength="120" aria-label="Episode title" placeholder="Episode title"><input type="date" aria-label="Air date"><select aria-label="Episode status"><option value="upcoming">Upcoming</option><option value="scoring">Ready for scoring</option><option value="finalized">Finalized</option></select><button type="button" class="episode-save">Save</button></div></div>').join("");
    [...episodeList.children].forEach((row,i)=>{
      const episode=data[i];
      row.querySelector("strong").textContent="Episode "+episode.episode_number;
      row.querySelector("small").textContent=episode.title||"Title not set";
      const title=row.querySelector('input[type="text"]'),date=row.querySelector('input[type="date"]'),status=row.querySelector("select"),save=row.querySelector(".episode-save");
      title.value=episode.title||"";date.value=episode.aired_on||"";status.value=episode.status;
      save.addEventListener("click",async()=>{
        save.disabled=true;episodeMessage.textContent="Saving Episode "+episode.episode_number+"…";
        const {error:updateError}=await db.from("episodes").update({title:title.value.trim()||null,aired_on:date.value||null,status:status.value}).eq("id",episode.id);
        if(updateError)episodeMessage.textContent=updateError.message;
        else{episodeMessage.textContent="Episode "+episode.episode_number+" updated.";await loadEpisodes();}
        save.disabled=false;
      });
    });
  }
  episodeSeason?.addEventListener("change",loadEpisodes);
  document.getElementById("episodeForm")?.addEventListener("submit",async event=>{
    event.preventDefault();
    const button=event.currentTarget.querySelector('button[type="submit"]');
    const season_id=episodeSeason.value,episode_number=Number(document.getElementById("episodeNumber").value);
    const title=document.getElementById("episodeTitle").value.trim()||null;
    const aired_on=document.getElementById("episodeDate").value||null;
    const status=document.getElementById("episodeStatus").value;
    if(!season_id||!episode_number)return;
    button.disabled=true;episodeMessage.textContent="Adding episode…";
    const {error}=await db.from("episodes").insert({season_id,episode_number,title,aired_on,status});
    if(error)episodeMessage.textContent=error.code==="23505"?"That episode number already exists for this season.":error.message;
    else{episodeMessage.textContent="Episode "+episode_number+" added.";document.getElementById("episodeNumber").value="";document.getElementById("episodeTitle").value="";document.getElementById("episodeDate").value="";document.getElementById("episodeStatus").value="upcoming";await loadEpisodes();}
    button.disabled=false;
  });

  // Step 07: scoring events, team preview, and append-only score awards.
  const scoreSeason=document.getElementById("scoreSeason"),eventSeason=document.getElementById("eventSeason");
  const scoreEpisode=document.getElementById("scoreEpisode"),scoreContestant=document.getElementById("scoreContestant");
  const scoreEvent=document.getElementById("scoreEvent"),scorePoints=document.getElementById("scorePoints");
  const scorePreview=document.getElementById("scorePreview"),scoreMessage=document.getElementById("scoreMessage");
  const scoreEntryList=document.getElementById("scoreEntryList"),scoreEntryCount=document.getElementById("scoreEntryCount");
  const eventMessage=document.getElementById("eventMessage");
  let scoringTeams=[];
  const standardScoringEvents=[
    ["survive_episode","Survive an episode",2],
    ["team_immunity","Win team immunity",3],
    ["team_reward","Win team reward",2],
    ["individual_immunity","Win individual immunity",5],
    ["individual_reward","Win individual reward",3],
    ["find_idol_advantage","Find an idol or advantage",4],
    ["play_idol_negate_votes","Successfully play an idol/advantage to negate votes",5],
    ["receive_votes_survive","Receive Tribal votes and survive",1],
    ["voted_out_idol_pocket","Voted out with an idol in pocket",-2],
    ["merge","Reach the merge",5],
    ["final_six","Reach the Final 6",5],
    ["final_three_tribal","Reach the Final 3 / Final Tribal",8],
    ["season_winner","Win the season",15],
    ["final_tribal_votes","Receive Final Tribal votes",2]
  ];
  async function loadScoringSetup(){
    if(!scoreSeason||!eventSeason)return;
    const {data:seasons,error}=await db.from("seasons").select("id,season_number,title").order("season_number",{ascending:false});
    if(error){scoreMessage.textContent=error.message;return;}
    const options=(seasons||[]).map(s=>({value:s.id,label:s.title}));
    [scoreSeason,eventSeason].forEach(select=>{
      const old=select.value;select.innerHTML="";
      options.forEach(item=>{const option=document.createElement("option");option.value=item.value;option.textContent=item.label;select.appendChild(option);});
      if(options.some(item=>item.value===old))select.value=old;
    });
    const s52=(seasons||[]).find(s=>Number(s.season_number)===52);
    if(s52){scoreSeason.value=s52.id;eventSeason.value=s52.id;}
    await Promise.all([loadScoringEpisodes(),loadScoringContestants(),loadScoringEvents(),loadScoreEntries()]);
  }
  async function loadScoringEpisodes(){
    const seasonId=scoreSeason.value;
    scoreEpisode.innerHTML='<option value="">Choose an episode…</option>';
    if(!seasonId)return;
    const {data,error}=await db.from("episodes").select("id,episode_number,title,status,scores_published_at").eq("season_id",seasonId).order("episode_number");
    if(error){scoreMessage.textContent=error.message;return;}
    (data||[]).forEach(ep=>{const o=document.createElement("option");o.value=ep.id;o.textContent="Episode "+ep.episode_number+(ep.title?" · "+ep.title:"")+(ep.status==="finalized"?" · Finalized":"");scoreEpisode.appendChild(o);});
    await loadEpisodePublicationStatus();
  }
  async function loadEpisodePublicationStatus(){
    const episodeId=scoreEpisode.value,button=document.getElementById("publishEpisodeScoresButton");
    const status=document.getElementById("episodePublishStatus"),description=document.getElementById("episodePublishDescription"),message=document.getElementById("episodePublishMessage");
    if(!button||!status||!description||!message)return;
    button.disabled=true;message.textContent="";
    if(!episodeId){status.textContent="DRAFT";status.className="episode-publish-status draft";description.textContent="Choose an episode to review its scoring status.";button.textContent="PUBLISH WEEKLY SCORES";return;}
    const [{data:episode,error:episodeError},{data:latest,error:latestError,count}] = await Promise.all([
      db.from("episodes").select("id,episode_number,title,scores_published_at").eq("id",episodeId).single(),
      db.from("score_entries").select("created_at",{count:"exact"}).eq("episode_id",episodeId).order("created_at",{ascending:false}).limit(1)
    ]);
    if(episodeError||latestError){message.textContent=(episodeError||latestError).message;return;}
    const publishedAt=episode.scores_published_at;
    const updated=publishedAt&&latest?.[0]?.created_at&&new Date(latest[0].created_at)>new Date(publishedAt);
    const state=!publishedAt?"draft":updated?"updated":"published";
    status.textContent=state.toUpperCase();status.className="episode-publish-status "+state;
    const episodeLabel="Episode "+episode.episode_number+(episode.title?" · "+episode.title:"");
    const countLabel=(count||0)+" scoring entr"+(count===1?"y":"ies")+" recorded";
    description.textContent=countLabel+(publishedAt?" · Last published "+new Date(publishedAt).toLocaleString():" · Not yet published")+(updated?" · Scores have changed since publication.":"");
    button.disabled=(count||0)===0;
    button.textContent=state==="published"?"REPUBLISH WEEKLY UPDATE":"PUBLISH WEEKLY SCORES";
    button.dataset.episodeLabel=episodeLabel;
  }
  document.getElementById("previewWeeklyScoreEmailsButton")?.addEventListener("click",async()=>{
    const button=document.getElementById("previewWeeklyScoreEmailsButton");
    const message=document.getElementById("episodePublishMessage");
    const episodeId=scoreEpisode.value;
    if(!episodeId){message.textContent="Choose an episode first.";return;}
    button.disabled=true;
    message.textContent="Preparing email and leaderboard preview…";
    try{
      const {data:episode,error:episodeError}=await db.from("episodes")
        .select("scores_published_at").eq("id",episodeId).single();
      if(episodeError)throw episodeError;
      const {data,error}=await db.functions.invoke("send-weekly-score-updates",{
        body:{episodeId,publishedAt:episode.scores_published_at||"preview-only",previewOnly:true}
      });
      if(error)throw error;
      if(data?.success!==true)throw new Error(data?.error||"Preview could not be generated.");
      const recipients=(data.recipients||[]).map(r=>
        "• "+r.name+" — "+(r.emailAvailable?"email available":"NO EMAIL FOUND")
      );
      const standings=(data.standings||[]).map((t,i)=>
        (i+1)+". "+t.name+" — "+t.points+" points"
      );
      message.textContent=
        "PREVIEW ONLY — NO EMAILS SENT\n"+(data.season||"")+" · "+(data.episode||"")+
        "\n\nOPTED-IN RECIPIENTS ("+(data.optedIn||0)+")\n"+
        (recipients.join("\n")||"No opted-in members found.")+
        "\n\nLEADERBOARD\n"+(standings.join("\n")||"No standings available.");
    }catch(err){
      let detail=err?.message||"Unknown error";
      if(err?.context){
        try{
          const response=err.context;
          const body=await response.clone().text();
          if(body)detail+=" (HTTP "+response.status+"): "+body;
        }catch(readError){
          console.warn("Could not read Edge Function error response:",readError);
        }
      }
      console.error("Weekly score preview failed:",err);
      message.textContent="Preview failed: "+detail;
    }finally{
      button.disabled=false;
    }
  });
  document.getElementById("sendWeeklyScoreTestEmailButton")?.addEventListener("click",async()=>{
    const button=document.getElementById("sendWeeklyScoreTestEmailButton");
    const message=document.getElementById("episodePublishMessage");
    if(!confirm("Send a test email only to the email address on your commissioner account? No league members will be emailed."))return;
    button.disabled=true;
    message.textContent="Sending test email to your account…";
    try{
      const {data,error}=await db.functions.invoke("send-weekly-score-updates",{body:{testOnly:true}});
      if(error)throw error;
      if(data?.success!==true)throw new Error(data?.error||"The test email could not be sent.");
      message.textContent="Test email sent to "+(data.testEmail||"your account")+". Check your inbox.";
    }catch(err){
      message.textContent="Test email failed: "+(err?.message||"Unknown error");
    }finally{
      button.disabled=false;
    }
  });
  document.getElementById("publishEpisodeScoresButton")?.addEventListener("click",async()=>{
    const button=document.getElementById("publishEpisodeScoresButton"),message=document.getElementById("episodePublishMessage");
    const episodeId=scoreEpisode.value;
    if(!episodeId)return;
    const label=button.dataset.episodeLabel||"this episode";
    const status=document.getElementById("episodePublishStatus");
    const current=status.textContent;
    const confirmText=current==="PUBLISHED"
      ?"Republish "+label+"? This will mark the current scores as the latest official update and email members who opted in."
      :"Publish scores for "+label+"? This will mark the current scores as the official weekly results and email members who opted in.";
    if(!confirm(confirmText))return;
    button.disabled=true;message.textContent="Saving publication status…";
    const publishedAt=new Date().toISOString();
    const {error}=await db.from("episodes").update({scores_published_at:publishedAt}).eq("id",episodeId);
    if(error){message.textContent="Could not publish scores: "+error.message;button.disabled=false;return;}
    await loadEpisodePublicationStatus();
    message.textContent="Scores published. Sending weekly update emails…";
    const {data:notificationResult,error:notificationError}=await db.functions.invoke("send-weekly-score-updates",{
      body:{episodeId,publishedAt}
    });
    if(notificationError){
      message.textContent="Scores published successfully, but email delivery could not be completed. "+notificationError.message;
      return;
    }
    const sent=Number(notificationResult?.sent||0);
    const failed=Number(notificationResult?.failed||0);
    const skipped=Number(notificationResult?.skipped||0);
    const optedIn=Number(notificationResult?.optedIn||0);
    if(failed>0){
      message.textContent="Scores published. "+sent+" email"+(sent===1?"":"s")+" sent; "+failed+" failed. "+skipped+" already sent or skipped. Check the notification delivery log.";
    }else{
      message.textContent="Scores published. "+sent+" weekly update email"+(sent===1?"":"s")+" sent to opted-in members"+(optedIn===0?". No members are currently opted in.":".");
    }
  });
  scoreEpisode?.addEventListener("change",loadEpisodePublicationStatus);
  async function loadScoringContestants(){
    const seasonId=scoreSeason.value;
    scoreContestant.innerHTML='<option value="">Choose a contestant…</option>';
    if(!seasonId)return;
    const {data,error}=await db.from("contestants").select("id,full_name,status").eq("season_id",seasonId).order("full_name");
    if(error){scoreMessage.textContent=error.message;return;}
    (data||[]).forEach(c=>{const o=document.createElement("option");o.value=c.id;o.textContent=c.full_name+(c.status==="eliminated"?" · Eliminated":"");scoreContestant.appendChild(o);});
    await loadScoringTeamPreview();
  }
  async function loadScoringEvents(){
    const seasonId=eventSeason.value;
    const {data,error}=await db.from("scoring_events").select("id,event_code,event_name,default_points,active").eq("season_id",seasonId).order("event_name");
    if(error){eventMessage.textContent=error.message;return;}
    const active=(data||[]).filter(e=>e.active);
    scoreEvent.innerHTML='<option value="">Choose an event…</option>';
    active.forEach(e=>{const o=document.createElement("option");o.value=e.id;o.textContent=e.event_name+" ("+(e.default_points>0?"+":"")+e.default_points+")";o.dataset.points=e.default_points;scoreEvent.appendChild(o);});
    const list=document.getElementById("scoringEventList");
    list.innerHTML=(data||[]).length?"":'<p class="admin-muted">No scoring events yet. Load the standard rules to get started.</p>';
    (data||[]).forEach(e=>{
      const row=document.createElement("div");row.className="scoring-event-row";
      const name=document.createElement("strong");name.textContent=e.event_name;
      const points=document.createElement("span");points.textContent=(e.default_points>0?"+":"")+e.default_points+" pts";
      const activeTag=document.createElement("small");activeTag.textContent=e.active?"ACTIVE":"INACTIVE";
      row.append(name,points,activeTag);list.appendChild(row);
    });
    if(scoreEvent.options.length>1&&!scoreEvent.value)scoreEvent.selectedIndex=1;
    updateScoreDefault();
  }
  async function loadScoringTeamPreview(){
    const contestantId=scoreContestant.value,seasonId=scoreSeason.value;
    scoringTeams=[];
    if(!contestantId||!seasonId){scorePreview.innerHTML='<p class="admin-muted">Choose a contestant to preview which teams will score.</p>';return;}
    scorePreview.innerHTML='<p class="admin-muted">Checking team rosters…</p>';
    const {data,error}=await db.from("roster_slots").select("team_id, fantasy_teams!inner(id,season_id,team_name,player_id)").eq("contestant_id",contestantId).eq("fantasy_teams.season_id",seasonId);
    if(error){scorePreview.textContent="Unable to preview teams: "+error.message;return;}
    scoringTeams=(data||[]).map(r=>r.fantasy_teams).filter(Boolean);
    const playerIds=[...new Set(scoringTeams.map(team=>team.player_id).filter(Boolean))];
    const {data:players,error:playerError}=playerIds.length
      ?await db.from("profiles").select("id,display_name").in("id",playerIds)
      :{data:[],error:null};
    if(playerError){scorePreview.textContent="Unable to load player names: "+playerError.message;return;}
    const playerNames=new Map((players||[]).map(player=>[player.id,player.display_name]));
    scorePreview.innerHTML="";
    const heading=document.createElement("strong");heading.textContent=scoringTeams.length+" fantasy team"+(scoringTeams.length===1?"":"s")+" will receive points";
    scorePreview.appendChild(heading);
    if(!scoringTeams.length){const note=document.createElement("p");note.className="admin-muted";note.textContent="No team currently has this contestant on its roster. No points can be awarded.";scorePreview.appendChild(note);return;}
    const list=document.createElement("ul");scoringTeams.forEach(team=>{const li=document.createElement("li");const playerName=playerNames.get(team.player_id);li.textContent=(team.team_name||"Fantasy team")+(playerName?" ("+playerName+")":"");list.appendChild(li);});scorePreview.appendChild(list);
  }
  function updateScoreDefault(){
    const option=scoreEvent.options[scoreEvent.selectedIndex];
    if(option?.dataset.points!==undefined)scorePoints.value=option.dataset.points;
  }
  async function loadScoreEntries(){
    const seasonId=scoreSeason.value;
    if(!seasonId)return;
    scoreEntryList.innerHTML='<p class="admin-muted">Loading score history…</p>';
    const {data,error}=await db.from("score_entries").select("id,points,explanation,created_at,episode_id,team_id,contestant_id,scoring_event_id").eq("season_id",seasonId).order("created_at",{ascending:false}).limit(40);
    if(error){scoreEntryList.textContent=error.message;return;}
    scoreEntryCount.textContent=(data?.length||0)+" ENTRIES";
    if(!data?.length){scoreEntryList.innerHTML='<p class="admin-muted">No score entries have been recorded for this season.</p>';return;}
    const teamIds=[...new Set(data.map(e=>e.team_id))],contestantIds=[...new Set(data.map(e=>e.contestant_id).filter(Boolean))],eventIds=[...new Set(data.map(e=>e.scoring_event_id).filter(Boolean))],episodeIds=[...new Set(data.map(e=>e.episode_id).filter(Boolean))];
    const reversedIds=new Set(data.map(e=>e.explanation||"").flatMap(note=>{const match=note.match(/REVERSAL_OF:([0-9a-f-]+)/i);return match?[match[1]]:[];}));
    const awardKey=e=>[e.created_at,e.contestant_id,e.scoring_event_id,e.episode_id,e.points,e.explanation||""].join("|");
    const awardGroups=new Map();data.forEach(e=>{if(!(e.explanation||"").startsWith("REVERSAL_OF:")){const key=awardKey(e);if(!awardGroups.has(key))awardGroups.set(key,[]);awardGroups.get(key).push(e);}});
    const [teams,contestants,events,episodes]=await Promise.all([
      db.from("fantasy_teams").select("id,team_name").in("id",teamIds),
      db.from("contestants").select("id,full_name").in("id",contestantIds),
      db.from("scoring_events").select("id,event_name").in("id",eventIds),
      db.from("episodes").select("id,episode_number").in("id",episodeIds)
    ]);
    const lookup=(rows,id,key)=>((rows||[]).find(x=>x.id===id)||{})[key]||"";
    scoreEntryList.innerHTML="";
    data.forEach(entry=>{
      const row=document.createElement("div");row.className="score-entry-row";
      const main=document.createElement("div");main.className="score-entry-main";
      const title=document.createElement("strong");title.textContent=lookup(teams.data,entry.team_id,"team_name")||"Fantasy team";
      const detail=document.createElement("small");detail.textContent=[lookup(contestants.data,entry.contestant_id,"full_name"),lookup(events.data,entry.scoring_event_id,"event_name"),entry.episode_id?"Episode "+lookup(episodes.data,entry.episode_id,"episode_number"):""].filter(Boolean).join(" · ");
      const points=document.createElement("span");points.className="score-entry-points";points.textContent=(entry.points>0?"+":"")+entry.points;
      main.append(title,detail);row.append(main,points);
      if(entry.explanation){const note=document.createElement("small");note.className="score-entry-note";note.textContent=entry.explanation;row.appendChild(note);}
      const group=awardGroups.get(awardKey(entry))||[entry];
      const alreadyReversed=group.every(original=>reversedIds.has(original.id));
      if(!alreadyReversed&&!(entry.explanation||"").startsWith("REVERSAL_OF:")&&group[0].id===entry.id){
        const reverse=document.createElement("button");reverse.type="button";reverse.className="score-reverse-button";reverse.textContent="REMOVE POINTS";
        reverse.addEventListener("click",async()=>{
          const contestantName=lookup(contestants.data,entry.contestant_id,"full_name")||"this contestant";
          const teamNames=group.map(original=>lookup(teams.data,original.team_id,"team_name")||"Fantasy team");
          if(!confirm("Reverse this scoring award for "+contestantName+"?\\n\\nPoints to remove: "+(entry.points>0?"+":"")+entry.points+" from each of "+group.length+" affected team(s).\\n\\n"+teamNames.join(", ")+"\\n\\nThe original entries will remain in the ledger and matching negative entries will be added."))return;
          reverse.disabled=true;scoreMessage.textContent="Reversing score award…";
          const reversals=group.filter(original=>!reversedIds.has(original.id)).map(original=>({
            season_id:seasonId,episode_id:original.episode_id,team_id:original.team_id,contestant_id:original.contestant_id,
            scoring_event_id:original.scoring_event_id,points:-Number(original.points),
            explanation:"REVERSAL_OF:"+original.id+" · Reversal of original score entry"
          }));
          if(!reversals.length){scoreMessage.textContent="This award has already been reversed.";reverse.disabled=false;return;}
          const {error:reverseError}=await db.from("score_entries").insert(reversals);
          if(reverseError){scoreMessage.textContent="Could not reverse the award: "+reverseError.message;reverse.disabled=false;return;}
          scoreMessage.textContent="Score award reversed for "+reversals.length+" team(s). Leaderboard totals will update.";
          await Promise.all([loadScoreEntries(),loadLeaderboard(),loadEpisodePublicationStatus()]);
        });
        row.appendChild(reverse);
      }else if(alreadyReversed&&group[0].id===entry.id){
        const reversed=document.createElement("small");reversed.className="score-reversed-label";reversed.textContent="REVERSED";row.appendChild(reversed);
      }
      scoreEntryList.appendChild(row);
    });
  }
  scoreSeason?.addEventListener("change",async()=>{eventSeason.value=scoreSeason.value;await Promise.all([loadScoringEpisodes(),loadScoringContestants(),loadScoringEvents(),loadScoreEntries()]);});
  scoreContestant?.addEventListener("change",loadScoringTeamPreview);
  scoreEvent?.addEventListener("change",updateScoreDefault);
  eventSeason?.addEventListener("change",loadScoringEvents);
  document.getElementById("seedScoringEventsButton")?.addEventListener("click",async buttonEvent=>{
    const button=buttonEvent.currentTarget,season_id=eventSeason.value;
    if(!season_id)return;
    button.disabled=true;eventMessage.textContent="Loading standard scoring rules…";
    const rows=standardScoringEvents.map(([event_code,event_name,default_points])=>({season_id,event_code,event_name,default_points,active:true}));
    const {error}=await db.from("scoring_events").upsert(rows,{onConflict:"season_id,event_code",ignoreDuplicates:true});
    if(error)eventMessage.textContent=error.message;
    else{eventMessage.textContent="Standard scoring rules loaded. Existing event values were preserved.";await loadScoringEvents();}
    button.disabled=false;
  });
  document.getElementById("scoringEventForm")?.addEventListener("submit",async event=>{
    event.preventDefault();
    const button=event.currentTarget.querySelector('button[type="submit"]');
    const season_id=eventSeason.value,event_name=document.getElementById("eventName").value.trim();
    const event_code=document.getElementById("eventCode").value.trim().toLowerCase().replace(/[^a-z0-9_]+/g,"_").replace(/^_+|_+$/g,"");
    const default_points=Number(document.getElementById("eventPoints").value);
    if(!season_id||!event_name||!event_code)return;
    button.disabled=true;eventMessage.textContent="Adding scoring event…";
    const {error}=await db.from("scoring_events").insert({season_id,event_code,event_name,default_points,active:true});
    if(error)eventMessage.textContent=error.code==="23505"?"That event code already exists for this season.":error.message;
    else{eventMessage.textContent=event_name+" added.";event.currentTarget.reset();eventSeason.value=season_id;await loadScoringEvents();}
    button.disabled=false;
  });
  document.getElementById("scoreForm")?.addEventListener("submit",async event=>{
    event.preventDefault();
    const button=document.getElementById("awardPointsButton");
    const season_id=scoreSeason.value,episode_id=scoreEpisode.value,contestant_id=scoreContestant.value,scoring_event_id=scoreEvent.value;
    const points=Number(scorePoints.value),explanation=document.getElementById("scoreExplanation").value.trim()||null;
    if(!season_id||!episode_id||!contestant_id||!scoring_event_id||!Number.isInteger(points)){scoreMessage.textContent="Complete all scoring fields with a whole-number point value.";return;}
    if(!scoringTeams.length){scoreMessage.textContent="No fantasy teams own this contestant. No entries were created.";return;}
    const contestantName=scoreContestant.options[scoreContestant.selectedIndex].textContent;
    const eventName=scoreEvent.options[scoreEvent.selectedIndex].textContent;
    const teamNames=scoringTeams.map(t=>t.team_name||"Fantasy team").join(", ");
    if(!confirm("Award "+(points>0?"+":"")+points+" points for "+eventName+" to "+contestantName+"?\n\nReceiving teams: "+teamNames+"\n\nThis creates "+scoringTeams.length+" permanent ledger entr"+(scoringTeams.length===1?"y":"ies")+". This action cannot be undone."))return;
    button.disabled=true;scoreMessage.textContent="Recording score entries…";
    const rows=scoringTeams.map(team=>({season_id,episode_id,team_id:team.id,contestant_id,scoring_event_id,points,explanation}));
    const {error}=await db.from("score_entries").insert(rows);
    if(error)scoreMessage.textContent="The award was not confirmed. Database response: "+error.message;
    else{scoreMessage.textContent="Award recorded for "+scoringTeams.length+" team"+(scoringTeams.length===1?"":"s")+". The ledger is updated.";document.getElementById("scoreExplanation").value="";await Promise.all([loadScoreEntries(),loadEpisodePublicationStatus()]);}
    button.disabled=false;
  });

  document.getElementById("seasonForm")?.addEventListener("submit",async e=>{
    e.preventDefault();const message=document.getElementById("seasonMessage"),button=e.currentTarget.querySelector("button[type=submit]");message.textContent="Saving season…";button.disabled=true;
    const season_number=Number(document.getElementById("seasonNumber").value),title=document.getElementById("seasonTitle").value.trim(),status=document.getElementById("seasonStatus").value;
    const {error}=await db.from("seasons").insert({season_number,title,status});
    if(error){message.textContent=error.message;}else{message.textContent=title+" created successfully.";e.currentTarget.reset();await loadSeasons();}
    button.disabled=false;
  });
  db.auth.onAuthStateChange((event)=>{if(event==="PASSWORD_RECOVERY")setupPassword();refreshAccount();loadLeaderboardSeasons();});

  refreshAccount();
  loadLeaderboardSeasons();
  loadBonusPlayerSeasons();
  if(location.hash.includes("type=invite")||location.hash.includes("type=recovery"))setupPassword();
})();