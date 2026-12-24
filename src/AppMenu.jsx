import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Heart, House, LayoutGrid, ShoppingBag, UserRound } from 'lucide-react';
import { useAuth, useCart } from './contexts.jsx';
import { CountBadge } from './motion.jsx';

const accountOf = user => !user ? ['/sign-in', 'Sign in'] : user.role === 'admin' ? ['/admin', 'Admin'] : user.role === 'seller' ? ['/seller', 'My shop'] : ['/account', 'Account'];

// The phone menu: always at the bottom, under the thumb. Bigger screens have the same links in the header, so there it is hidden.
export default function AppMenu() {
  const { user } = useAuth();
  const { count } = useCart();
  const { pathname } = useLocation();
  const [account, accountLabel] = accountOf(user);
  const tabs = [
    { to: '/', label: 'Home', Icon: House, here: /^\/$/ },
    { to: '/shop', label: 'Products', Icon: LayoutGrid, here: /^\/(shop|categories|products|stores|tenants)(\/|$)/ },
    { to: '/cart', label: 'Basket', Icon: ShoppingBag, here: /^\/(cart|checkout)(\/|$)/, name: `Basket, ${count} ${count === 1 ? 'item' : 'items'}` },
    { to: '/saved', label: 'Saved', Icon: Heart, here: /^\/(account\/)?saved(\/|$)/ },
    { to: account, label: accountLabel, Icon: UserRound, here: /^\/(account(?!\/saved)|admin|seller|sign-in|sign-up|reset-password)(\/|$)/ },
  ];
  const at = tabs.findIndex(tab => tab.here.test(pathname));
  return <nav className="app-menu" aria-label="Main menu" style={{ '--at': Math.max(at, 0) }} data-none={at < 0 || undefined}>
    <span className="app-menu-slot" aria-hidden="true"/>
    {tabs.map(({ to, label, Icon, name }, index) => <Link key={label} to={to} className={name ? 'tab-basket' : undefined} aria-label={name} aria-current={index === at ? 'page' : undefined}>
      <i><Icon size={22} strokeWidth={index === at ? 2.5 : 2}/>{name && count > 0 && <CountBadge count={count}/>}</i><span>{label}</span>
    </Link>)}
  </nav>;
}
