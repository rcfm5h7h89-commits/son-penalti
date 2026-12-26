// PR-9 öncesi sürümün (0eced81) kayıt okuma ve yazma işlevleri, olduğu gibi. Geri dönüş testi kullanır; oyuna yüklenmez.
function readProfile(fallback) {
  try {
    const oldGold=Number(localStorage.getItem(goldKey));
    const legacyGold=Number.isSafeInteger(oldGold)&&oldGold>=0?oldGold:0;
    const saved=JSON.parse(localStorage.getItem(profileKey));
    if(!saved) return {...fallback,gold:Math.max(fallback.gold,legacyGold),legacyGold};
    restoreExtraModels(saved);
    const owned=Array.isArray(saved.owned)?saved.owned.filter(id=>balls.has(id)):[];
    if(!owned.includes("classic")) owned.unshift("classic");
    const selected=owned.includes(saved.selected)?saved.selected:"classic";
    const ownedShirts=Array.isArray(saved.ownedShirts)?saved.ownedShirts.filter(id=>shirts.has(id)):[];
    const selectedShirt=ownedShirts.includes(saved.selectedShirt)?saved.selectedShirt:null;
    const gold=Number.isSafeInteger(saved.gold)&&saved.gold>=0?saved.gold:0;
    const imported=Number.isSafeInteger(saved.legacyGold)?saved.legacyGold:legacyGold;
    const ownedStadiums=Array.isArray(saved.ownedStadiums)?saved.ownedStadiums.filter(id=>stadiums.has(id)):["classic"];
    if(!ownedStadiums.includes("classic"))ownedStadiums.unshift("classic");
    const selectedStadium=ownedStadiums.includes(saved.selectedStadium)?saved.selectedStadium:"classic";
    return {gold:gold+Math.max(0,legacyGold-imported),legacyGold,owned,selected,ownedShirts,selectedShirt,ownedStadiums,selectedStadium,missionGoals:Number.isSafeInteger(saved.missionGoals)?Math.max(0,saved.missionGoals):0,missionClaimed:Array.isArray(saved.missionClaimed)?saved.missionClaimed:[],missionStats:saved.missionStats&&typeof saved.missionStats==='object'?saved.missionStats:{},missionSlots:saved.missionSlots&&typeof saved.missionSlots==='object'?saved.missionSlots:{}};
  } catch {return fallback;}
}

function updateProfile(change) {
  const update=()=>{
    const current=readProfile(profile);
    profile=change(current);
    activeStadium=stadiums.get(profile.selectedStadium)||stadiums.get("classic");
    buildStadium();
    if(profile!==current) {
      try {localStorage.setItem(profileKey,JSON.stringify(profile));} catch {}
    }
    renderShop();
    if(typeof renderMissions==='function')renderMissions();
  };
  if(navigator.locks) navigator.locks.request(goldKey,update).catch(update);
  else update();
}
