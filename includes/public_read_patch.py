from pathlib import Path
import sys
source=Path(sys.argv[1]) if len(sys.argv)>1 else Path('script.js')
target=Path(sys.argv[2]) if len(sys.argv)>2 else Path('script_public_read.js')
s=source.read_text()
old='''    if (user) await loadSupabaseData(user);'''
assert old in s
s=s.replace(old,'''    // Everyone loads the published read-only data, even without a session.
    await loadPublicSupabaseData();
    if (user) await loadSupabaseData(user);''',1)
anchor='''async function loadSupabaseData(user) {'''
assert anchor in s
helper='''async function loadPublicSupabaseData() {
  if (!dbClient) return;
  const { data, error } = await dbClient.from("app_state")
    .select("data").eq("id", 1).maybeSingle();
  if (error) throw error;
  if (!data) {
    console.warn("Ainda não existem dados publicados no Supabase.");
    return;
  }
  // Read-only viewers never receive edit permission or a database revision.
  if (!state.isUnlocked) {
    state.data = hydrateDefaultPayments(data.data);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
    renderAll();
  }
}

'''
s=s.replace(anchor,helper+anchor,1)
# In case user signs out of Supabase elsewhere, read-only refresh is independent.
target.write_text(s)
print('Created',target)
