(function(){"use strict";
  function esc(v){return GunasoUI.escapeHtml(v);} function $(id){return document.getElementById(id);} 
  async function loadAndRender(){
    try {
      var session=await GunasoData.getSession();
      var all=session ? await GunasoData.getOwnComplaints() : [];
      var tbody=$("track-directory-body"); tbody.innerHTML="";
      if(!all.length){tbody.innerHTML='<tr><td colspan="7" style="text-align:center;padding:2rem;color:var(--text-muted)">No complaints yet. Report your first issue.</td></tr>'; $("track-result").style.display="none"; return;}
      tbody.innerHTML=all.map(function(c){return '<tr data-id="'+esc(c.complaintCode)+'"><td><span class="code-id">'+esc(c.complaintCode)+'</span></td><td>'+esc(c.description)+'</td><td>'+esc(c.category)+'</td><td>'+esc(c.location.address)+'</td><td>'+GunasoUI.severityBadgeHtml(c.severity)+'</td><td>'+GunasoUI.statusBadgeHtml(c.status)+'</td><td><button class="btn btn-sm btn-secondary" type="button">Track</button></td></tr>';}).join("");
      tbody.querySelectorAll("tr[data-id]").forEach(function(row){row.addEventListener("click",function(){render(row.dataset.id);});});
      var id=new URLSearchParams(location.search).get("id")||all[0].complaintCode; $("complaint-id-input").value=id; render(id);
    }catch(err){GunasoUI.showToast("Complaints load garna sakiyena. Please check your connection.");}
  }
  async function render(code){
    try{var c=await GunasoData.getComplaintById(code); if(!c){$("track-not-found").style.display="flex"; $("track-result").style.display="none";return;} $("track-not-found").style.display="none"; $("track-result").style.display="grid";
      $("detail-id").textContent=c.complaintCode; $("detail-title").textContent=c.category+" complaint"; $("detail-status-badge").innerHTML=GunasoUI.statusBadgeHtml(c.status); $("detail-photo").src=c.imageUrl||GunasoData.PLACEHOLDER_IMAGE; $("detail-category").textContent=c.category; $("detail-severity").innerHTML=GunasoUI.severityBadgeHtml(c.severity); $("detail-date").textContent=GunasoUI.formatDateTime(c.submittedAt); $("detail-department").textContent=c.department||"Unassigned"; $("detail-location").textContent=c.location.address+(c.location.lat&&c.location.lng?" ("+Number(c.location.lat).toFixed(6)+", "+Number(c.location.lng).toFixed(6)+")":""); $("detail-description").textContent=c.description; $("detail-updated").textContent="Updated "+GunasoUI.formatDate(c.updatedAt||c.submittedAt);
      var steps=["Submitted","Assigned","In Progress","Resolved"], idx=steps.indexOf(c.status); if(c.status==="Pending")idx=0; $("detail-timeline").innerHTML=steps.map(function(s,i){var cls=i<idx||c.status===s?"completed":i===idx&&c.status!=="Resolved"?"current":"upcoming";return '<li class="timeline-step '+cls+'"><span class="timeline-marker">'+(cls==="completed"?'✓':i===idx?'●':'○')+'</span><div class="timeline-title">'+esc(s)+'</div></li>';}).join("");
      if(c.resolutionNote){$("detail-note-wrap").style.display="block";$("detail-note").textContent=c.resolutionNote;}else $("detail-note-wrap").style.display="none";
    }catch(err){GunasoUI.showToast("Complaint details load garna sakiyena.");}
  }
  document.addEventListener("DOMContentLoaded",async function(){
    var session=await GunasoData.getSession().catch(function(){return null;});
    if(!session){window.location.replace("login.html");return;}
    $("track-search-form").addEventListener("submit",function(e){e.preventDefault();render($("complaint-id-input").value.trim());});
    loadAndRender();
    window.addEventListener("gunaso-auth-changed",loadAndRender);
  });
})();
