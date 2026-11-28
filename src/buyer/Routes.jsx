import React from 'react';
import { Navigate, Outlet, Route, useLocation } from 'react-router-dom';
import Auth from './Auth';
import { Settings, Addresses } from './Account';
import { Checkout, Payment, Confirmation, Orders, OrderDetails } from './Orders';
import Reviews from './Reviews';
import { useStore } from './Store';

function SignedIn() {
  const {buyer} = useStore();
  const {pathname} = useLocation();
  return buyer ? <Outlet key={buyer.id}/> : <Navigate replace to={pathname==='/checkout' ? '/login?next=checkout' : '/login'}/>;
}
export function buyerRoutes() {
  return <>
    <Route path="/register" element={<Auth key="register" mode="register"/>}/>
    <Route path="/login" element={<Auth key="login" mode="login"/>}/>
    <Route path="/verify-email" element={<Auth key="verify" mode="verify"/>}/>
    <Route path="/forgot-password" element={<Auth key="forgot" mode="forgot"/>}/>
    <Route path="/reset-password" element={<Auth key="reset" mode="reset"/>}/>
    <Route element={<SignedIn/>}>
      <Route path="/account" element={<Settings/>}/>
      <Route path="/account/addresses" element={<Addresses/>}/>
      <Route path="/checkout" element={<Checkout/>}/>
      <Route path="/payment/:id" element={<Payment/>}/>
      <Route path="/orders/:id/confirmation" element={<Confirmation/>}/>
      <Route path="/account/orders" element={<Orders/>}/>
      <Route path="/account/orders/:id" element={<OrderDetails/>}/>
      <Route path="/account/reviews" element={<Reviews/>}/>
    </Route>
  </>;
}
