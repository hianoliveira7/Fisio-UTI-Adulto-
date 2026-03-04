const window = { sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} } } as any;
global.window = window;
import { supabase } from './lib/supabase';
async function test() {
  const { data } = await supabase.from('evolutions').select('*').limit(1);
  console.log(JSON.stringify(data));
}
test();
