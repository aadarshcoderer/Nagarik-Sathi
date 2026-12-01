(function(){"use strict";
  var active=null;
  function $(id){return document.getElementById(id);} 
  function sendToAdminLogin(reason){window.location.replace("login.html?next=admin&reason="+encodeURIComponent(reason));}
  async function refresh(){try{var all=await GunasoData.getAllComplaints(); renderKpis(all);renderTable(all);}catch(err){GunasoUI.showToast("Supabase data load garna sakiyena.");}}
  function renderKpis(all){var counts={Pending:0,Assigned:0,"In Progress":0,Resolved:0};all.forEach(function(c){counts[c.status]=(counts[c.status]||0)+1;});$("kpi-total").textContent=all.length;$("kpi-pending").textContent=counts.Pending||0;$("kpi-progress").textContent=(counts.Assigned||0)+(counts["In Progress"]||0);$("kpi-resolved").textContent=counts.Resolved||0;}
  function renderTable(all){var html=all.map(function(c){return '<tr data-id="'+GunasoUI.escapeHtml(c.id)+'" data-code="'+GunasoUI.escapeHtml(c.complaintCode)+'"><td><span class="code-id">'+GunasoUI.escapeHtml(c.complaintCode)+'</span></td><td>'+GunasoUI.escapeHtml(c.description||c.category)+'</td><td>'+GunasoUI.escapeHtml(c.category)+'</td><td>'+GunasoUI.escapeHtml(c.location.address)+'</td><td>'+GunasoUI.severityBadgeHtml(c.severity)+'</td><td>'+GunasoUI.formatDate(c.submittedAt)+'</td><td>'+GunasoUI.statusBadgeHtml(c.status)+'</td><td><button type="button" class="btn btn-sm btn-secondary manage-btn">Manage</button></td></tr>';}).join("");$("dashboard-table-body").innerHTML=html||'<tr><td colspan="8" style="text-align:center;padding:2rem">No complaints yet.</td></tr>';$("complaints-table-body").innerHTML=$("dashboard-table-body").innerHTML;document.querySelectorAll("tr[data-id]").forEach(function(r){r.addEventListener("click",function(){openDrawer(r.dataset.id);});});}
  async function openDrawer(id){try{var all=await GunasoData.getAllComplaints();var c=all.find(function(x){return x.id===id;});if(!c)return;active=c;$("drawer-complaint-id").textContent=c.complaintCode;$("drawer-photo").src=c.imageUrl||GunasoData.PLACEHOLDER_IMAGE;$("drawer-status-badge").innerHTML=GunasoUI.statusBadgeHtml(c.status);$("drawer-severity-badge").innerHTML=GunasoUI.severityBadgeHtml(c.severity);$("drawer-title").textContent=c.description||c.category;$("drawer-description").textContent=c.description||"";$("drawer-category").textContent=c.category;$("drawer-location").textContent=c.location.address;$("drawer-citizen").textContent=c.citizenName||"Citizen";$("drawer-department-select").value=c.department||"Unassigned";$("drawer-status-select").value=c.status||"Pending";$("drawer-note-input").value=c.resolutionNote||"";$("complaint-drawer-backdrop").classList.add("open");}catch(err){GunasoUI.showToast("Complaint details load garna sakiyena.");}}
  async function deleteActive(){if(!active)return;if(!confirm("Delete this complaint and associated photo?"))return;try{await GunasoData.deleteComplaint(active);$("complaint-drawer-backdrop").classList.remove("open");active=null;await refresh();GunasoUI.showToast("Complaint deleted.");}catch(err){GunasoUI.showToast("Delete garna sakiyena. Please verify permissions.");}}
  document.addEventListener("DOMContentLoaded",async function(){
    var session=await GunasoData.getSession().catch(function(){return null;});
    if(!session){sendToAdminLogin("signin-required");return;}
    var profile;
    try { profile=await GunasoData.getProfile(); }
    catch(err) { sendToAdminLogin("profile-unavailable");return; }
    if(!profile||profile.role!=="admin"){
      sendToAdminLogin("admin-required");
      return;
    }
    $("admin-officer-name").textContent=profile.name||profile.email||"Administrator";
    refresh();
    $("close-drawer-btn").addEventListener("click",function(){ $("complaint-drawer-backdrop").classList.remove("open"); });
    $("drawer-update-form").addEventListener("submit",async function(e){e.preventDefault();if(!active)return;try{await GunasoData.updateComplaint(active.id,{department:$("drawer-department-select").value,status:$("drawer-status-select").value,resolutionNote:$("drawer-note-input").value.trim()});$("complaint-drawer-backdrop").classList.remove("open");await refresh();GunasoUI.showToast("Status updated.");}catch(err){GunasoUI.showToast("Update garna sakiyena. Check admin permission.");}});
    $("drawer-cancel-btn").addEventListener("click",function(){ $("complaint-drawer-backdrop").classList.remove("open"); });
    $("admin-logout-btn").addEventListener("click",async function(){try{await GunasoData.signOut();window.location.replace("login.html");}catch(err){GunasoUI.showToast(err.message||"Logout failed. Please try again.");}});
    var deleteBtn=document.createElement("button");deleteBtn.type="button";deleteBtn.className="btn btn-secondary";deleteBtn.style.color="var(--red-600)";deleteBtn.textContent="Delete Complaint";deleteBtn.addEventListener("click",deleteActive);$("drawer-update-form").appendChild(deleteBtn);
  });
})();
