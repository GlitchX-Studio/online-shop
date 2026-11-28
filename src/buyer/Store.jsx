import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { cartKey } from '../catalog';
import { activeBuyer, databaseKey, newDatabase } from './model';

import { initializeMarket, publicInventory } from '../seller/market';

const Context = createContext(null);
export const useStore = () => useContext(Context);

function load() {
  const saved = localStorage.getItem(databaseKey);
  if (saved) return initializeMarket(JSON.parse(saved));
  return initializeMarket(newDatabase(JSON.parse(localStorage.getItem(cartKey) || '{}')));
}
export function BuyerProvider({ children }) {
  const [db, setDb] = useState(() => { try { return load(); } catch { return initializeMarket(newDatabase()); } });
  const latest = useRef(db);
  const [warning, setWarning] = useState('');
  const memoryOnly = useRef(false);
  function update(change) {
    let base = latest.current;
    if (!memoryOnly.current) {
      try { base = load(); } catch { /* Keep the current session in memory. */ }
    }
    const draft = structuredClone(base);
    const result = change(draft);
    try { localStorage.setItem(databaseKey, JSON.stringify(draft)); }
    catch { memoryOnly.current = true; setWarning('Browser storage is unavailable. Changes last only in this tab.'); }
    latest.current = draft;
    setDb(draft);
    return result;
  }
  useEffect(() => {
    function sync(event) {
      if (event.key !== databaseKey || !event.newValue) return;
      try { latest.current = initializeMarket(JSON.parse(event.newValue)); setDb(latest.current); } catch { /* Ignore malformed updates. */ }
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  return <Context.Provider value={{ db, buyer:activeBuyer(db), update, warning, products:publicInventory(db), shops:db.market.shops }}>{children}</Context.Provider>;
}
