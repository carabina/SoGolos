from pathlib import Path
import re,sys

source=Path(sys.argv[1]) if len(sys.argv)>1 else Path('script.js')
output=Path(sys.argv[2]) if len(sys.argv)>2 else Path('script_supabase.js')
s=source.read_text(encoding='utf-8')
if 'SO_GOLOS_SUPABASE_URL' in s: raise SystemExit('Este ficheiro ja parece ter integracao Supabase.')
start=s.index('const AUTH = {'); end=s.index('const STORAGE_KEY',start)
config='''// CONFIGURE: Supabase Dashboard > Project Settings > API Keys.
// Only use a publishable/anon key, NEVER a secret/service_role key.
const SO_GOLOS_SUPABASE_URL = "YOUR_SUPABASE_PROJECT_URL";
const SO_GOLOS_SUPABASE_KEY = "YOUR_SUPABASE_PUBLISHABLE_KEY";
const UNSYNCED_BACKUP_KEY = "golosAppData_v4_unsynced_backup";
let dbClient = null;
let dbUser = null;
let dbRevision = null;
let dbReady = false;
let dbWriteQueue = Promise.resolve();
let onSyncLock = () => {};

'''
s=s[:start]+config+s[end:]
# Keep local cache for read-only startup; only remote commits update it.
a=s.index('function saveData() {');b=s.index('\n}',a)+2
replacement='''function saveData() {
  // Existing mutation functions remain synchronous. Serialize immutable snapshots
  // and commit to the server before updating the confirmed local cache.
  if (!dbReady || !dbClient || !dbUser || !state.isUnlocked) {
    uiFeedback.showToast("Edição indisponível sem ligação autenticada", "⚠️");
    return;
  }
  const snapshot = structuredClone(state.data);
  renderAll();
  dbWriteQueue = dbWriteQueue.then(async () => {
    if (!dbReady) throw new Error("Sincronização suspensa após falha anterior.");
    let query;
    if (dbRevision === null) {
      query = dbClient.from("app_state").insert({
        id: 1, owner_id: dbUser.id, data: snapshot, revision: 1
      }).select("revision");
    } else {
      query = dbClient.from("app_state")
        .update({ data: snapshot, revision: dbRevision + 1, updated_at: new Date().toISOString() })
        .eq("id", 1).eq("owner_id", dbUser.id).eq("revision", dbRevision)
        .select("revision");
    }
    const { data, error } = await query;
    if (error) throw error;
    if (!data || data.length !== 1) throw new Error("Conflito: dados alterados noutro dispositivo.");
    dbRevision = data[0].revision;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    localStorage.removeItem(UNSYNCED_BACKUP_KEY);
  }).catch(err => {
    // Fail closed: preserve the unsaved version separately; never silently
    // overwrite the server or pretend it was saved.
    console.error("Falha na sincronização Supabase:", err);
    localStorage.setItem(UNSYNCED_BACKUP_KEY, JSON.stringify(snapshot));
    dbReady = false;
    onSyncLock();
    uiFeedback.showToast("Falha ao guardar. Backup local criado; recarregue e verifique os dados.", "⚠️");
  });
}

async function initSupabaseStore() {
  if (SO_GOLOS_SUPABASE_URL.startsWith("YOUR_") || SO_GOLOS_SUPABASE_KEY.startsWith("YOUR_")) {
    console.warn("Configure a URL e a chave publica Supabase em script.js");
    return;
  }
  try {
    const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
    dbClient = createClient(SO_GOLOS_SUPABASE_URL, SO_GOLOS_SUPABASE_KEY);
    const { data: { user }, error } = await dbClient.auth.getUser();
    if (error && error.name !== "AuthSessionMissingError") console.warn(error);
    if (user) await loadSupabaseData(user);
  } catch (err) {
    console.warn("Supabase indisponível. Cache local em leitura:", err);
  }
}

async function loadSupabaseData(user) {
  dbReady = false;
  const { data, error } = await dbClient.from("app_state")
    .select("data, revision, owner_id").eq("id", 1).maybeSingle();
  if (error) throw error;
  if (data && data.owner_id !== user.id) throw new Error("Este utilizador não é o proprietário dos dados.");
  dbUser = user;
  dbRevision = data ? data.revision : null;
  if (data) {
    state.data = hydrateDefaultPayments(data.data);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
  } else {
    // First migration: local backup is displayed, but only an explicit
    // authenticated edit creates the first remote row.
    console.warn("Registo remoto vazio. Confirme o backup local antes da primeira gravação.");
  }
  dbReady = true;
  renderAll();
}
'''
s=s[:a]+replacement+s[b:]
# Replace entire auth submit listener, which works for plain text or PBKDF2 version.
start=s.index('  authForm.addEventListener("submit",');end=s.index('\n  });',start)+len('\n  });')
auth='''  onSyncLock = () => setUnlocked(false);
  authForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const submit = authForm.querySelector('button[type="submit"]');
    if (submit.disabled) return;
    submit.disabled = true;
    const email = document.getElementById("usernameInput").value.trim();
    const passwordInput = document.getElementById("passwordInput");
    try {
      if (!dbClient) throw new Error("Supabase não configurado ou indisponível.");
      const { data, error } = await dbClient.auth.signInWithPassword({ email, password: passwordInput.value });
      if (error) throw error;
      await loadSupabaseData(data.user);
      authModal.classList.remove("open");
      setUnlocked(true);
      uiFeedback.showToast("Sessão Supabase iniciada", "🔓");
    } catch (err) {
      authError.textContent = "Não foi possível autenticar ou carregar dados: " + err.message;
      authError.style.display = "block";
      uiFeedback.haptic("error");
      uiFeedback.animate(modalBox, "ios-shake");
    } finally {
      passwordInput.value = "";
      submit.disabled = false;
    }
  });
  initSupabaseStore();'''
s=s[:start]+auth+s[end:]
# Improve label to reflect email login.
output.write_text(s,encoding='utf-8')
print('Created',output)
