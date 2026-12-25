// Shown when a visitor arrives through a client's referral link that carries a discount.
import { useState } from 'react';
import { useSite } from '../site.jsx';

export default function RefBanner() {
  const { refType, refDiscount } = useSite();
  const [closed, setClosed] = useState(false);
  if (closed || refType !== 'client' || !(refDiscount > 0)) return null;
  return (
    <div className="ref-banner" role="status">
      <span>🎉 You were referred by one of our clients. <b>AED {Math.round(refDiscount)} off</b> your first invoice.</span>
      <a href="#whatsapp">Claim it</a>
      <button type="button" aria-label="Close" onClick={() => setClosed(true)}>×</button>
    </div>
  );
}
