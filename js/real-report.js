(function () {
  "use strict";

  var state = { photoBlob:null, photoDataUrl:"", filename:"", aiAnalyzed:false, category:"Other", severity:"Medium", description:"", suggestedComplaint:"", aiConfidence:null };

  function $(id) { return document.getElementById(id); }
  function toast(message) { GunasoUI.showToast(message); }

  async function requireLogin() {
    var session = await GunasoData.getSession();
    if (!session) {
      window.location.replace("login.html");
      throw new Error("Please login first.");
    }
  }

  async function setPhoto(file) {
    if (!file || !file.type.startsWith("image/")) { toast("Please select a valid image."); return; }
    try {
      state.photoBlob = await GeminiService.resizeImage(file, 1024 * 1024);
      var reader = new FileReader();
      reader.onload = function () { state.photoDataUrl = reader.result; $("photo-preview-img").src = reader.result; $("photo-preview-box").style.display="block"; $("step1-next-btn").disabled=false; $("photo-meta-text").textContent=file.name+" • Ready"; };
      reader.readAsDataURL(state.photoBlob);
      state.filename=file.name;
    } catch (err) { toast(err.message); }
  }

  function go(step) {
    document.querySelectorAll(".wizard-panel").forEach(function(p){p.classList.remove("active");});
    $(step === "success" ? "step-panel-success" : "step-panel-"+step).classList.add("active");
  }

  async function runAI() {
    $("ai-loading-box").style.display="block"; $("ai-result-panel").style.display="none"; $("analyze-ai-btn").disabled=true;
    $("ai-loading-box").querySelector("div:nth-of-type(2)").textContent="AI le photo analyze gardai cha...";
    try {
      var outcome=await GeminiService.analyze(state.photoDataUrl);
      var r=outcome.result; state.category=r.category; state.severity=r.severity; state.description=r.description; state.suggestedComplaint=r.suggestedComplaint; state.aiConfidence=r.confidence; state.photoBlob=outcome.blob; state.aiAnalyzed=true;
      $("ai-category-select").value=r.category; $("ai-severity-select").value=r.severity;
      $("ai-observation-text").textContent=r.description;
      $("ai-confidence-badge").textContent="Confidence: "+Math.round(r.confidence)+"%";
      $("complaint-title-input").value=r.category+" issue reported";
      $("complaint-text-input").value=r.suggestedComplaint;
      $("ai-result-panel").style.display="block"; $("step2-next-btn").disabled=false;
    } catch(err) {
      $("ai-result-panel").style.display="block"; $("ai-observation-text").textContent=err.message+" — tap manual selection below."; $("ai-confidence-badge").textContent="Manual mode"; $("complaint-text-input").value=""; $("step2-next-btn").disabled=false;
      toast(err.message);
    } finally { $("ai-loading-box").style.display="none"; $("analyze-ai-btn").disabled=false; }
  }

  async function submitComplaint() {
    try {
      await requireLogin();
      var selected=GunasoMap.getSelected();
      if (!selected || !selected.confirmed) { toast("Location select garnuhos before submitting."); go(4); return; }
      state.category=$("ai-category-select").value; state.severity=$("ai-severity-select").value;
      state.description=$("complaint-text-input").value.trim();
      if (!state.description) { toast("Complaint description halnuhos."); go(3); return; }
      var button=$("submit-complaint-btn"); button.disabled=true; button.textContent="Submitting...";
      var result=await GunasoData.saveNewComplaint({
        imageBlob:state.photoBlob, imageName:state.filename,
        category:state.category, severity:state.severity, aiConfidence:state.aiConfidence,
        description:state.description, suggestedComplaint:state.suggestedComplaint,
        location:{lat:selected.lat,lng:selected.lng,address:selected.address}
      });
      $("success-complaint-id").textContent=result.complaint.complaintCode || result.complaint.code;
      $("success-track-link").href="track.html?id="+encodeURIComponent(result.complaint.complaintCode||result.complaint.code);
      go("success"); toast("Complaint submitted successfully.");
    } catch(err) { toast(err.message || "Complaint submit garna sakiyena."); } finally { $("submit-complaint-btn").disabled=false; $("submit-complaint-btn").textContent="Complaint Submit Garnuhos"; }
  }

  document.addEventListener("DOMContentLoaded",async function(){
    $("choose-photo-btn").addEventListener("click",function(){ $("photo-file-input").click(); });
    $("use-camera-btn").addEventListener("click",function(){ $("camera-file-input").click(); });
    $("photo-file-input").addEventListener("change",function(){ if(this.files[0]) setPhoto(this.files[0]); });
    $("camera-file-input").addEventListener("change",function(){ if(this.files[0]) setPhoto(this.files[0]); });
    $("remove-photo-btn").addEventListener("click",function(){ state.photoBlob=null; state.photoDataUrl=""; $("photo-preview-box").style.display="none"; $("step1-next-btn").disabled=true; });
    $("step1-next-btn").addEventListener("click",function(){ go(2); $("step2-thumb").src=state.photoDataUrl; });
    $("analyze-ai-btn").addEventListener("click",runAI);
    $("step2-next-btn").addEventListener("click",function(){ go(3); });
    $("step3-next-btn").addEventListener("click",function(){ if(!$("complaint-text-input").value.trim()){toast("Complaint description halnuhos.");return;} go(4); GunasoMap.load(GunasoMap.init); });
    $("step4-next-btn").addEventListener("click",function(){ var s=GunasoMap.getSelected(); if(!s||!s.confirmed){toast("Location select garnuhos.");return;} $("review-category").textContent=$("ai-category-select").value; $("review-severity").textContent=$("ai-severity-select").value; $("review-title").textContent=$("complaint-title-input").value; $("review-complaint").textContent=$("complaint-text-input").value; $("review-location").textContent=s.address+" ("+s.lat.toFixed(6)+", "+s.lng.toFixed(6)+")"; $("review-photo").src=state.photoDataUrl; go(5); });
    $("step3-back-btn").addEventListener("click",function(){go(2);}); $("step4-back-btn").addEventListener("click",function(){go(3);}); $("step5-back-btn").addEventListener("click",function(){go(4);});
    $("submit-complaint-btn").addEventListener("click",submitComplaint);
    $("choose-map-btn").addEventListener("click",function(){ GunasoMap.load(GunasoMap.init); document.getElementById("google-map-canvas").scrollIntoView({behavior:"smooth",block:"center"}); });

    var session=await GunasoData.getSession().catch(function(){return null;});
    if(!session){window.location.replace("login.html");return;}
  });
})();
